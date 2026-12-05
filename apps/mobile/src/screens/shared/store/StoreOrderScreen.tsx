/**
 * Store Order Screen - order one product step by step (replaces the old bottom sheet).
 *
 * - ID cards: class -> all students or specific students -> live card preview.
 * - Uniform-style products: same size for everyone, or each student's own sizes.
 * - Book sets: an approved class book list.
 */
import {
  APPROVAL_STATUS,
  CUSTOM_FEATURES_KEY,
  PRODUCT_ATTRIBUTE_INPUT_TYPE,
  PRODUCT_KIND,
  STORE_CONFIG_KEY,
  getErrorMessage,
  type BookSet,
  type CartItemConfiguration,
  type CatalogProduct,
  type Class,
  type IdCardTemplate,
  type ProductAttribute,
  type Student,
  type StudentSizeEntry,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import {
  ChevronLeft,
  ImageOff,
  Package,
  Plus,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import {
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SubmitButton } from '@/components/common';
import { LoadingState } from '@/components/common/ListStates';
import {
  MultiSelectModal,
  SingleSelectModal,
} from '@/components/common/SelectionModal';
import { useAllClasses } from '@/features/classes';
import {
  classLabel,
  formatCurrency,
  lineAttributes,
  lineLevelAttributes,
  perStudentAttributes,
  productImageUrl,
  resolveTemplate,
  useAddCartItem,
  useBookSets,
  useCatalog,
  useClassStudents,
  useIdCardTemplates,
  type StudentSelection,
} from '@/features/store';
import { AttributeInput } from '@/features/store/components/AttributeInput';
import { CardPreviewImage } from '@/features/store/components/CardPreviewImage';
import {
  ChoiceCard,
  Notice,
  ORDER_COLOURS,
  OrderStep,
  PickerButton,
  QuantityStepper,
} from '@/features/store/components/OrderParts';
import { storeStyles as s } from '@/features/store/components/store-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

import { IdCardOrderForm } from './order/IdCardOrderForm';

type OrderMode = 'quantity' | 'students';
type Audience = 'all' | 'specific';
type ClassStudents = ReturnType<typeof useClassStudents>;

interface CustomFeatureRow {
  id: number;
  name: string;
  value: string;
}

/** Sheets that may be open over the screen. */
type OpenSheet = 'class' | 'students' | 'preview' | null;

const WHOLE_SCHOOL = '';

function parseListValue(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map(entry => entry.trim())
    .filter(Boolean);
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

/** Whether every required attribute has a value (a list needs at least one entry). */
function isComplete(
  required: ProductAttribute[],
  configuration: CartItemConfiguration,
): boolean {
  return required
    .filter(attribute => attribute.is_required)
    .every(attribute => {
      const value = configuration[attribute.code];
      return Array.isArray(value) ? value.length > 0 : Boolean(value);
    });
}

/** How many students still miss a required size. */
function countMissingSizes(
  students: Student[],
  attributes: ProductAttribute[],
  sizes: StudentSelection,
): number {
  return students.filter(student =>
    attributes.some(
      attribute =>
        attribute.is_required && !sizes[student.public_id]?.[attribute.code],
    ),
  ).length;
}

function countWithoutPhoto(students: Student[]): number {
  return students.filter(
    student => !student.profile_photo_url && !student.profile_photo_thumbnail,
  ).length;
}

/** The same value for one attribute on every chosen student. */
function applyToStudents(
  current: StudentSelection,
  students: Student[],
  code: string,
  value: string,
): StudentSelection {
  const next = { ...current };
  for (const student of students) {
    next[student.public_id] = { ...next[student.public_id], [code]: value };
  }
  return next;
}

function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter(value => value !== id) : [...list, id];
}

function classPickerLabel(section: Class | undefined, optional: boolean) {
  if (section) {
    return classLabel(section);
  }
  return optional ? 'Whole school' : '';
}

function allStudentsDescription(
  classStudents: ClassStudents,
  section: Class | undefined,
): string {
  if (classStudents.isLoading) {
    return 'Counting students…';
  }
  return `Everyone in ${section ? classLabel(section) : 'the class'} (${
    classStudents.total
  })`;
}

/** How many numbered steps the product's own section uses. */
function kindStepCount(
  isIdCard: boolean,
  isBookSet: boolean,
  canPreview: boolean,
): number {
  if (isIdCard) {
    return canPreview ? 3 : 2;
  }
  return isBookSet ? 2 : 3;
}

interface BlockerInput {
  isIdCard: boolean;
  isBookSet: boolean;
  perStudent: boolean;
  choosesStudents: boolean;
  hasBookSet: boolean;
  classId: string;
  hasTemplate: boolean;
  studentsLoading: boolean;
  studentCount: number;
  audience: Audience;
  missingSizes: number;
  lineOnlyComplete: boolean;
  lineComplete: boolean;
  customRows: CustomFeatureRow[];
}

/** Book set, class, design and students: what must be chosen first. */
function selectionBlocker(input: BlockerInput): string {
  if (input.isBookSet && !input.hasBookSet) {
    return 'Choose a book set.';
  }
  if (input.choosesStudents && !input.classId) {
    return 'Choose the class.';
  }
  if (input.isIdCard && !input.hasTemplate) {
    return 'This class has no approved ID card design yet.';
  }
  if (!input.choosesStudents) {
    return '';
  }
  if (input.studentsLoading) {
    return 'Loading students…';
  }
  if (input.studentCount === 0) {
    return input.audience === 'all'
      ? 'This class has no students yet.'
      : 'Pick the students.';
  }
  return '';
}

/** Sizes, options and extra details: what must be filled in. */
function optionsBlocker(input: BlockerInput): string {
  if (input.perStudent) {
    if (input.missingSizes > 0) {
      return `Fill in the required sizes for ${input.missingSizes} student${
        input.missingSizes === 1 ? '' : 's'
      }.`;
    }
    if (!input.lineOnlyComplete) {
      return 'Fill in the required options.';
    }
  } else if (!input.lineComplete) {
    return 'Fill in the required options.';
  }
  if (
    input.customRows.some(
      row => Boolean(row.name.trim()) !== Boolean(row.value.trim()),
    )
  ) {
    return 'Complete or remove the half-filled extra detail.';
  }
  return '';
}

/** What still stops the line from being added, or '' when it can be. */
function orderBlocker(input: BlockerInput): string {
  return selectionBlocker(input) || optionsBlocker(input);
}

function customFeatures(rows: CustomFeatureRow[]): Record<string, string> {
  return rows.reduce<Record<string, string>>((acc, row) => {
    if (row.name.trim() && row.value.trim()) {
      acc[row.name.trim()] = row.value.trim();
    }
    return acc;
  }, {});
}

interface PayloadInput {
  perStudent: boolean;
  isIdCard: boolean;
  isBookSet: boolean;
  lineOnlyAttributes: ProductAttribute[];
  configuration: CartItemConfiguration;
  customRows: CustomFeatureRow[];
  classId: string;
  audience: Audience;
  pickedIds: string[];
  chosenStudents: Student[];
  sizes: StudentSelection;
  bookSet: BookSet | undefined;
}

/** The cart line's configuration. */
function buildPayload(input: PayloadInput): CartItemConfiguration {
  const { configuration } = input;
  // Per student: each student's sizes go in `students`; the line-level options stay here.
  const payload: CartItemConfiguration = input.perStudent
    ? Object.fromEntries(
        input.lineOnlyAttributes
          .filter(attribute => configuration[attribute.code] !== undefined)
          .map(attribute => [attribute.code, configuration[attribute.code]]),
      )
    : { ...configuration };
  const custom = customFeatures(input.customRows);
  if (Object.keys(custom).length > 0) {
    payload[CUSTOM_FEATURES_KEY] = custom;
  }
  if (input.classId) {
    payload[STORE_CONFIG_KEY.CLASS] = input.classId;
  }
  if (input.isIdCard) {
    if (input.audience === 'all') {
      payload[STORE_CONFIG_KEY.ALL_STUDENTS] = true;
    } else {
      payload[STORE_CONFIG_KEY.STUDENT_IDS] = input.pickedIds;
    }
  }
  if (input.perStudent) {
    payload[STORE_CONFIG_KEY.STUDENTS] = input.chosenStudents.map(
      (student): StudentSizeEntry => ({
        student: student.public_id,
        ...input.sizes[student.public_id],
      }),
    );
  }
  if (input.isBookSet && input.bookSet) {
    payload[STORE_CONFIG_KEY.BOOK_SET] = input.bookSet.public_id;
  }
  return payload;
}

/** Classes, the ID card design or book sets, and the chosen students. */
function useOrderData(
  product: CatalogProduct,
  choosesStudents: boolean,
  classId: string,
  audience: Audience,
  pickedIds: string[],
) {
  const isIdCard = product.kind === PRODUCT_KIND.ID_CARD;
  const isBookSet = product.kind === PRODUCT_KIND.BOOK_SET;
  // Every page, so classes beyond the first 100 can be picked too.
  const { data: classesData } = useAllClasses();
  const sections = useMemo(() => classesData?.classes ?? [], [classesData]);
  const section = sections.find(item => item.public_id === classId);
  const { data: templatesResponse } = useIdCardTemplates(
    { status: APPROVAL_STATUS.APPROVED },
    isIdCard,
  );
  const { data: bookSetsResponse } = useBookSets(
    { status: APPROVAL_STATUS.APPROVED },
    isBookSet,
  );
  const template =
    isIdCard && section
      ? resolveTemplate(
          templatesResponse?.data ?? [],
          section,
          product.public_id,
        )
      : undefined;
  const bookSets = bookSetsResponse?.data ?? [];

  const classStudents = useClassStudents(
    choosesStudents && classId ? classId : undefined,
  );
  const chosenStudents = useMemo(
    () =>
      audience === 'all'
        ? classStudents.students
        : classStudents.students.filter(student =>
            pickedIds.includes(student.public_id),
          ),
    [audience, classStudents.students, pickedIds],
  );
  // The server counts "all students" itself, so use the class total there.
  const studentCount =
    audience === 'all' && isIdCard
      ? classStudents.total
      : chosenStudents.length;

  return {
    sections,
    section,
    template,
    bookSets,
    classStudents,
    chosenStudents,
    studentCount,
  };
}

function ProductHero({
  product,
  isBookSet,
}: Readonly<{ product: CatalogProduct; isBookSet: boolean }>) {
  const imageUrl = productImageUrl(product);
  return (
    <View style={styles.hero}>
      <View style={styles.heroImage}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.heroImageInner}
            resizeMode="contain"
          />
        ) : (
          <ImageOff size={24} color="#9ca3af" />
        )}
      </View>
      <View style={styles.flex}>
        <Text style={styles.heroTitle}>{product.name}</Text>
        <Text style={s.hint}>
          {isBookSet
            ? 'Priced from the class book list'
            : `${formatCurrency(product.price)} per ${product.unit_label}`}
        </Text>
      </View>
    </View>
  );
}

