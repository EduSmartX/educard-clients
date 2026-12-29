/**
 * How each extra ID card field is filled in, shared by the web and mobile forms: the
 * input follows the field's type, and fields EduCard makes are only shown.
 */

import type {
  IdCardFieldDefinition,
  IdCardFieldType,
  IdCardFieldValue,
  IdCardValueEntry,
} from "../types/store";
import { signatureIsReady } from "./signature";

export const ID_CARD_FIELD_TYPE_LABELS: Record<IdCardFieldType, string> = {
  text: "Text",
  number: "Number",
  date: "Date",
  choice: "Choice",
  image: "Picture",
  signature: "Signature",
  qr: "QR code",
  barcode: "Barcode",
};

/** The type a key suggests, by the same rule the server uses when a design adds it. */
export function guessIdCardFieldType(key: string): IdCardFieldType {
  if (key.endsWith("_qr") || key.startsWith("qr_")) {
    return "qr";
  }
  if (key.includes("barcode")) {
    return "barcode";
  }
  if (key.includes("signature")) {
    return "signature";
  }
  if (
    ["seal", "stamp", "image", "picture"].some((word) => key.includes(word))
  ) {
    return "image";
  }
  if (key.endsWith("_date") || key.startsWith("date_")) {
    return "date";
  }
  return "text";
}

/**
 * - derived: made by EduCard, read only (a verification link can be revoked)
 * - text / number / date / choice: a typed value
 * - image: an uploaded picture only
 * - signature: drawn, typed in a handwriting style, or an uploaded picture
 * - code: text that EduCard turns into a QR code or barcode, or the school's own picture
 */
export type IdCardInputKind =
  | "derived"
  | "text"
  | "number"
  | "date"
  | "choice"
  | "image"
  | "signature"
  | "code";

export function idCardInputKind(field: IdCardFieldDefinition): IdCardInputKind {
  if (field.source === "derived") {
    return "derived";
  }
  if (field.value_type === "qr" || field.value_type === "barcode") {
    return "code";
  }
  return field.value_type;
}

export function isVerificationField(field: IdCardFieldDefinition): boolean {
  return (
    field.source === "derived" && field.derive_from.includes("{verify_url}")
  );
}

export function idCardFieldHint(field: IdCardFieldDefinition): string {
  if (field.help_text) {
    return field.help_text;
  }
  if (isVerificationField(field)) {
    return "EduCard prints a QR code that opens this link to check the card.";
  }
  if (field.source === "derived") {
    return "Made by EduCard from the student's details.";
  }
  if (field.value_type === "qr") {
    return "Type the value to put in the QR code, or upload your own QR picture.";
  }
  if (field.value_type === "barcode") {
    return "Type the value to put in the barcode, or upload your own barcode picture.";
  }
  if (field.value_type === "image") {
    return "PNG or JPEG, on a white or clear background.";
  }
  if (field.value_type === "signature") {
    return "Sign with your finger or mouse, type the name in a handwriting style, or upload a picture.";
  }
  return "";
}

/** Whether a field is filled in, counting a picture chosen but not yet saved. */
export function idCardValueFilled(
  field: IdCardFieldValue,
  entry: IdCardValueEntry | undefined,
): boolean {
  if (field.source === "derived") {
    return true;
  }
  const text = entry?.text ?? field.text_value;
  const hasFile =
    entry?.file || signatureIsReady(entry?.signature)
      ? true
      : !entry?.clearFile && Boolean(field.file_url);
  return Boolean(text?.trim()) || hasFile;
}

/** The first message for each field key in a failed save (`errors: {key: [message]}`). */
export function idCardFieldErrors(error: unknown): Record<string, string> {
  const errors = (error as { response?: { data?: { errors?: unknown } } })
    ?.response?.data?.errors;
  if (!errors || typeof errors !== "object") {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(
    errors as Record<string, unknown>,
  )) {
    const first = Array.isArray(messages) ? messages[0] : messages;
    if (typeof first === "string") {
      result[key] = first;
    }
  }
  return result;
}

/** Only the entries that change something, so an untouched form saves nothing. */
export function changedIdCardEntries(
  fields: IdCardFieldValue[],
  entries: Record<string, IdCardValueEntry>,
  entryKey: (field: IdCardFieldValue) => string = (field) => field.key,
): Record<string, IdCardValueEntry> {
  const changed: Record<string, IdCardValueEntry> = {};
  for (const field of fields) {
    const id = entryKey(field);
    const entry = entries[id];
    if (!entry || field.source === "derived") {
      continue;
    }
    const textChanged =
      entry.text !== undefined && entry.text !== field.text_value;
    const signed = signatureIsReady(entry.signature);
    if (textChanged || entry.file || signed || entry.clearFile) {
      changed[id] = signed ? entry : { ...entry, signature: undefined };
    }
  }
  return changed;
}

/** A school's fields grouped by the design that has them, in the order given. */
export function idCardFieldsByDesign<T extends IdCardFieldDefinition>(
  fields: T[],
): { design: string; name: string; fields: T[] }[] {
  const groups = new Map<
    string,
    { design: string; name: string; fields: T[] }
  >();
  for (const field of fields) {
    const group = groups.get(field.design_public_id) ?? {
      design: field.design_public_id,
      name: field.design_name,
      fields: [],
    };
    group.fields.push(field);
    groups.set(field.design_public_id, group);
  }
  return [...groups.values()];
}
