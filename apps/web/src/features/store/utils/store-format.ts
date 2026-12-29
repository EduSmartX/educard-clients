import {
  CUSTOM_FEATURES_KEY,
  PRODUCT_ATTRIBUTE_INPUT_TYPE,
  PRODUCT_ATTRIBUTE_SCOPE,
  STORE_CONFIG_KEY,
  STORE_UI_MANAGED_KEYS,
  formatCurrency as formatAmount,
  liveTemplateFor,
  type CartItemConfiguration,
  type Class,
  type ConfigurationSnapshot,
  type IdCardTemplate,
  type ProductAttribute,
  type StudentSizeEntry,
} from '@educard/shared';

/** Sentinel for "no class": a school-wide default template. */
export const ALL_CLASSES = '__all__';

export function classLabel(section: Class): string {
  return (
    section.display_name || [section.class_master?.name, section.name].filter(Boolean).join(' - ')
  );
}

/**
 * The one live design a section prints with (its grade's own, else the school-wide one),
 * when it can be ordered from this product; undefined when there is none or the class
 * orders from another product (see classOrderedFrom).
 */
export function resolveTemplate(
  templates: IdCardTemplate[],
  section: Class | undefined,
  productId?: string
): IdCardTemplate | undefined {
  const live = liveTemplateFor(templates, section?.class_master?.name);
  if (!live || (productId && live.product_public_id && live.product_public_id !== productId)) {
    return undefined;
  }
  return live;
}

/** The other product a section's ID cards are ordered from, or "" when it is this one. */
export function classOrderedFrom(
  templates: IdCardTemplate[],
  section: Class | undefined,
  productId: string
): string {
  const live = liveTemplateFor(templates, section?.class_master?.name);
  return live?.product_public_id && live.product_public_id !== productId ? live.product_name : '';
}

const SNAPSHOT_LABELS: Record<string, string> = {
  [STORE_CONFIG_KEY.CLASS]: 'Class',
  [STORE_CONFIG_KEY.TEMPLATE]: 'Template',
  [STORE_CONFIG_KEY.BOOK_SET]: 'Book set',
};

