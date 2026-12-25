/**
 * The step sections of the book set and standard product order form. Each takes its
 * values and change handlers from the form.
 */
import {
  PRODUCT_ATTRIBUTE_INPUT_TYPE,
  type BookSet,
  type CartItemConfiguration,
  type CatalogProduct,
  type Class,
  type ProductAttribute,
  type Student,
} from '@educard/shared';
import {
  ImageOff,
  Package,
  Plus,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';
import {
  memo,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { Image, Text, TextInput, TouchableOpacity, View } from 'react-native';

import {
  formatCurrency,
  productImageUrl,
  type StudentSelection,
} from '@/features/store';
import { AttributeInput } from '@/features/store/components/AttributeInput';
import {
  ChoiceCard,
  Notice,
  OrderStep,
  PickerButton,
  QuantityStepper,
} from '@/features/store/components/OrderParts';
import { storeStyles as s } from '@/features/store/components/store-styles';

import { styles } from './order-form-styles';
import {
  allStudentsDescription,
  plural,
  type Audience,
  type ClassStudents,
  type CustomFeatureRow,
  type OrderMode,
} from './order-rules';

export function ProductHero({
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
}

/** Everyone in the class, or specific students. */
export function StudentPicker({
  section,
  classStudents,
  audience,
  onChooseAudience,
  pickedCount,
  onOpenStudents,
  chosenStudents,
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
                ? `${pickedCount} ${plural(
                    pickedCount,
                    'student',
                    'students',
                  )} selected`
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
export function BookSetSteps({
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
export function LineOptions({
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
export function StudentSizes({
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
        <StudentSizeRow
          key={student.public_id}
          student={student}
          attributes={attributes}
          values={sizes[student.public_id]}
          onChangeStudent={onChangeStudent}
        />
      ))}
    </>
  );
}

interface StudentSizeRowProps {
  student: Student;
  attributes: ProductAttribute[];
  values: Record<string, string> | undefined;
  onChangeStudent: (studentId: string, code: string, value: string) => void;
}

/**
 * One chosen student's size inputs. Memoized: a change replaces only that student's values
 * (onChangeStudent and attributes are stable), so typing does not re-render the whole class.
 * Kept in the form's ScrollView rather than a FlatList, which would unmount focused inputs.
 */
const StudentSizeRow = memo(function StudentSizeRow({
  student,
  attributes,
  values,
  onChangeStudent,
}: Readonly<StudentSizeRowProps>) {
  return (
    <View style={styles.studentRow}>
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
            value={values?.[attribute.code] ?? ''}
            onChange={value =>
              onChangeStudent(student.public_id, attribute.code, value)
            }
          />
        </View>
      ))}
    </View>
  );
});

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
export function StandardSteps({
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
export function ExtraDetailsStep({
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