/** The first five chosen names, and how many more. */
function ChosenNames({ students }: Readonly<{ students: Student[] }>) {
  if (students.length === 0) {
    return null;
  }
  return (
    <Text style={s.hint} numberOfLines={2}>
      {students
        .slice(0, 5)
        .map(student => student.full_name)
        .join(', ')}
      {students.length > 5 ? ` +${students.length - 5} more` : ''}
    </Text>
  );
}

interface StudentPickerProps {
  section: Class | undefined;
  classStudents: ClassStudents;
  audience: Audience;
  onChooseAudience: (audience: Audience) => void;
  pickedCount: number;
  onOpenStudents: () => void;
  chosenStudents: Student[];
  isIdCard: boolean;
  noPhotoCount: number;
}

/** Everyone in the class, or specific students. */
function StudentPicker({
  section,
  classStudents,
  audience,
  onChooseAudience,
  pickedCount,
  onOpenStudents,
  chosenStudents,
  isIdCard,
  noPhotoCount,
}: Readonly<StudentPickerProps>) {
  const specific = audience === 'specific';
  return (
    <>
      <ChoiceCard
        icon={Users}
        title="All students"
        description={allStudentsDescription(classStudents, section)}
        selected={audience === 'all'}
        onSelect={() => onChooseAudience('all')}
      />
      <ChoiceCard
        icon={UserCheck}
        title="Specific students"
        description="Search by name or roll number"
        selected={specific}
        onSelect={() => onChooseAudience('specific')}
      />
      {specific && (
        <>
          <PickerButton
            label={
              pickedCount > 0
                ? `${pickedCount} ${plural(pickedCount, 'student', 'students')} selected`
                : ''
            }
            placeholder={
              classStudents.isLoading
                ? 'Loading students…'
                : 'Search and select students'
            }
            disabled={classStudents.isLoading}
            onPress={onOpenStudents}
          />
          <ChosenNames students={chosenStudents} />
        </>
      )}
      {isIdCard && noPhotoCount > 0 && (
        <Notice tone="warning">
          {noPhotoCount} student{noPhotoCount === 1 ? ' has' : 's have'} no
          profile photo; their card prints with a placeholder.
        </Notice>
      )}
    </>
  );
}

