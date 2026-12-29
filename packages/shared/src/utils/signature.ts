/**
 * Signature helpers shared by the web and mobile signature inputs: the handwriting
 * styles, the server's limits and whether a draft is worth sending.
 */

import type {
  SignatureDraft,
  SignatureStroke,
  SignatureStyle,
} from "../types/signature";

/** Same keys as the backend's SignatureStyle; the server holds the fonts. */
export const SIGNATURE_STYLES: { value: SignatureStyle; label: string }[] = [
  { value: "flowing", label: "Flowing" },
  { value: "elegant", label: "Elegant" },
  { value: "simple", label: "Simple" },
];

export const SIGNATURE_LIMITS = {
  MAX_STROKES: 60,
  MAX_POINTS: 6000,
  MIN_INK_POINTS: 4,
  MIN_INK_SIZE: 12,
  MAX_NAME_LENGTH: 60,
} as const;

export type SignatureInputMode = "draw" | "type" | "upload";

export const SIGNATURE_MODE_LABELS: Record<SignatureInputMode, string> = {
  draw: "Draw",
  type: "Type",
  upload: "Upload",
};

/** Points closer than this (pad pixels) to the last one are skipped while drawing. */
export const SIGNATURE_MIN_STEP = 1.5;

export function signaturePointCount(strokes: SignatureStroke[]): number {
  return strokes.reduce((total, stroke) => total + stroke.length, 0);
}

/**
 * Whether the server's limits leave room: a new stroke needs a free stroke slot, while
 * extending the current one (`"extend"`) only needs a free point, even on the last stroke.
 */
export function signatureHasRoom(
  strokes: SignatureStroke[],
  operation: "start" | "extend" = "start",
): boolean {
  const pointsLeft = signaturePointCount(strokes) < SIGNATURE_LIMITS.MAX_POINTS;
  if (operation === "extend") {
    return pointsLeft;
  }
  return strokes.length < SIGNATURE_LIMITS.MAX_STROKES && pointsLeft;
}

/** Whether the draft has something to sign with (the server checks again). */
export function signatureIsReady(draft: SignatureDraft | null | undefined) {
  if (!draft) {
    return false;
  }
  if (draft.mode === "type") {
    const name = draft.text.trim();
    return name.length > 0 && name.length <= SIGNATURE_LIMITS.MAX_NAME_LENGTH;
  }
  const points = draft.strokes.flat();
  if (points.length < SIGNATURE_LIMITS.MIN_INK_POINTS) {
    return false;
  }
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const span = Math.max(
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  );
  return span >= SIGNATURE_LIMITS.MIN_INK_SIZE;
}

/** An SVG path for drawn strokes, smoothed through the midpoints, for live drawing. */
export function signatureStrokePath(stroke: SignatureStroke): string {
  if (stroke.length === 0) {
    return "";
  }
  const [first, ...rest] = stroke;
  if (rest.length === 0) {
    return `M${first[0]} ${first[1]} l0.01 0`;
  }
  let path = `M${first[0]} ${first[1]}`;
  for (let index = 0; index < rest.length - 1; index += 1) {
    const [x, y] = rest[index];
    const [nextX, nextY] = rest[index + 1];
    path += ` Q${x} ${y} ${(x + nextX) / 2} ${(y + nextY) / 2}`;
  }
  const [lastX, lastY] = rest.at(-1) ?? first;
  return `${path} L${lastX} ${lastY}`;
}
