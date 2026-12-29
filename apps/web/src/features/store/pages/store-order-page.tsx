/**
 * Order one product: a guided, step-by-step page instead of a popup.
 *
 * - ID cards: class -> all students or specific students -> live card preview.
 * - Uniform-style products: same size for everyone (size x quantity), or each
 *   student's own sizes.
 * - Book sets: an approved class book list.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ImageOff,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  UserCheck,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  APPROVAL_STATUS,
  PRODUCT_KIND,
  getErrorMessage,
  type BookSet,
  type CartItemConfiguration,
  type CatalogProduct,
  type Class,
  type IdCardTemplate,
  type ProductAttribute,
  type StudentListItem,
} from '@educard/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Skeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/constants/app-config';
import { useAllClasses } from '@/features/classes/hooks/use-classes';
import { StudentMultiPicker } from '@/features/students/components/student-multi-picker';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { BookSetPicker, SectionSelect } from '../components/class-resolved-pickers';
import { AttributeField } from '../components/order/attribute-field';
import {
  CustomFeaturesEditor,
  type CustomFeatureRow,
} from '../components/order/custom-features-editor';
import {
  IdCardClassesPicker,
  type ClassCardPlan,
} from '../components/order/id-card-classes-picker';
import { IdCardPreviewPanel } from '../components/order/id-card-preview-panel';
import { ChoiceCard, OrderStep } from '../components/order/order-step';
import { OrderSummary } from '../components/order/order-summary';
import { StudentSizesTable } from '../components/order/student-sizes-table';
import { useClassStudents } from '../hooks/use-class-students';
import { useAddCartItem, useCatalog, useIdCardTemplates } from '../hooks/use-store';
import {
  addedToCartMessage,
  allStudentsDescription,
  buildClassPlans,
  buildSummaryRows,
  cartRequestOf,
  chosenStudentsOf,
  countMissingPhotos,
  countStudents,
  orderBlocker,
  orderShapeOf,
  pickerClassIdsOf,
  stepNumbers,
  studentsClassIdOf,
  type Audience,
  type OrderDraft,
  type OrderMode,
} from '../utils/order-form';
import {
  classLabel,
  classOrderedFrom,
  formatCurrency,
  lineLevelAttributes,
  orderScopedAttributes,
  perStudentAttributes,
  resolveTemplate,
  storeProductSetupPath,
  type StudentSelection,
} from '../utils/store-format';

function QuantityStepper({
  value,
  onChange,
}: Readonly<{ value: number; onChange: (n: number) => void }>) {
  return (
    <div className="inline-flex items-center rounded-lg border">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(1, value - 1))}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <Input
        type="number"
        min={1}
        aria-label="Quantity"
        className="h-9 w-20 border-0 text-center shadow-none focus-visible:ring-0"
        value={value}
        onChange={(event) => onChange(Math.max(1, Number(event.target.value) || 1))}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Increase quantity"
        onClick={() => onChange(value + 1)}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}

function AttributeFields({
  attributes,
  configuration,
  onChange,
}: Readonly<{
  attributes: ProductAttribute[];
  configuration: CartItemConfiguration;
  onChange: (code: string, value: string | string[]) => void;
}>) {
  return (
    <>
      {attributes.map((attribute) => (
        <AttributeField
          key={attribute.code}
          attribute={attribute}
          value={configuration[attribute.code]}
          onChange={(value) => onChange(attribute.code, value)}
        />
      ))}
    </>
  );
}

/**
 * Every piece of state on the order form, and everything that follows from it. ID cards
 * take one or more classes (one cart line per class, for each class that has picked
 * students when picking specific ones). Classes are read on every page, so "All classes"
 * really covers every class section. Per-student lines still carry the line-level
 * attributes, so those are asked for once. Changing the classes keeps the students picked
 * from classes still chosen.
 */