interface IdCardStepsProps {
  section: Class | undefined;
  template: IdCardTemplate | undefined;
  studentCount: number;
  classPicker: ReactNode;
  studentPicker: ReactNode;
  previewName: string;
  previewStudent: string;
  canChoosePreview: boolean;
  onOpenPreview: () => void;
}

/** Class, students and the live card preview (steps 1-3). */
function IdCardSteps({
  section,
  template,
  studentCount,
  classPicker,
  studentPicker,
  previewName,
  previewStudent,
  canChoosePreview,
  onOpenPreview,
}: Readonly<IdCardStepsProps>) {
  return (
    <>
      <OrderStep
        step={1}
        title="Choose the class"
        description="The card design approved for this class is used."
        complete={Boolean(template)}
      >
        {classPicker}
        {section && template && (
          <Notice tone="success">
            Prints with {template.name}
            {template.is_default ? ' (school default)' : ''}
          </Notice>
        )}
        {section && !template && (
          <Notice tone="warning">
            No approved ID card design for {classLabel(section)} yet. Choose one
            in Store Setup.
          </Notice>
        )}
      </OrderStep>

      <OrderStep
        step={2}
        title="Who are the cards for?"
        description="One card per student, filled in from their profile."
        complete={Boolean(template) && studentCount > 0}
      >
        {template ? (
          studentPicker
        ) : (
          <Text style={s.hint}>Choose a class first.</Text>
        )}
      </OrderStep>

      {template?.can_preview && (
        <OrderStep step={3} title="Card preview">
          <Text style={s.hint}>
            {previewName ? `Showing ${previewName}` : 'Sample details'}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.previewRow}>
              <CardPreviewImage
                path={template.front_preview_url}
                student={previewStudent || undefined}
                orientation={template.design?.orientation}
                width={240}
              />
              {template.design?.has_back && (
                <CardPreviewImage
                  path={template.back_preview_url}
                  student={previewStudent || undefined}
                  orientation={template.design?.orientation}
                  width={240}
                />
              )}
            </View>
          </ScrollView>
          {canChoosePreview && (
            <PickerButton
              label={previewName ? `Preview as ${previewName}` : ''}
              placeholder="Preview as another student"
              onPress={onOpenPreview}
            />
          )}
        </OrderStep>
      )}
    </>
  );
}

