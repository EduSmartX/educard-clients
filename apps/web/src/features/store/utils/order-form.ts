/**
 * Pure helpers behind the store order page: which steps apply, what still blocks the
 * order, the cart request and the summary rows.
 */
import {
  CUSTOM_FEATURES_KEY,
  PRODUCT_KIND,
  STORE_CONFIG_KEY,
  type AddCartItemPayload,
  type BookSet,
  type CartItemConfiguration,
  type CatalogProduct,
  type Class,
  type IdCardTemplate,
  type ProductAttribute,
  type StudentListItem,
  type StudentSizeEntry,
} from '@educard/shared';
import {
  customFeaturesPayload,
  duplicateFeatureRowIds,
  hasHalfFilledRow,
  type CustomFeatureRow,
} from '../components/order/custom-features-editor';
import type { ClassCardPlan } from '../components/order/id-card-classes-picker';
import type { SummaryRow } from '../components/order/order-summary';
import {
  ALL_CLASSES,
  classLabel,
  classOrderedFrom,
  isConfigurationComplete,
  resolveTemplate,
  type StudentSelection,
} from './store-format';

export type OrderMode = 'quantity' | 'students';
export type Audience = 'all' | 'specific';

function plural(count: number, suffix = 's'): string {
  return count === 1 ? '' : suffix;
}

/** What the buyer has chosen that decides which steps apply. */
export interface OrderChoices {
  mode: OrderMode;
  classId: string;
  /** ID cards: one or more classes (one cart line per class). */
  classIds: string[];
  audience: Audience;
}

export interface OrderShape {
  isIdCard: boolean;
  isBookSet: boolean;
  isStandard: boolean;
  /** Uniform-style product ordered with each student's own sizes. */
  perStudent: boolean;
  choosesStudents: boolean;
  /** Several ID card classes: one cart line per class, all or chosen students of each. */
  multiClass: boolean;
  specific: boolean;
  activeClassId: string;
  hasClass: boolean;
}

export function orderShapeOf(product: CatalogProduct, choices: OrderChoices): OrderShape {
  const isIdCard = product.kind === PRODUCT_KIND.ID_CARD;
  const isBookSet = product.kind === PRODUCT_KIND.BOOK_SET;
  const isStandard = !isIdCard && !isBookSet;
  const perStudent = isStandard && choices.mode === 'students';
  let activeClassId = choices.classId;
  if (isIdCard) {
    activeClassId = choices.classIds.length === 1 ? choices.classIds[0] : '';
  }
  return {
    isIdCard,
    isBookSet,
    isStandard,
    perStudent,
    choosesStudents: isIdCard || perStudent,
    multiClass: isIdCard && choices.classIds.length > 1,
    specific: choices.audience === 'specific',
    activeClassId,
    hasClass: Boolean(activeClassId) && activeClassId !== ALL_CLASSES,
  };
}

/** One plan per chosen class that still exists, in the order chosen. */
export function buildClassPlans(
  classIds: string[],
  sections: Class[],
  templates: IdCardTemplate[],
  productId: string
): ClassCardPlan[] {
  return classIds.flatMap((id) => {
    const item = sections.find((candidate) => candidate.public_id === id);
    if (!item) {
      return [];
    }
    const planTemplate = resolveTemplate(templates, item, productId);
    const students = item.student_count;
    return [
      {
        section: item,
        template: planTemplate,
        orderedFrom: classOrderedFrom(templates, item, productId),
        students,
        ready: Boolean(planTemplate) && students !== 0,
      },
    ];
  });
}

/** The class whose students are loaded: the previewed one, or the single chosen class. */
export function studentsClassIdOf(
  shape: OrderShape,
  previewPlan: ClassCardPlan | undefined
): string | undefined {
  if (shape.multiClass) {
    return previewPlan?.section.public_id;
  }
  return shape.choosesStudents && shape.hasClass ? shape.activeClassId : undefined;
}

/** Classes the student picker searches in. */
export function pickerClassIdsOf(shape: OrderShape, readyPlans: ClassCardPlan[]): string[] {
  if (shape.multiClass) {
    return readyPlans.map((plan) => plan.section.public_id);
  }
  return shape.hasClass ? [shape.activeClassId] : [];
}

/** The students the order (or, for several classes, the preview) is about. */
export function chosenStudentsOf(
  specific: boolean,
  multiClass: boolean,
  picked: StudentListItem[],
  previewClassId: string | undefined,
  classStudents: StudentListItem[]
): StudentListItem[] {
  if (!specific) {
    return classStudents;
  }
  if (multiClass) {
    // Preview the chosen students of the previewed class.
    const inPreview = picked.filter((student) => student.class_id === previewClassId);
    return inPreview.length > 0 ? inPreview : classStudents;
  }
  return picked;
}

export function sumPlanStudents(plans: ClassCardPlan[]): number {
  return plans.reduce((sum, plan) => sum + (plan.students ?? 0), 0);
}