function useOrderForm(product: CatalogProduct) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<OrderMode>('quantity');
  const [classId, setClassId] = useState('');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [previewClassId, setPreviewClassId] = useState('');
  const [audience, setAudience] = useState<Audience>('all');
  const [picked, setPicked] = useState<StudentListItem[]>([]);
  const [sizes, setSizes] = useState<StudentSelection>({});
  const [configuration, setConfiguration] = useState<CartItemConfiguration>({});
  const [customRows, setCustomRows] = useState<CustomFeatureRow[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [bookSet, setBookSet] = useState<BookSet | undefined>();
  const [previewStudentId, setPreviewStudentId] = useState('');
  const addItem = useAddCartItem();

  const shape = orderShapeOf(product, { mode, classId, classIds, audience });
  const { isIdCard, multiClass, specific } = shape;

  const { data: classesResponse, isLoading: classesLoading } = useAllClasses();
  const sections = useMemo(() => classesResponse?.data ?? [], [classesResponse]);
  const section = sections.find((item) => item.public_id === shape.activeClassId);
  const { data: templatesResponse, isLoading: templatesLoading } = useIdCardTemplates({
    status: APPROVAL_STATUS.APPROVED,
  });
  const templates = useMemo(() => templatesResponse?.data ?? [], [templatesResponse]);
  // An ID card product is offered only for the classes whose live card is this product's.
  const cardSections = useMemo(
    () =>
      isIdCard
        ? sections.filter((item) => resolveTemplate(templates, item, product.public_id))
        : sections,
    [isIdCard, sections, templates, product.public_id]
  );
  const template =
    isIdCard && section ? resolveTemplate(templates, section, product.public_id) : undefined;
  const orderedFrom =
    isIdCard && section ? classOrderedFrom(templates, section, product.public_id) : '';

  const classPlans = useMemo(
    () => (isIdCard ? buildClassPlans(classIds, sections, templates, product.public_id) : []),
    [isIdCard, classIds, sections, templates, product.public_id]
  );
  const readyPlans = classPlans.filter((plan) => plan.ready);
  const previewPlan =
    readyPlans.find((plan) => plan.section.public_id === previewClassId) ?? readyPlans[0];
  const previewSectionId = previewPlan?.section.public_id;

  const classStudents = useClassStudents(studentsClassIdOf(shape, previewPlan));
  const chosenStudents = useMemo(
    () => chosenStudentsOf(specific, multiClass, picked, previewSectionId, classStudents.students),
    [specific, multiClass, picked, previewSectionId, classStudents.students]
  );
  const pickedClassIds = new Set(picked.map((student) => student.class_id));
  const orderedPlans = specific
    ? readyPlans.filter((plan) => pickedClassIds.has(plan.section.public_id))
    : readyPlans;

  const lineAttributes = orderScopedAttributes(product.attributes);
  const studentAttributes = perStudentAttributes(lineAttributes);

  const draft: OrderDraft = {
    ...shape,
    product,
    section,
    template,
    orderedFrom,
    readyPlans,
    orderedPlans,
    picked,
    chosenStudents,
    studentCount: countStudents(shape, picked, readyPlans, classStudents.total, chosenStudents),
    studentsLoading: classStudents.isLoading,
    classTotal: classStudents.total,
    bookSet,
    sizes,
    configuration,
    customRows,
    studentAttributes,
    lineOnlyAttributes: lineLevelAttributes(lineAttributes),
    quantity,
  };

  const chooseClass = (next: string) => {
    setClassId(next);
    setPicked([]);
    setSizes({});
    setPreviewStudentId('');
  };

  const chooseClasses = (next: string[]) => {
    setClassIds(next);
    setPicked((current) => current.filter((student) => next.includes(student.class_id)));
    setPreviewStudentId('');
    setPreviewClassId('');
  };

  const chooseMode = (next: OrderMode) => {
    setMode(next);
    chooseClass('');
    setAudience('all');
  };

  const choosePreviewClass = (next: string) => {
    setPreviewClassId(next);
    setPreviewStudentId('');
  };

  const setOption = (code: string, value: string | string[]) =>
    setConfiguration((current) => ({ ...current, [code]: value }));

  const handleAdd = (goToCart: boolean) => {
    const destination = goToCart ? ROUTES.STORE.CART : ROUTES.STORE.CATALOG;
    addItem.mutate(cartRequestOf(draft), {
      onSuccess: () => {
        toast.success(addedToCartMessage(draft));
        navigate(destination);
      },
      onError: (error: unknown) =>
        toast.error(getErrorMessage(error, 'Could not add this item to the cart')),
    });
  };

  return {
    draft,
    mode,
    classId,
    classIds,
    sections,
    cardSections,
    classesLoading: classesLoading || (isIdCard && templatesLoading),
    classPlans,
    previewPlan,
    previewStudentId,
    lineAttributes,
    isSubmitting: addItem.isPending,
    setAudience,
    setPicked,
    setSizes,
    setCustomRows,
    setQuantity,
    setBookSet,
    setPreviewStudentId,
    setOption,
    chooseClass,
    chooseClasses,
    chooseMode,
    choosePreviewClass,
    handleAdd,
  };
}

