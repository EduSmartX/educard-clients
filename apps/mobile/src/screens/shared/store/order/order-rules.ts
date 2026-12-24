/**
 * Pure rules for the book set and standard product order form: list parsing, what still
 * blocks the order, and the cart line's configuration.
 */
import {
  CUSTOM_FEATURES_KEY,
  STORE_CONFIG_KEY,
  type BookSet,
  type CartItemConfiguration,
  type Class,
  type ProductAttribute,
  type Student,
  type StudentSizeEntry,
} from '@educard/shared';

import {
  classLabel,
  type StudentSelection,
  type useClassStudents,
} from '@/features/store';

export type OrderMode = 'quantity' | 'students';
export type Audience = 'all' | 'specific';
export type ClassStudents = ReturnType<typeof useClassStudents>;

export interface CustomFeatureRow {
  id: number;
  name: string;
  value: string;
}

/** Sheets that may be open over the screen. */
export type OpenSheet = 'class' | 'students' | null;

export const WHOLE_SCHOOL = '';

export function parseListValue(raw: string): string[] {
  return raw
    .split(/[\s,;]+/)
    .map(entry => entry.trim())
    .filter(Boolean);
}

export function plural(
  count: number,
  singular: string,
  pluralForm: string,
): string {
  return count === 1 ? singular : pluralForm;
}

/** Whether every required attribute has a value (a list needs at least one entry). */
export function isComplete(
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
export function countMissingSizes(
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

/** The same value for one attribute on every chosen student. */
export function applyToStudents(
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

export function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter(value => value !== id) : [...list, id];
}

export function classPickerLabel(
  section: Class | undefined,
  optional: boolean,
) {
  if (section) {
    return classLabel(section);
  }
  return optional ? 'Whole school' : '';
}

export function allStudentsDescription(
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
export function kindStepCount(isBookSet: boolean): number {
  return isBookSet ? 2 : 3;
}

export interface BlockerInput {
  isBookSet: boolean;
  perStudent: boolean;
  hasBookSet: boolean;
  classId: string;
  studentsLoading: boolean;
  studentCount: number;
  audience: Audience;
  missingSizes: number;
  lineOnlyComplete: boolean;
  lineComplete: boolean;
  customRows: CustomFeatureRow[];
}

/** Book set, class and students: what must be chosen first. */
function selectionBlocker(input: BlockerInput): string {
  if (input.isBookSet && !input.hasBookSet) {
    return 'Choose a book set.';
  }
  if (input.perStudent && !input.classId) {
    return 'Choose the class.';
  }
  if (!input.perStudent) {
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
export function orderBlocker(input: BlockerInput): string {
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

export interface PayloadInput {
  perStudent: boolean;
  isBookSet: boolean;
  lineOnlyAttributes: ProductAttribute[];
  configuration: CartItemConfiguration;
  customRows: CustomFeatureRow[];
  classId: string;
  chosenStudents: Student[];
  sizes: StudentSelection;
  bookSet: BookSet | undefined;
}

/**
 * The cart line's configuration. Per student, each student's sizes go in `students`; the
 * line-level options stay on the line.
 */
export function buildPayload(input: PayloadInput): CartItemConfiguration {
  const { configuration } = input;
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