interface BookSetStepsProps {
  bookSets: BookSet[];
  bookSet: BookSet | undefined;
  onChooseBookSet: (bookSet: BookSet) => void;
  quantity: number;
  onChangeQuantity: (quantity: number) => void;
}

/** The book set and how many sets (steps 1-2). */
function BookSetSteps({
  bookSets,
  bookSet,
  onChooseBookSet,
  quantity,
  onChangeQuantity,
}: Readonly<BookSetStepsProps>) {
  return (
    <>
      <OrderStep
        step={1}
        title="Choose the book set"
        complete={Boolean(bookSet)}
      >
        {bookSets.length === 0 ? (
          <Notice tone="warning">
            No approved book sets yet. Request one in Store Setup on the web.
          </Notice>
        ) : (
          <View style={s.optionRow}>
            {bookSets.map(set => {
              const active = set.public_id === bookSet?.public_id;
              return (
                <TouchableOpacity
                  key={set.public_id}
                  style={[s.option, active && s.optionActive]}
                  onPress={() => onChooseBookSet(set)}
                >
                  <Text style={[s.optionText, active && s.optionTextActive]}>
                    {set.class_name} — {set.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
        {bookSet?.items.map((book, index) => (
          <Text key={`${book.title}-${index}`} style={s.hint}>
            {book.title}
            {book.quantity > 1 ? ` × ${book.quantity}` : ''} ·{' '}
            {formatCurrency(book.line_total)}
          </Text>
        ))}
      </OrderStep>
      <OrderStep step={2} title="How many sets?">
        <QuantityStepper value={quantity} onChange={onChangeQuantity} />
      </OrderStep>
    </>
  );
}

interface LineOptionsProps {
  attributes: ProductAttribute[];
  listTexts: Record<string, string>;
  configuration: CartItemConfiguration;
  onChangeList: (code: string, text: string) => void;
  onChangeValue: (code: string, value: string) => void;
}

/**
 * The line's options. A list keeps the typed text, so the box always shows what will be
 * sent, also after switching between "quantity" and "each student".
 */
function LineOptions({
  attributes,
  listTexts,
  configuration,
  onChangeList,
  onChangeValue,
}: Readonly<LineOptionsProps>) {
  return (
    <>
      {attributes.map(attribute => (
        <View key={attribute.code}>
          <Text style={s.label}>
            {attribute.display_name}
            {attribute.is_required ? ' *' : ' (optional)'}
          </Text>
          {attribute.input_type === PRODUCT_ATTRIBUTE_INPUT_TYPE.LIST ? (
            <TextInput
              style={[s.input, styles.multiline]}
              multiline
              placeholder="Separate entries with commas or spaces"
              value={listTexts[attribute.code] ?? ''}
              onChangeText={text => onChangeList(attribute.code, text)}
            />
          ) : (
            <AttributeInput
              attribute={attribute}
              value={String(configuration[attribute.code] ?? '')}
              onChange={value => onChangeValue(attribute.code, value)}
            />
          )}
        </View>
      ))}
    </>
  );
}

interface StudentSizesProps {
  students: Student[];
  attributes: ProductAttribute[];
  everyone: Record<string, string>;
  onChangeEveryone: (code: string, value: string) => void;
  sizes: StudentSelection;
  onChangeStudent: (studentId: string, code: string, value: string) => void;
}

/** "Set for everyone", then each chosen student's own sizes. */
function StudentSizes({
  students,
  attributes,
  everyone,
  onChangeEveryone,
  sizes,
  onChangeStudent,
}: Readonly<StudentSizesProps>) {
  if (students.length === 0) {
    return <Text style={s.hint}>Choose the students first.</Text>;
  }
  if (attributes.length === 0) {
    return <Text style={s.hint}>No sizes needed; one piece per student.</Text>;
  }
  return (
    <>
      {students.length > 1 && (
        <View style={styles.everyone}>
          <Text style={styles.everyoneTitle}>Set for everyone</Text>
          {attributes.map(attribute => (
            <View key={attribute.code} style={styles.sizeField}>
              <Text style={s.hint}>{attribute.display_name}</Text>
              <AttributeInput
                compact
                attribute={attribute}
                value={everyone[attribute.code] ?? ''}
                onChange={value => onChangeEveryone(attribute.code, value)}
              />
            </View>
          ))}
        </View>
      )}
      {students.map(student => (
        <View key={student.public_id} style={styles.studentRow}>
          <Text style={styles.studentName}>
            {student.full_name}
            {student.roll_number ? (
              <Text style={s.hint}>
                {'  '}Roll {student.roll_number}
              </Text>
            ) : null}
          </Text>
          {attributes.map(attribute => (
            <View key={attribute.code} style={styles.sizeField}>
              <Text style={s.hint}>
                {attribute.display_name}
                {attribute.is_required ? ' *' : ''}
              </Text>
              <AttributeInput
                compact
                attribute={attribute}
                value={sizes[student.public_id]?.[attribute.code] ?? ''}
                onChange={value =>
                  onChangeStudent(student.public_id, attribute.code, value)
                }
              />
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

interface StandardStepsProps {
  mode: OrderMode;
  onChooseMode: (mode: OrderMode) => void;
  studentCount: number;
  classPicker: ReactNode;
  studentPicker: ReactNode;
  lineOptions: (attributes: ProductAttribute[]) => ReactNode;
  attributes: ProductAttribute[];
  lineOnlyAttributes: ProductAttribute[];
  studentSizes: ReactNode;
  quantity: number;
  onChangeQuantity: (quantity: number) => void;
}

/** Order mode, class and students, then sizes or options (steps 1-3). */
function StandardSteps({
  mode,
  onChooseMode,
  studentCount,
  classPicker,
  studentPicker,
  lineOptions,
  attributes,
  lineOnlyAttributes,
  studentSizes,
  quantity,
  onChangeQuantity,
}: Readonly<StandardStepsProps>) {
  const perStudent = mode === 'students';
  return (
    <>
      <OrderStep step={1} title="How do you want to order?">
        <ChoiceCard
          icon={Package}
          title="Same size for everyone"
          description="Pick the options once and set a quantity."
          selected={mode === 'quantity'}
          onSelect={() => onChooseMode('quantity')}
        />
        <ChoiceCard
          icon={Users}
          title="Each student's own size"
          description="Choose students and enter their sizes."
          selected={perStudent}
          onSelect={() => onChooseMode('students')}
        />
      </OrderStep>

      <OrderStep
        step={2}
        title={perStudent ? 'Class and students' : 'Class (optional)'}
        description={
          perStudent
            ? 'Choose the class, then everyone or specific students.'
            : "Pick a class to use that class's look."
        }
        complete={perStudent ? studentCount > 0 : undefined}
      >
        {classPicker}
        {perStudent && studentPicker}
      </OrderStep>

      <OrderStep
        step={3}
        title={perStudent ? "Each student's sizes" : 'Options and quantity'}
      >
        {perStudent ? (
          <>
            {lineOptions(lineOnlyAttributes)}
            {studentSizes}
          </>
        ) : (
          <>
            {lineOptions(attributes)}
            <View>
              <Text style={s.label}>Quantity</Text>
              <QuantityStepper value={quantity} onChange={onChangeQuantity} />
            </View>
          </>
        )}
      </OrderStep>
    </>
  );
}

/** Free-form name / value details the catalog does not cover. */
function ExtraDetailsStep({
  step,
  rows,
  setRows,
}: Readonly<{
  step: number;
  rows: CustomFeatureRow[];
  setRows: Dispatch<SetStateAction<CustomFeatureRow[]>>;
}>) {
  const updateRow = (id: number, change: Partial<CustomFeatureRow>) =>
    setRows(current =>
      current.map(entry => (entry.id === id ? { ...entry, ...change } : entry)),
    );
  return (
    <OrderStep
      step={step}
      title="Extra details (optional)"
      description="Anything the catalog does not cover, such as embroidery."
    >
      {rows.map(row => (
        <View key={row.id} style={styles.customRow}>
          <TextInput
            style={[s.input, styles.flex]}
            placeholder="Feature"
            value={row.name}
            onChangeText={text => updateRow(row.id, { name: text })}
          />
          <TextInput
            style={[s.input, styles.flex]}
            placeholder="Value"
            value={row.value}
            onChangeText={text => updateRow(row.id, { value: text })}
          />
          <TouchableOpacity
            onPress={() =>
              setRows(current => current.filter(entry => entry.id !== row.id))
            }
            accessibilityLabel="Remove detail"
          >
            <X size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      ))}
      <TouchableOpacity
        style={s.secondaryButton}
        onPress={() =>
          setRows(current => [
            ...current,
            { id: Date.now(), name: '', value: '' },
          ])
        }
      >
        <Plus size={14} color="#2563eb" />
        <Text style={s.secondaryButtonText}>Add a detail</Text>
      </TouchableOpacity>
    </OrderStep>
  );
}

function OrderForm({ product }: Readonly<{ product: CatalogProduct }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const isIdCard = product.kind === PRODUCT_KIND.ID_CARD;
  const isBookSet = product.kind === PRODUCT_KIND.BOOK_SET;
  const isStandard = !isIdCard && !isBookSet;

  const [mode, setMode] = useState<OrderMode>('quantity');
  const [classId, setClassId] = useState('');
  const [audience, setAudience] = useState<Audience>('all');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [sizes, setSizes] = useState<StudentSelection>({});
  const [everyone, setEveryone] = useState<Record<string, string>>({});
  const [configuration, setConfiguration] = useState<CartItemConfiguration>({});
  // What was typed in each list option; the configuration holds the parsed entries.
  const [listTexts, setListTexts] = useState<Record<string, string>>({});
  const [customRows, setCustomRows] = useState<CustomFeatureRow[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [bookSet, setBookSet] = useState<BookSet | undefined>();
  const [previewId, setPreviewId] = useState('');
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const addItem = useAddCartItem();

  const perStudent = isStandard && mode === 'students';
  const choosesStudents = isIdCard || perStudent;

  const {
    sections,
    section,
    template,
    bookSets,
    classStudents,
    chosenStudents,
    studentCount,
  } = useOrderData(product, choosesStudents, classId, audience, pickedIds);

  const attributes = lineAttributes(product);
  const studentAttributes = perStudentAttributes(attributes);
  // Per-student lines still carry these on the line, so they are asked for once.
  const lineOnlyAttributes = lineLevelAttributes(attributes);
  const pieces = choosesStudents ? studentCount : quantity;
  const unitPrice = Number(isBookSet ? (bookSet?.price ?? 0) : product.price);
  const noPhotoCount = isIdCard ? countWithoutPhoto(chosenStudents) : 0;
  const previewStudent = previewId || chosenStudents[0]?.public_id || '';
  const previewName =
    classStudents.students.find(student => student.public_id === previewStudent)
      ?.full_name ?? '';

  const chooseClass = (next: string) => {
    setClassId(next);
    setPickedIds([]);
    setSizes({});
    setPreviewId('');
  };

  const chooseMode = (next: OrderMode) => {
    setMode(next);
    chooseClass('');
    setAudience('all');
  };

  const setListText = (code: string, text: string) => {
    setListTexts(current => ({ ...current, [code]: text }));
    setConfiguration(current => ({ ...current, [code]: parseListValue(text) }));
  };
  const setOptionValue = (code: string, value: string) =>
    setConfiguration(current => ({ ...current, [code]: value }));

  const setStudentValue = (studentId: string, code: string, value: string) =>
    setSizes(current => ({
      ...current,
      [studentId]: { ...current[studentId], [code]: value },
    }));

  const setForEveryone = (code: string, value: string) => {
    setEveryone(current => ({ ...current, [code]: value }));
    setSizes(current => applyToStudents(current, chosenStudents, code, value));
  };

  const blocker = orderBlocker({
    isIdCard,
    isBookSet,
    perStudent,
    choosesStudents,
    hasBookSet: Boolean(bookSet),
    classId,
    hasTemplate: Boolean(template),
    studentsLoading: classStudents.isLoading,
    studentCount,
    audience,
    missingSizes: perStudent
      ? countMissingSizes(chosenStudents, studentAttributes, sizes)
      : 0,
    lineOnlyComplete: isComplete(lineOnlyAttributes, configuration),
    lineComplete: isComplete(attributes, configuration),
    customRows,
  });

  const handleAdd = () => {
    const payload = buildPayload({
      perStudent,
      isIdCard,
      isBookSet,
      lineOnlyAttributes,
      configuration,
      customRows,
      classId,
      audience,
      pickedIds,
      chosenStudents,
      sizes,
      bookSet,
    });
    addItem.mutate(
      {
        product_public_id: product.public_id,
        quantity: choosesStudents ? undefined : quantity,
        configuration: payload,
      },
      {
        onSuccess: () => {
          showToast('success', `${product.name} added to cart`);
          navigation.goBack();
        },
        onError: error =>
          showToast('error', getErrorMessage(error, 'Could not add this item')),
      },
    );
  };

  const classPicker = (optional: boolean) => (
    <PickerButton
      label={classPickerLabel(section, optional)}
      placeholder="Choose the class"
      onPress={() => setSheet('class')}
    />
  );

  const studentPicker = classId ? (
    <StudentPicker
      section={section}
      classStudents={classStudents}
      audience={audience}
      onChooseAudience={setAudience}
      pickedCount={pickedIds.length}
      onOpenStudents={() => setSheet('students')}
      chosenStudents={chosenStudents}
      isIdCard={isIdCard}
      noPhotoCount={noPhotoCount}
    />
  ) : null;

  const lineOptions = (shown: ProductAttribute[]) => (
    <LineOptions
      attributes={shown}
      listTexts={listTexts}
      configuration={configuration}
      onChangeList={setListText}
      onChangeValue={setOptionValue}
    />
  );

  const extraStep =
    kindStepCount(isIdCard, isBookSet, Boolean(template?.can_preview)) + 1;

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ProductHero product={product} isBookSet={isBookSet} />

        {isIdCard && (
          <IdCardSteps
            section={section}
            template={template}
            studentCount={studentCount}
            classPicker={classPicker(false)}
            studentPicker={studentPicker}
            previewName={previewName}
            previewStudent={previewStudent}
            canChoosePreview={chosenStudents.length > 1}
            onOpenPreview={() => setSheet('preview')}
          />
        )}

        {isBookSet && (
          <BookSetSteps
            bookSets={bookSets}
            bookSet={bookSet}
            onChooseBookSet={setBookSet}
            quantity={quantity}
            onChangeQuantity={setQuantity}
          />
        )}

        {isStandard && (
          <StandardSteps
            mode={mode}
            onChooseMode={chooseMode}
            studentCount={studentCount}
            classPicker={classPicker(!perStudent)}
            studentPicker={studentPicker}
            lineOptions={lineOptions}
            attributes={attributes}
            lineOnlyAttributes={lineOnlyAttributes}
            studentSizes={
              <StudentSizes
                students={chosenStudents}
                attributes={studentAttributes}
                everyone={everyone}
                onChangeEveryone={setForEveryone}
                sizes={sizes}
                onChangeStudent={setStudentValue}
              />
            }
            quantity={quantity}
            onChangeQuantity={setQuantity}
          />
        )}

        <ExtraDetailsStep
          step={extraStep}
          rows={customRows}
          setRows={setCustomRows}
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {blocker ? <Text style={styles.blocker}>{blocker}</Text> : null}
        <View style={styles.footerRow}>
          <View>
            <Text style={s.hint}>
              {formatCurrency(unitPrice)} × {pieces}
            </Text>
            <Text style={styles.total}>
              {formatCurrency(unitPrice * pieces)}
            </Text>
          </View>
          <View style={styles.footerButton}>
            <SubmitButton
              label="Add to cart"
              onPress={handleAdd}
              isLoading={addItem.isPending}
              disabled={Boolean(blocker)}
            />
          </View>
        </View>
      </View>

      <SingleSelectModal
        visible={sheet === 'class'}
        onClose={() => setSheet(null)}
        title="Choose the class"
        options={[
          ...(choosesStudents
            ? []
            : [{ value: WHOLE_SCHOOL, label: 'Whole school' }]),
          ...sections.map(item => ({
            value: item.public_id,
            label: classLabel(item),
          })),
        ]}
        selectedValue={classId}
        onSelect={value => chooseClass(value)}
      />
      <MultiSelectModal
        visible={sheet === 'students'}
        onClose={() => setSheet(null)}
        title="Select students"
        options={classStudents.options}
        selectedValues={pickedIds}
        onToggle={value => setPickedIds(current => toggleId(current, value))}
        onSave={() => undefined}
        saveButtonText={`Done (${pickedIds.length} selected)`}
        searchable
        searchPlaceholder="Name or roll number"
      />
      <SingleSelectModal
        visible={sheet === 'preview'}
        onClose={() => setSheet(null)}
        title="Preview as"
        options={chosenStudents.map(student => ({
          value: student.public_id,
          label: student.full_name,
        }))}
        selectedValue={previewStudent}
        onSelect={value => setPreviewId(value)}
      />
    </>
  );
}

export default function StoreOrderScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'StoreOrder'>>();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useCatalog();
  const product = data?.data.find(
    item => item.public_id === route.params.productId,
  );

  let content: ReactNode;
  if (isLoading) {
    content = <LoadingState color={ORDER_COLOURS.accent} />;
  } else if (!product) {
    content = (
      <Text style={[s.hint, styles.missing]}>
        This product is not available.
      </Text>
    );
  } else if (!product.is_published) {
    content = (
      <View style={styles.content}>
        <Notice tone="warning">
          {product.name} is not published yet. Set it up and publish it before
          ordering.
        </Notice>
        <TouchableOpacity
          style={[s.secondaryButton, styles.missingAction]}
          onPress={() =>
            navigation.replace('StoreProductSetup', {
              productId: product.public_id,
            })
          }
        >
          <Text style={s.secondaryButtonText}>Set up & publish</Text>
        </TouchableOpacity>
      </View>
    );
  } else if (product.kind === PRODUCT_KIND.ID_CARD) {
    // ID cards: several classes at once, students across classes, live preview.
    content = <IdCardOrderForm key={product.public_id} product={product} />;
  } else {
    content = <OrderForm key={product.public_id} product={product} />;
  }

  return (
    <View style={[layoutStyles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          accessibilityLabel="Back"
        >
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {product ? `Order ${product.name}` : 'Order'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: ORDER_COLOURS.border,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: ORDER_COLOURS.text,
    marginHorizontal: 12,
  },
  headerSpacer: { width: 24 },
  content: { padding: 16, paddingBottom: 32 },
  missing: { padding: 24, textAlign: 'center' },
  missingAction: { marginTop: 12 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: ORDER_COLOURS.accentSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  heroImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroImageInner: { width: '100%', height: '100%' },
  heroTitle: { fontSize: 16, fontWeight: '700', color: ORDER_COLOURS.text },
  previewRow: { flexDirection: 'row', gap: 10 },
  everyone: {
    backgroundColor: '#f0f9ff',
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  everyoneTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: ORDER_COLOURS.accentText,
  },
  studentRow: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 10,
    gap: 8,
  },
  studentName: { fontSize: 14, fontWeight: '600', color: ORDER_COLOURS.text },
  sizeField: { gap: 4 },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: ORDER_COLOURS.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  blocker: {
    fontSize: 12,
    color: ORDER_COLOURS.warning,
    backgroundColor: ORDER_COLOURS.warningSoft,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  total: { fontSize: 20, fontWeight: '800', color: ORDER_COLOURS.accent },
  footerButton: { flex: 1, maxWidth: 200 },
});