/** "All students" or "Specific students", with the picker and a missing-photo warning. */
function StudentAudiencePicker({
  draft,
  pickerClassIds,
  onAudienceChange,
  onPickedChange,
}: Readonly<{
  draft: OrderDraft;
  pickerClassIds: string[];
  onAudienceChange: (audience: Audience) => void;
  onPickedChange: (students: StudentListItem[]) => void;
}>) {
  const { multiClass, specific, picked, orderedPlans } = draft;
  const noPhotoCount = countMissingPhotos(draft, picked, draft.chosenStudents);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Who is it for">
        <ChoiceCard
          icon={Users}
          title="All students"
          description={allStudentsDescription(draft)}
          selected={!specific}
          onSelect={() => onAudienceChange('all')}
        />
        <ChoiceCard
          icon={UserCheck}
          title="Specific students"
          description={
            multiClass
              ? 'Search across the chosen classes by name or roll number'
              : 'Search by name or roll number'
          }
          selected={specific}
          onSelect={() => onAudienceChange('specific')}
        />
      </div>

      {specific && (
        <div className="space-y-2">
          <Label>Students</Label>
          <StudentMultiPicker classIds={pickerClassIds} value={picked} onChange={onPickedChange} />
          {multiClass && picked.length > 0 && (
            <p className="text-muted-foreground text-xs">
              {picked.length} student{picked.length === 1 ? '' : 's'} from {orderedPlans.length}{' '}
              class{orderedPlans.length === 1 ? '' : 'es'}. Each class goes in the cart as its own
              line, with its own design and approval.
            </p>
          )}
        </div>
      )}

      {noPhotoCount > 0 && (
        <p className="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {noPhotoCount} student{noPhotoCount === 1 ? ' has' : 's have'} no profile photo; their
          card will print with a placeholder. Add photos from the Students page first.
        </p>
      )}
    </div>
  );
}

function IdCardSteps({
  draft,
  sections,
  classesLoading,
  classIds,
  classPlans,
  onClassesChange,
  studentPicker,
}: Readonly<{
  draft: OrderDraft;
  sections: Class[];
  classesLoading: boolean;
  classIds: string[];
  classPlans: ClassCardPlan[];
  onClassesChange: (classIds: string[]) => void;
  studentPicker: ReactNode;
}>) {
  const { multiClass, section, template } = draft;
  const hasDesign = multiClass ? draft.readyPlans.length > 0 : Boolean(template);
  return (
    <>
      <OrderStep
        step={1}
        title="Choose the classes"
        description="One class, several, or all of them. Each class prints with the design approved for it."
        complete={hasDesign}
      >
        <IdCardClassesPicker
          sections={sections}
          isLoading={classesLoading}
          value={classIds}
          onChange={onClassesChange}
          plans={classPlans}
        />
        {section && template && (
          <p className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
            Prints with <span className="font-medium">{template.name}</span>
            {template.for_all_classes ? ' (all classes)' : ''}
          </p>
        )}
        {section && !template && draft.orderedFrom && (
          <p className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            {classLabel(section)} prints with{' '}
            <span className="font-medium">{draft.orderedFrom}</span>. Order its ID cards from there.
          </p>
        )}
        {section && !template && !draft.orderedFrom && (
          <p className="flex items-center gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            No approved ID card design for {classLabel(section)} yet.
            <Link to={ROUTES.STORE.SETUP} className="font-medium underline">
              Choose one in Store setup
            </Link>
          </p>
        )}
      </OrderStep>

      <OrderStep
        step={2}
        title="Who are the cards for?"
        description="One card per student, filled in from their profile."
        complete={hasDesign && draft.studentCount > 0}
      >
        {(multiClass || template) && studentPicker ? (
          studentPicker
        ) : (
          <p className="text-muted-foreground text-sm">Choose a class first.</p>
        )}
      </OrderStep>
    </>
  );
}