function humanize(code: string): string {
  return code.replaceAll('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}

/**
 * Attributes the buyer fills in per cart line. School-level ones live on Store Setup,
 * and class / student keys are picked with the order page's own controls.
 */
export function orderScopedAttributes(attributes: ProductAttribute[]): ProductAttribute[] {
  return attributes.filter(
    (attribute) =>
      attribute.scope !== PRODUCT_ATTRIBUTE_SCOPE.ORGANIZATION &&
      !STORE_UI_MANAGED_KEYS.includes(attribute.code)
  );
}

/** In-app route of a product's setup & publish page. */
export function storeProductSetupPath(productPublicId: string): string {
  return `/store/setup/products/${encodeURIComponent(productPublicId)}`;
}

/** In-app route of one of the school's ID card design requests. */
export function idCardRequestPath(requestPublicId: string): string {
  return `/store/setup/id-cards/requests/${encodeURIComponent(requestPublicId)}`;
}

/** The upload page, opened to change a request already sent. */
export function idCardRequestEditPath(requestPublicId: string): string {
  return `/store/setup/id-cards/upload?edit=${encodeURIComponent(requestPublicId)}`;
}

/** In-app route of a product's order page. */
export function storeOrderPath(productPublicId: string): string {
  return `/store/order/${encodeURIComponent(productPublicId)}`;
}

export function organizationScopedAttributes(attributes: ProductAttribute[]): ProductAttribute[] {
  return attributes.filter((attribute) => attribute.scope === PRODUCT_ATTRIBUTE_SCOPE.ORGANIZATION);
}

/** In-app route for a shipment's tracking page; the QR encodes the same path. */
export function trackingPath(token: string): string {
  return `/track/${encodeURIComponent(token)}`;
}

/** Inline data URI for a server-generated QR SVG, safe to use as an <img> source. */
export function qrSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Store prices keep their paise: ₹249.50. */
export function formatCurrency(amount: string | number): string {
  return formatAmount(amount, { decimals: 2 });
}

/**
 * Number of named students on a line (ID cards, per-student sizes), else undefined.
 * Such lines hold one piece per student, so their quantity cannot be edited.
 */
export function lineStudentCount(configuration: CartItemConfiguration): number | undefined {
  const named =
    configuration?.[STORE_CONFIG_KEY.STUDENT_IDS] ?? configuration?.[STORE_CONFIG_KEY.STUDENTS];
  return Array.isArray(named) ? named.length : undefined;
}

/** Students ticked while ordering, mapped to their own values (empty for ID cards). */
export type StudentSelection = Record<string, Record<string, string>>;

/** Attributes that can be filled per student; free lists stay line-level. */
export function perStudentAttributes(attributes: ProductAttribute[]): ProductAttribute[] {
  return attributes.filter(
    (attribute) => attribute.input_type !== PRODUCT_ATTRIBUTE_INPUT_TYPE.LIST
  );
}

/** On a per-student line, the options that stay on the line itself (the list ones). */
export function lineLevelAttributes(attributes: ProductAttribute[]): ProductAttribute[] {
  return attributes.filter(
    (attribute) => attribute.input_type === PRODUCT_ATTRIBUTE_INPUT_TYPE.LIST
  );
}

/** Each student's own values on a per-student line, for a breakdown list. */
export function lineStudentSizes(configuration: CartItemConfiguration): StudentSizeEntry[] {
  const entries = configuration?.[STORE_CONFIG_KEY.STUDENTS];
  return Array.isArray(entries) ? (entries as StudentSizeEntry[]) : [];
}

/** Turn a stored configuration into "Size: M · Embroidery: Crest" for display. */
export function describeConfiguration(
  configuration: CartItemConfiguration,
  attributes?: ProductAttribute[]
): string {
  const entries = Object.entries(configuration ?? {});
  if (entries.length === 0) {
    return '';
  }

  const parts: string[] = [];

  const students = describeStudents(configuration);
  if (students) {
    parts.push(students);
  }
  for (const [code, value] of entries) {
    parts.push(...describeEntry(code, value, attributes));
  }

  return parts.join(' · ');
}

/** "All 30 students of the class" / "3 students" for a per-student line, else ''. */
function describeStudents(configuration: CartItemConfiguration): string {
  const students = lineStudentCount(configuration);
  if (students === undefined) {
    return '';
  }
  const noun = students === 1 ? 'student' : 'students';
  return configuration[STORE_CONFIG_KEY.ALL_STUDENTS] === true
    ? `All ${students} ${noun} of the class`
    : `${students} ${noun}`;
}

// Student keys are summarised once; the school's own notes and picture are not line text.
const STUDENT_KEYS = new Set<string>([
  STORE_CONFIG_KEY.STUDENT_IDS,
  STORE_CONFIG_KEY.STUDENTS,
  STORE_CONFIG_KEY.ALL_STUDENTS,
  STORE_CONFIG_KEY.SCHOOL_NOTES,
  STORE_CONFIG_KEY.SCHOOL_IMAGE,
]);

/** The display parts for one configuration entry (none for the student keys). */
function describeEntry(
  code: string,
  value: CartItemConfiguration[string],
  attributes: ProductAttribute[] | undefined
): string[] {
  if (STUDENT_KEYS.has(code)) {
    return [];
  }
  if (code === CUSTOM_FEATURES_KEY || code === STORE_CONFIG_KEY.ORGANIZATION_PROPERTIES) {
    return Object.entries(value as Record<string, string>).map(
      ([name, custom]) => `${humanize(name)}: ${custom}`
    );
  }
  if (code in SNAPSHOT_LABELS) {
    const snapshot = value as ConfigurationSnapshot;
    return snapshot?.name ? [`${SNAPSHOT_LABELS[code]}: ${snapshot.name}`] : [];
  }

  const attribute = attributes?.find((item) => item.code === code);
  const label = attribute?.display_name ?? humanize(code);
  if (Array.isArray(value)) {
    return [`${label}: ${value.length} selected`];
  }
  const option = attribute?.options.find((item) => item.value === value);
  return [`${label}: ${option?.display_label ?? String(value)}`];
}

export function isConfigurationComplete(
  attributes: ProductAttribute[],
  configuration: CartItemConfiguration
): boolean {
  return orderScopedAttributes(attributes)
    .filter((attribute) => attribute.is_required)
    .every((attribute) => {
      const value = configuration[attribute.code];
      return Array.isArray(value) ? value.length > 0 : Boolean(value);
    });
}
