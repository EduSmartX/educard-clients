/**
 * One live ID card design per class, shared by web and mobile: reading the server's
 * "these classes already print with another design" answer (409), and finding the design
 * a class prints with the same way the server does.
 */

import type { IdCardCoverageConflict, IdCardTemplate } from "../types/store";

const CONFLICT_STATUS = 409;

/** How the server names a whole-school design in `card_classes` and conflicts. */
export const ALL_CLASSES_LABEL = "All classes";

/**
 * The published ID card product the classes outside `product` print with (the one
 * covering all classes), or undefined when there is none.
 */
export function schoolDefaultProduct<
  T extends {
    public_id: string;
    kind: string;
    is_published: boolean;
    card_classes: string[];
  },
>(products: T[], product: { public_id: string }): T | undefined {
  return products.find(
    (item) =>
      item.public_id !== product.public_id &&
      item.kind === "id_card" &&
      item.is_published &&
      item.card_classes.includes(ALL_CLASSES_LABEL),
  );
}

interface ConflictResponse {
  response?: {
    status?: number;
    data?: { data?: { conflicts?: IdCardCoverageConflict[] } | null };
  };
}

/** The overlap listed by a 409, or null for any other error. */
export function idCardCoverageConflicts(
  error: unknown,
): IdCardCoverageConflict[] | null {
  const response = (error as ConflictResponse | null)?.response;
  if (response?.status !== CONFLICT_STATUS) {
    return null;
  }
  const conflicts = response.data?.data?.conflicts;
  return Array.isArray(conflicts) && conflicts.length > 0 ? conflicts : null;
}

/**
 * "Class 1 – Student ID Card (also stops printing Class 2)", one line per product that
 * replacing would unpublish.
 */
export function coverageConflictLines(
  conflicts: IdCardCoverageConflict[],
): string[] {
  return conflicts.map((conflict) => {
    const line = `${conflict.classes.join(", ")} – ${conflict.product_name}`;
    const others = conflict.other_classes ?? [];
    return others.length > 0
      ? `${line} (also stops printing ${others.join(", ")})`
      : line;
  });
}

/** The live design a grade prints with: a card listing it, else the all-classes card. */
export function liveTemplateFor(
  templates: IdCardTemplate[],
  grade: string | undefined,
): IdCardTemplate | undefined {
  const live = templates.filter((template) => template.is_live);
  const own = grade
    ? live.find(
        (template) =>
          !template.for_all_classes && template.class_names.includes(grade),
      )
    : undefined;
  return own ?? live.find((template) => template.for_all_classes);
}