function BookSetSteps({
  bookSet,
  onBookSetChange,
  quantity,
  onQuantityChange,
}: Readonly<{
  bookSet: BookSet | undefined;
  onBookSetChange: (bookSet: BookSet | undefined) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}>) {
  return (
    <>
      <OrderStep
        step={1}
        title="Choose the book set"
        description="Only book lists EduCard has approved are shown."
        complete={Boolean(bookSet)}
      >
        <BookSetPicker value={bookSet?.public_id ?? ''} onChange={onBookSetChange} />
      </OrderStep>
      <OrderStep step={2} title="How many sets?">
        <QuantityStepper value={quantity} onChange={onQuantityChange} />
      </OrderStep>
    </>
  );
}

/** Per-student lines: the line-level options once, then each student's sizes. */
function PerStudentOptions({
  draft,
  onOptionChange,
  onSizesChange,
}: Readonly<{
  draft: OrderDraft;
  onOptionChange: (code: string, value: string | string[]) => void;
  onSizesChange: (sizes: StudentSelection) => void;
}>) {
  const { chosenStudents, studentAttributes } = draft;
  let sizes: ReactNode;
  if (chosenStudents.length === 0) {
    sizes = <p className="text-muted-foreground text-sm">Choose the students first.</p>;
  } else if (studentAttributes.length === 0) {
    sizes = (
      <p className="text-muted-foreground text-sm">No sizes needed; one piece per student.</p>
    );
  } else {
    sizes = (
      <StudentSizesTable
        students={chosenStudents}
        attributes={studentAttributes}
        values={draft.sizes}
        onChange={onSizesChange}
      />
    );
  }
  return (
    <>
      <AttributeFields
        attributes={draft.lineOnlyAttributes}
        configuration={draft.configuration}
        onChange={onOptionChange}
      />
      {sizes}
    </>
  );
}

function StandardSteps({
  draft,
  mode,
  onModeChange,
  classId,
  onClassChange,
  studentPicker,
  lineAttributes,
  onOptionChange,
  onSizesChange,
  onQuantityChange,
}: Readonly<{
  draft: OrderDraft;
  mode: OrderMode;
  onModeChange: (mode: OrderMode) => void;
  classId: string;
  onClassChange: (classId: string) => void;
  studentPicker: ReactNode;
  lineAttributes: ProductAttribute[];
  onOptionChange: (code: string, value: string | string[]) => void;
  onSizesChange: (sizes: StudentSelection) => void;
  onQuantityChange: (quantity: number) => void;
}>) {
  const { perStudent } = draft;
  return (
    <>
      <OrderStep step={1} title="How do you want to order?">
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Order mode">
          <ChoiceCard
            icon={Package}
            title="Same size for everyone"
            description="Pick the options once and set a quantity."
            selected={mode === 'quantity'}
            onSelect={() => onModeChange('quantity')}
          />
          <ChoiceCard
            icon={Users}
            title="Each student's own size"
            description="Choose students and enter their sizes."
            selected={mode === 'students'}
            onSelect={() => onModeChange('students')}
          />
        </div>
      </OrderStep>

      {perStudent ? (
        <>
          <OrderStep
            step={2}
            title="Class and students"
            description="Choose the class, then everyone or specific students."
            complete={draft.studentCount > 0}
          >
            <SectionSelect
              value={classId}
              onChange={onClassChange}
              placeholder="Choose the class"
            />
            {studentPicker}
          </OrderStep>

          <OrderStep
            step={3}
            title="Each student's sizes"
            description='Use "Set for everyone" to fill a column, then adjust individual students.'
          >
            <PerStudentOptions
              draft={draft}
              onOptionChange={onOptionChange}
              onSizesChange={onSizesChange}
            />
          </OrderStep>
        </>
      ) : (
        <>
          <OrderStep
            step={2}
            title="Class (optional)"
            description="Pick a class to use that class's look, or leave it for the whole school."
          >
            <SectionSelect
              value={classId}
              onChange={onClassChange}
              allowNone
              placeholder="Whole school"
            />
          </OrderStep>

          <OrderStep step={3} title="Options and quantity">
            <AttributeFields
              attributes={lineAttributes}
              configuration={draft.configuration}
              onChange={onOptionChange}
            />
            <div className="space-y-2">
              <Label>Quantity</Label>
              <div>
                <QuantityStepper value={draft.quantity} onChange={onQuantityChange} />
              </div>
            </div>
          </OrderStep>
        </>
      )}
    </>
  );
}

