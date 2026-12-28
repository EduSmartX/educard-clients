import {
  CUSTOM_FEATURES_KEY,
  PRODUCT_ATTRIBUTE_INPUT_TYPE,
  PRODUCT_ATTRIBUTE_SCOPE,
  STORE_CONFIG_KEY,
  STORE_UI_MANAGED_KEYS,
  formatCurrency as formatAmount,
  liveTemplateFor,
  type CartItemConfiguration,
  type CatalogProduct,
  type Class,
  type IdCardTemplate,
  type ProductAttribute,
  type StudentSizeEntry,
} from '@educard/shared';

import { getMediaUrl } from '@/constants/config';

/**
 * A product's main picture as a full URL, like the web store: the school's own upload
 * first, else EduCard's default artwork. (`image_url` alone is empty until the school
 * uploads its own picture.)
 */
export function productImageUrl(
  product: Pick<CatalogProduct, 'images' | 'image_url'>,
): string | undefined {
  return getMediaUrl(product.images?.[0] || product.image_url);
}

/** Store prices keep their paise: ₹249.50. */
export function formatCurrency(amount: string | number): string {
  return formatAmount(amount, { decimals: 2 });
}

export function classLabel(section: Class): string {
  return (
    section.display_name ||
    [section.class_master?.name, section.name].filter(Boolean).join(' - ')
  );
}

/** One section per grade: templates, book sets and class looks are per grade. */
export function oneSectionPerGrade(sections: Class[]): Class[] {
  const byGrade = new Map<string, Class>();
  for (const section of sections) {
    const grade = section.class_master?.name ?? classLabel(section);
    if (!byGrade.has(grade)) {
      byGrade.set(grade, section);
    }
  }
  return Array.from(byGrade.values());
}

/**
 * The one live design a section prints with (its grade's own, else the school-wide one),
 * when it can be ordered from this product; undefined when there is none or the class
 * orders from another product (see classOrderedFrom).
 */
export function resolveTemplate(
  templates: IdCardTemplate[],
  section: Class | undefined,
  productId?: string,
): IdCardTemplate | undefined {
  const live = liveTemplateFor(templates, section?.class_master?.name);
  if (
    !live ||
    (productId &&
      live.product_public_id &&
      live.product_public_id !== productId)
  ) {
    return undefined;
  }
  return live;
}

/** The other product a section's ID cards are ordered from, or "" when it is this one. */
export function classOrderedFrom(
  templates: IdCardTemplate[],
  section: Class | undefined,
  productId: string,
): string {
  const live = liveTemplateFor(templates, section?.class_master?.name);
  return live?.product_public_id && live.product_public_id !== productId
    ? live.product_name
    : '';
}

/**
 * Attributes picked per cart line. School-level ones live on Store Setup, and class /
 * student keys are chosen with the order screen's own controls.
 */
export function lineAttributes(product: CatalogProduct): ProductAttribute[] {
  return product.attributes.filter(
    attribute =>
      attribute.scope !== PRODUCT_ATTRIBUTE_SCOPE.ORGANIZATION &&
      !STORE_UI_MANAGED_KEYS.includes(attribute.code),
  );
}

export function schoolAttributes(product: CatalogProduct): ProductAttribute[] {
  return product.attributes.filter(
    attribute => attribute.scope === PRODUCT_ATTRIBUTE_SCOPE.ORGANIZATION,
  );
}

/** Students ticked while ordering, mapped to their own values (empty for ID cards). */
export type StudentSelection = Record<string, Record<string, string>>;

/** Attributes that can be filled per student; free lists stay line-level. */
export function perStudentAttributes(
  attributes: ProductAttribute[],
): ProductAttribute[] {
  return attributes.filter(
    attribute => attribute.input_type !== PRODUCT_ATTRIBUTE_INPUT_TYPE.LIST,
  );
}

/** On a per-student line, the options that stay on the line itself (the list ones). */
export function lineLevelAttributes(
  attributes: ProductAttribute[],
): ProductAttribute[] {
  return attributes.filter(
    attribute => attribute.input_type === PRODUCT_ATTRIBUTE_INPUT_TYPE.LIST,
  );
}

/**
 * Number of named students on a line (ID cards, per-student sizes), else undefined.
 * Such lines hold one piece per student, so their quantity cannot be edited.
 */
export function lineStudentCount(
  configuration: CartItemConfiguration,
): number | undefined {
  const named =
    configuration?.[STORE_CONFIG_KEY.STUDENT_IDS] ??
    configuration?.[STORE_CONFIG_KEY.STUDENTS];
  return Array.isArray(named) ? named.length : undefined;
}

/** Each student's own values on a per-student line. */
export function lineStudentSizes(
  configuration: CartItemConfiguration,
): StudentSizeEntry[] {
  const entries = configuration?.[STORE_CONFIG_KEY.STUDENTS];
  return Array.isArray(entries) ? (entries as StudentSizeEntry[]) : [];
}

/** Configuration keys the student count already describes. */
const STUDENT_CONFIG_KEYS = new Set<string>([
  STORE_CONFIG_KEY.STUDENT_IDS,
  STORE_CONFIG_KEY.STUDENTS,
  STORE_CONFIG_KEY.ALL_STUDENTS,
]);

/**
 * The summary parts for one configuration entry. Class, template and book set are server
 * snapshots, so their names are shown.
 */
function describeConfigurationEntry(
  code: string,
  value: CartItemConfiguration[string],
): string[] {
  if (code === CUSTOM_FEATURES_KEY) {
    return Object.entries(value as Record<string, string>).map(
      ([name, custom]) => `${name}: ${custom}`,
    );
  }
  if (Array.isArray(value)) {
    return [`${code}: ${value.length} selected`];
  }
  if (value !== null && typeof value === 'object') {
    const name = (value as { name?: unknown }).name;
    return typeof name === 'string' && name
      ? [`${code.replaceAll('_', ' ')}: ${name}`]
      : [];
  }
  return [`${code}: ${String(value)}`];
}

/** "12 students · class: Grade 5 · size: M" for a cart or order line. */
export function describeConfiguration(
  configuration: CartItemConfiguration,
): string {
  const parts: string[] = [];
  const students = lineStudentCount(configuration);
  if (students !== undefined) {
    const noun = students === 1 ? 'student' : 'students';
    parts.push(
      configuration[STORE_CONFIG_KEY.ALL_STUDENTS] === true
        ? `All ${students} ${noun} of the class`
        : `${students} ${noun}`,
    );
  }

  for (const [code, value] of Object.entries(configuration ?? {})) {
    if (!STUDENT_CONFIG_KEYS.has(code)) {
      parts.push(...describeConfigurationEntry(code, value));
    }
  }

  return parts.join(' · ');
}

/** "Rahul (Roll 4): size M, waist 28" lines for a per-student breakdown. */
export function describeStudentSizes(entries: StudentSizeEntry[]): string[] {
  return entries.map(entry => {
    const values = Object.entries(entry)
      .filter(
        (pair): pair is [string, string] =>
          !['student', 'name', 'roll_number'].includes(pair[0]) &&
          Boolean(pair[1]),
      )
      .map(([key, value]) => `${key.replaceAll('_', ' ')} ${value}`)
      .join(', ');
    const roll = entry.roll_number ? ` (Roll ${entry.roll_number})` : '';
    return `${entry.name ?? entry.student}${roll}${
      values ? `: ${values}` : ''
    }`;
  });
}