/** The server counts "all students" itself, so use the class total for that case. */
export function countStudents(
  shape: OrderShape,
  picked: StudentListItem[],
  readyPlans: ClassCardPlan[],
  classTotal: number,
  chosenStudents: StudentListItem[]
): number {
  if (shape.specific) {
    return picked.length;
  }
  if (shape.multiClass) {
    return sumPlanStudents(readyPlans);
  }
  return shape.isIdCard ? classTotal : chosenStudents.length;
}

/** ID cards: chosen students without a profile photo (their card prints a placeholder). */
export function countMissingPhotos(
  shape: OrderShape,
  picked: StudentListItem[],
  chosenStudents: StudentListItem[]
): number {
  if (!shape.isIdCard || (!shape.specific && shape.multiClass)) {
    return 0;
  }
  const students = shape.specific ? picked : chosenStudents;
  return students.filter(
    (student) => !student.profile_photo_url && !student.profile_photo_thumbnail
  ).length;
}

/** Step numbers: the product's own steps, then the optional "Options", then the extras. */
export function stepNumbers(
  shape: OrderShape,
  lineAttributeCount: number
): { optionsStep: number | undefined; extrasStep: number } {
  const kindSteps = shape.isStandard ? 3 : 2;
  if (shape.isStandard || lineAttributeCount === 0) {
    return { optionsStep: undefined, extrasStep: kindSteps + 1 };
  }
  return { optionsStep: kindSteps + 1, extrasStep: kindSteps + 2 };
}

/** Everything the order form knows, for the blocker, the cart request and the summary. */
export interface OrderDraft extends OrderShape {
  product: CatalogProduct;
  section: Class | undefined;
  template: IdCardTemplate | undefined;
  /** The other product the chosen class's cards are ordered from, if not this one. */
  orderedFrom: string;
  readyPlans: ClassCardPlan[];
  orderedPlans: ClassCardPlan[];
  picked: StudentListItem[];
  chosenStudents: StudentListItem[];
  studentCount: number;
  /** The chosen class's students are still loading. */
  studentsLoading: boolean;
  /** Students in the chosen class (for "All students"). */
  classTotal: number;
  bookSet: BookSet | undefined;
  sizes: StudentSelection;
  configuration: CartItemConfiguration;
  customRows: CustomFeatureRow[];
  studentAttributes: ProductAttribute[];
  /** Options that stay on a per-student line (asked for once). */
  lineOnlyAttributes: ProductAttribute[];
  quantity: number;
}

/** "Everyone in Class 5 - A (32)" for the "All students" choice. */
export function allStudentsDescription(draft: OrderDraft): string {
  if (draft.multiClass) {
    const classes = draft.readyPlans.length;
    const cards = sumPlanStudents(draft.readyPlans);
    return `Everyone in the ${classes} class${plural(classes, 'es')} (${cards} card${plural(cards)})`;
  }
  if (draft.studentsLoading) {
    return 'Counting students…';
  }
  const name = draft.section ? classLabel(draft.section) : 'the class';
  return `Everyone in ${name} (${draft.classTotal})`;
}

function multiClassBlocker(draft: OrderDraft): string {
  if (draft.readyPlans.length === 0) {
    return 'None of the chosen classes has both an approved design and students.';
  }
  return draft.specific && draft.picked.length === 0 ? 'Pick the students.' : '';
}

function singleClassBlocker(draft: OrderDraft): string {
  if ((draft.isIdCard || draft.perStudent) && !draft.hasClass) {
    return draft.isIdCard ? 'Choose the classes.' : 'Choose the class.';
  }
  if (draft.isIdCard && !draft.template) {
    return 'This class has no approved ID card design yet.';
  }
  if (!draft.choosesStudents) {
    return '';
  }
  if (!draft.specific && draft.studentsLoading) {
    return 'Loading students…';
  }
  if (draft.studentCount === 0) {
    return draft.specific ? 'Pick the students.' : 'This class has no students yet.';
  }
  return '';
}

function optionsBlocker(draft: OrderDraft): string {
  const incomplete = 'Fill in the required options.';
  if (!draft.perStudent) {
    return isConfigurationComplete(draft.product.attributes, draft.configuration) ? '' : incomplete;
  }
  const missing = draft.chosenStudents.filter((student) =>
    draft.studentAttributes.some(
      (attribute) => attribute.is_required && !draft.sizes[student.public_id]?.[attribute.code]
    )
  ).length;
  if (missing > 0) {
    return `Fill in the required sizes for ${missing} student${plural(missing)}.`;
  }
  return isConfigurationComplete(draft.lineOnlyAttributes, draft.configuration) ? '' : incomplete;
}

function customRowsBlocker(rows: CustomFeatureRow[]): string {
  if (hasHalfFilledRow(rows)) {
    return 'Complete or remove the half-filled extra detail.';
  }
  if (duplicateFeatureRowIds(rows).size > 0) {
    return 'Give each extra detail a different name.';
  }
  return '';
}