/** ID cards: which class to preview (several classes) and the card itself. */
function CardPreviewAside({
  draft,
  previewPlan,
  onPreviewClassChange,
  previewStudentId,
  onPreviewStudentChange,
}: Readonly<{
  draft: OrderDraft;
  previewPlan: ClassCardPlan | undefined;
  onPreviewClassChange: (classId: string) => void;
  previewStudentId: string;
  onPreviewStudentChange: (studentId: string) => void;
}>) {
  const { multiClass, readyPlans, chosenStudents } = draft;
  const previewTemplate: IdCardTemplate | undefined = multiClass
    ? previewPlan?.template
    : draft.template;
  const studentId = previewStudentId || chosenStudents[0]?.public_id || '';
  return (
    <>
      {multiClass && readyPlans.length > 1 && (
        <div className="space-y-1.5">
          <Label>Preview class</Label>
          <SearchableSelect
            options={readyPlans.map((plan) => ({
              value: plan.section.public_id,
              label: classLabel(plan.section),
            }))}
            value={previewPlan?.section.public_id ?? ''}
            onValueChange={onPreviewClassChange}
            placeholder="Choose a class to preview"
            searchPlaceholder="Search classes..."
          />
        </div>
      )}
      {previewTemplate && (
        <IdCardPreviewPanel
          template={previewTemplate}
          students={chosenStudents}
          studentId={studentId}
          onStudentChange={onPreviewStudentChange}
        />
      )}
    </>
  );
}

