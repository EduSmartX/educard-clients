/**
 * Store Order Screen - order one product step by step (replaces the old bottom sheet).
 *
 * - ID cards: IdCardOrderForm (classes -> students -> live card preview).
 * - Uniform-style products: same size for everyone, or each student's own sizes.
 * - Book sets: an approved class book list.
 */
import {
  PRODUCT_KIND,
  getErrorMessage,
  type BookSet,
  type CartItemConfiguration,
  type CatalogProduct,
  type ProductAttribute,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SubmitButton } from '@/components/common';
import { LoadingState } from '@/components/common/ListStates';
import {
  MultiSelectModal,
  SingleSelectModal,
} from '@/components/common/SelectionModal';
import {
  classLabel,
  formatCurrency,
  lineAttributes,
  lineLevelAttributes,
  perStudentAttributes,
  useAddCartItem,
  useCatalog,
  type StudentSelection,
} from '@/features/store';
import {
  Notice,
  ORDER_COLOURS,
  PickerButton,
} from '@/features/store/components/OrderParts';
import { storeStyles as s } from '@/features/store/components/store-styles';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

import { IdCardOrderForm } from './order/IdCardOrderForm';
import { styles } from './order/order-form-styles';
import {
  applyToStudents,
  buildPayload,
  classPickerLabel,
  countMissingSizes,
  isComplete,
  kindStepCount,
  orderBlocker,
  parseListValue,
  toggleId,
  WHOLE_SCHOOL,
  type Audience,
  type CustomFeatureRow,
  type OpenSheet,
  type OrderMode,
} from './order/order-rules';
import {
  BookSetSteps,
  ExtraDetailsStep,
  LineOptions,
  ProductHero,
  StandardSteps,
  StudentPicker,
  StudentSizes,
} from './order/OrderSteps';
import { useOrderData } from './order/use-order-data';

/**
 * Book set and standard products; ID cards use IdCardOrderForm. listTexts keeps what was
 * typed in each list option; the configuration holds the parsed entries.
 */
function OrderForm({ product }: Readonly<{ product: CatalogProduct }>) {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const isBookSet = product.kind === PRODUCT_KIND.BOOK_SET;
  const isStandard = !isBookSet;

  const [mode, setMode] = useState<OrderMode>('quantity');
  const [classId, setClassId] = useState('');
  const [audience, setAudience] = useState<Audience>('all');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [sizes, setSizes] = useState<StudentSelection>({});
  const [everyone, setEveryone] = useState<Record<string, string>>({});
  const [configuration, setConfiguration] = useState<CartItemConfiguration>({});
  const [listTexts, setListTexts] = useState<Record<string, string>>({});
  const [customRows, setCustomRows] = useState<CustomFeatureRow[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [bookSet, setBookSet] = useState<BookSet | undefined>();
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const addItem = useAddCartItem();

  const perStudent = isStandard && mode === 'students';

  const {
    sections,
    section,
    bookSets,
    classStudents,
    chosenStudents,
    studentCount,
  } = useOrderData(product, perStudent, classId, audience, pickedIds);

  // Memoized so the per-student size rows keep the same attribute list between renders.
  const attributes = useMemo(() => lineAttributes(product), [product]);
  const studentAttributes = useMemo(
    () => perStudentAttributes(attributes),
    [attributes],
  );
  // Per-student lines still carry these on the line, so they are asked for once.
  const lineOnlyAttributes = useMemo(
    () => lineLevelAttributes(attributes),
    [attributes],
  );
  const pieces = perStudent ? studentCount : quantity;
  const unitPrice = Number(isBookSet ? (bookSet?.price ?? 0) : product.price);

  const chooseClass = (next: string) => {
    setClassId(next);
    setPickedIds([]);
    setSizes({});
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

  const setStudentValue = useCallback(
    (studentId: string, code: string, value: string) =>
      setSizes(current => ({
        ...current,
        [studentId]: { ...current[studentId], [code]: value },
      })),
    [],
  );

  const setForEveryone = (code: string, value: string) => {
    setEveryone(current => ({ ...current, [code]: value }));
    setSizes(current => applyToStudents(current, chosenStudents, code, value));
  };

  const blocker = orderBlocker({
    isBookSet,
    perStudent,
    hasBookSet: Boolean(bookSet),
    classId,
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
      isBookSet,
      lineOnlyAttributes,
      configuration,
      customRows,
      classId,
      chosenStudents,
      sizes,
      bookSet,
    });
    addItem.mutate(
      {
        product_public_id: product.public_id,
        quantity: perStudent ? undefined : quantity,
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

  const lineOptions = (shown: ProductAttribute[]) => (
    <LineOptions
      attributes={shown}
      listTexts={listTexts}
      configuration={configuration}
      onChangeList={setListText}
      onChangeValue={setOptionValue}
    />
  );

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ProductHero product={product} isBookSet={isBookSet} />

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
            classPicker={
              <PickerButton
                label={classPickerLabel(section, !perStudent)}
                placeholder="Choose the class"
                onPress={() => setSheet('class')}
              />
            }
            studentPicker={
              classId ? (
                <StudentPicker
                  section={section}
                  classStudents={classStudents}
                  audience={audience}
                  onChooseAudience={setAudience}
                  pickedCount={pickedIds.length}
                  onOpenStudents={() => setSheet('students')}
                  chosenStudents={chosenStudents}
                />
              ) : null
            }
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
          step={kindStepCount(isBookSet) + 1}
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
          ...(perStudent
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
    </>
  );
}

/** Order a product. ID cards get their own form: several classes at once, students across classes, live preview. */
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