/** What still stops the order, in the order the steps are filled in ('' when nothing). */
export function orderBlocker(draft: OrderDraft): string {
  if (draft.isBookSet && !draft.bookSet) {
    return 'Choose a book set.';
  }
  const selection = draft.multiClass ? multiClassBlocker(draft) : singleClassBlocker(draft);
  return selection || optionsBlocker(draft) || customRowsBlocker(draft.customRows);
}

/** The options sent with the line; per student, only the line-level ones stay here. */
function basePayload(draft: OrderDraft): CartItemConfiguration {
  if (!draft.perStudent) {
    return { ...draft.configuration };
  }
  return Object.fromEntries(
    draft.lineOnlyAttributes
      .filter((attribute) => draft.configuration[attribute.code] !== undefined)
      .map((attribute) => [attribute.code, draft.configuration[attribute.code]])
  );
}

function pickedIds(draft: OrderDraft): string[] {
  return draft.picked.map((student) => student.public_id);
}

/**
 * For several classes the classes go alongside, and the server adds one line per class
 * (all students or the picked ones). Per-student products carry each student's own sizes.
 */
export function buildOrderPayload(draft: OrderDraft): CartItemConfiguration {
  const payload = basePayload(draft);
  const custom = customFeaturesPayload(draft.customRows);
  if (Object.keys(custom).length > 0) {
    payload[CUSTOM_FEATURES_KEY] = custom;
  }
  if (draft.multiClass) {
    if (draft.specific) {
      payload[STORE_CONFIG_KEY.STUDENT_IDS] = pickedIds(draft);
    }
    return payload;
  }
  if (draft.hasClass) {
    payload[STORE_CONFIG_KEY.CLASS] = draft.activeClassId;
  }
  if (draft.isIdCard && draft.specific) {
    payload[STORE_CONFIG_KEY.STUDENT_IDS] = pickedIds(draft);
  } else if (draft.isIdCard) {
    payload[STORE_CONFIG_KEY.ALL_STUDENTS] = true;
  }
  if (draft.perStudent) {
    payload[STORE_CONFIG_KEY.STUDENTS] = draft.chosenStudents.map(
      (student): StudentSizeEntry => ({
        student: student.public_id,
        ...draft.sizes[student.public_id],
      })
    );
  }
  if (draft.isBookSet && draft.bookSet) {
    payload[STORE_CONFIG_KEY.BOOK_SET] = draft.bookSet.public_id;
  }
  return payload;
}

/** Lines that choose students send no quantity: the server counts one piece per student. */
export function cartRequestOf(draft: OrderDraft): AddCartItemPayload {
  const request: AddCartItemPayload = {
    product_public_id: draft.product.public_id,
    quantity: draft.choosesStudents ? undefined : draft.quantity,
    configuration: buildOrderPayload(draft),
  };
  if (draft.multiClass) {
    request.classes = draft.orderedPlans.map((plan) => plan.section.public_id);
  }
  return request;
}

export function addedToCartMessage(draft: OrderDraft): string {
  if (!draft.multiClass) {
    return `${draft.product.name} added to cart`;
  }
  const classes = draft.orderedPlans.length;
  return `${draft.product.name} for ${classes} class${plural(classes, 'es')} added to cart`;
}

function audienceValue(specific: boolean, count: number): string {
  return specific ? `${count} selected student${plural(count)}` : `All students (${count})`;
}

function multiClassRows(draft: OrderDraft): SummaryRow[] {
  const classes = draft.orderedPlans.length;
  const designNames = Array.from(
    new Set(draft.orderedPlans.map((plan) => plan.template?.name ?? ''))
  );
  return [
    { label: 'Classes', value: `${classes} class${plural(classes, 'es')}` },
    { label: 'For', value: audienceValue(draft.specific, draft.studentCount) },
    {
      label: 'Design',
      value: designNames.length === 1 ? designNames[0] : "Each class's own design",
    },
  ];
}

export function buildSummaryRows(draft: OrderDraft): SummaryRow[] {
  const rows: SummaryRow[] = [];
  if (draft.isBookSet && draft.bookSet) {
    rows.push({ label: 'Book set', value: `${draft.bookSet.class_name} · ${draft.bookSet.name}` });
  }
  if (draft.multiClass) {
    rows.push(...multiClassRows(draft));
  } else if (draft.section) {
    rows.push({ label: 'Class', value: classLabel(draft.section) });
  } else if (draft.isStandard && !draft.perStudent) {
    rows.push({ label: 'Look', value: 'Whole school' });
  }
  if (draft.choosesStudents && draft.hasClass) {
    rows.push({ label: 'For', value: audienceValue(draft.specific, draft.studentCount) });
  }
  if (draft.isIdCard && draft.template) {
    rows.push({ label: 'Design', value: draft.template.name });
  }
  return rows;
}