function OrderForm({ product }: Readonly<{ product: CatalogProduct }>) {
  const form = useOrderForm(product);
  const { draft, lineAttributes } = form;
  const { isIdCard, isBookSet, isStandard } = draft;

  const pieces = draft.choosesStudents ? draft.studentCount : draft.quantity;
  const unitPrice = isBookSet ? Number(draft.bookSet?.price ?? 0) : Number(product.price);
  const { optionsStep, extrasStep } = stepNumbers(draft, lineAttributes.length);

  const pickerClassIds = pickerClassIdsOf(draft, draft.readyPlans);
  const studentPicker = pickerClassIds.length > 0 && (
    <StudentAudiencePicker
      draft={draft}
      pickerClassIds={pickerClassIds}
      onAudienceChange={form.setAudience}
      onPickedChange={form.setPicked}
    />
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-5">
        {isIdCard && (
          <IdCardSteps
            draft={draft}
            sections={form.cardSections}
            classesLoading={form.classesLoading}
            classIds={form.classIds}
            classPlans={form.classPlans}
            onClassesChange={form.chooseClasses}
            studentPicker={studentPicker}
          />
        )}

        {isBookSet && (
          <BookSetSteps
            bookSet={draft.bookSet}
            onBookSetChange={form.setBookSet}
            quantity={draft.quantity}
            onQuantityChange={form.setQuantity}
          />
        )}

        {isStandard && (
          <StandardSteps
            draft={draft}
            mode={form.mode}
            onModeChange={form.chooseMode}
            classId={form.classId}
            onClassChange={form.chooseClass}
            studentPicker={studentPicker}
            lineAttributes={lineAttributes}
            onOptionChange={form.setOption}
            onSizesChange={form.setSizes}
            onQuantityChange={form.setQuantity}
          />
        )}

        {optionsStep !== undefined && (
          <OrderStep step={optionsStep} title="Options">
            <AttributeFields
              attributes={lineAttributes}
              configuration={draft.configuration}
              onChange={form.setOption}
            />
          </OrderStep>
        )}

        <OrderStep
          step={extrasStep}
          title="Extra details (optional)"
          description="Anything the catalog does not cover, such as embroidery or a packing note."
        >
          <CustomFeaturesEditor rows={draft.customRows} onChange={form.setCustomRows} />
        </OrderStep>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        {isIdCard && (
          <CardPreviewAside
            draft={draft}
            previewPlan={form.previewPlan}
            onPreviewClassChange={form.choosePreviewClass}
            previewStudentId={form.previewStudentId}
            onPreviewStudentChange={form.setPreviewStudentId}
          />
        )}
        <OrderSummary
          product={product}
          rows={buildSummaryRows(draft)}
          unitPrice={unitPrice}
          quantity={pieces}
          blocker={orderBlocker(draft)}
          isSubmitting={form.isSubmitting}
          onAdd={form.handleAdd}
        />
      </aside>
    </div>
  );
}

function ProductHeading({ product }: Readonly<{ product: CatalogProduct }>) {
  const price =
    product.kind === PRODUCT_KIND.BOOK_SET
      ? 'Priced from the approved class book list'
      : `${formatCurrency(product.price)} per ${product.unit_label}`;
  return (
    <div className="flex items-center gap-4">
      <div className="bg-muted flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border">
        {product.image_url ? (
          <img
            src={getMediaUrl(product.image_url)}
            alt=""
            className="h-full w-full object-contain"
          />
        ) : (
          <ImageOff className="text-muted-foreground h-6 w-6" aria-hidden />
        )}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Order {product.name}</h1>
          <Badge variant="secondary">{product.category_name}</Badge>
        </div>
        <p className="text-muted-foreground">{price}</p>
      </div>
    </div>
  );
}

/** The order form, or why the product cannot be ordered. */
function OrderPageContent({ product }: Readonly<{ product: CatalogProduct | undefined }>) {
  if (!product) {
    return (
      <div className="rounded-xl border border-dashed py-16 text-center">
        <ShoppingBag className="text-muted-foreground mx-auto h-10 w-10" aria-hidden />
        <p className="mt-3 font-medium">This product is not available</p>
        <Button asChild className="mt-4">
          <Link to={ROUTES.STORE.CATALOG}>Back to store</Link>
        </Button>
      </div>
    );
  }
  if (!product.is_published) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        <p className="font-medium">{product.name} is not published yet</p>
        <p className="mt-1 text-sm">
          Review it, fill in everything EduCard marks as mandatory, then publish it. After that it
          can be ordered.
        </p>
        <Button asChild className="mt-4" variant="outline">
          <Link to={storeProductSetupPath(product.public_id)}>Set up & publish</Link>
        </Button>
      </div>
    );
  }
  return <OrderForm key={product.public_id} product={product} />;
}

export default function StoreOrderPage() {
  const { productId = '' } = useParams<{ productId: string }>();
  const { data, isLoading } = useCatalog({ page_size: 100 });
  const product = data?.data.find((item) => item.public_id === productId);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Button variant="ghost" size="sm" className="-ml-2" asChild>
          <Link to={ROUTES.STORE.CATALOG}>
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back to store
          </Link>
        </Button>

        {isLoading && <Skeleton className="h-20 w-full max-w-xl" />}
        {!isLoading && product && <ProductHeading product={product} />}
      </div>

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <OrderPageContent product={product} />
      )}
    </div>
  );
}
