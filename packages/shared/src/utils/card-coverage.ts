/**
 * One live ID card design per class, shared by web and mobile: reading the server's
 * "these classes already print with another design" answer (409), and finding the design
 * a class prints with the same way the server does.
 */

import type { IdCardCoverageConflict, IdCardTemplate } from "../types/store";

const CONFLICT_STATUS = 409;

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

/** The live design a grade prints with: its own, else the school-wide one. */
export function liveTemplateFor(
  templates: IdCardTemplate[],
  grade: string | undefined,
): IdCardTemplate | undefined {
  const live = templates.filter((template) => template.is_live);
  const own = grade
    ? live.find(
        (template) => !template.is_default && template.class_name === grade,
      )
    : undefined;
  return own ?? live.find((template) => template.is_default);
}
