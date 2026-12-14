/**
 * Master tables (platform console): the form and display rules both consoles use. A
 * master's fields, filters and columns come from the backend's schema, so one form and
 * one list serve every master; only the look differs between web and mobile.
 */

import type {
  MasterFieldSchema,
  MasterRecord,
  MasterRecordValue,
  MasterTableSchema,
} from "../types/platform";

export type MasterValues = Record<string, MasterRecordValue>;

/** Directory order; groups the API adds later go last. */
export const MASTER_GROUP_ORDER = [
  "Academic",
  "Organization",
  "Store",
  "EduCard",
];

/** The masters grouped for the directory, in MASTER_GROUP_ORDER. */
export function groupMasterTables(
  tables: MasterTableSchema[],
): [string, MasterTableSchema[]][] {
  const byGroup = new Map<string, MasterTableSchema[]>();
  tables.forEach((table) =>
    byGroup.set(table.group, [...(byGroup.get(table.group) ?? []), table]),
  );
  const rank = (group: string) => {
    const index = MASTER_GROUP_ORDER.indexOf(group);
    return index < 0 ? MASTER_GROUP_ORDER.length : index;
  };
  return [...byGroup.entries()].sort(([a], [b]) => rank(a) - rank(b));
}

/** The form's starting values: the record's, or each field type's empty value. */
export function masterInitialValues(
  table: MasterTableSchema,
  record: MasterRecord | null,
): MasterValues {
  return Object.fromEntries(
    table.fields.map((field) => {
      const current = record?.[field.name];
      if (current !== undefined && current !== null) {
        return [field.name, current];
      }
      if (field.type === "boolean") {
        return [field.name, false];
      }
      if (field.type === "choice") {
        return [field.name, field.choices[0]?.value ?? ""];
      }
      return [field.name, field.type === "number" ? 0 : ""];
    }),
  );
}

/** Read-only fields, and codes (immutable) once the record exists, cannot be edited. */
export const isMasterFieldLocked = (field: MasterFieldSchema, isNew: boolean) =>
  field.read_only || (field.immutable && !isNew);

/** Required-field check; the backend validates uniqueness and formats. */
export function masterFormErrors(
  table: MasterTableSchema,
  values: MasterValues,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of table.fields) {
    const value = values[field.name];
    if (
      field.required &&
      !field.read_only &&
      (value === "" || value === null)
    ) {
      errors[field.name] = `${field.label} is required`;
    }
  }
  return errors;
}

/** What to send: every field the form may change. */
export function masterPayload(
  table: MasterTableSchema,
  values: MasterValues,
  isNew: boolean,
): MasterValues {
  return Object.fromEntries(
    table.fields
      .filter((field) => !isMasterFieldLocked(field, isNew))
      .map((field) => [field.name, values[field.name]]),
  );
}

/** Fields that depend on `name` (a district on its state): cleared when it changes. */
export const dependentMasterFields = (table: MasterTableSchema, name: string) =>
  table.fields
    .filter((field) => field.depends_on === name)
    .map((field) => field.name);

/** The name shown for a record in titles and dialogs. */
export const masterRecordName = (
  table: MasterTableSchema,
  record: MasterRecord,
) => String(record[table.list_columns[0]] ?? "");

// Generic field labels that read better with the record type in front: "Subject Name".
const QUALIFIED_LABELS = new Set(["name", "code"]);

/** A list column's heading: "Subject Name" rather than "Name". */
export function masterColumnHeader(table: MasterTableSchema, name: string) {
  const label =
    table.fields.find((field) => field.name === name)?.label ?? name;
  return QUALIFIED_LABELS.has(label.toLowerCase())
    ? `${table.item_label} ${label}`
    : label;
}

const capitalize = (label: string) =>
  label.charAt(0).toUpperCase() + label.slice(1);

/** "12 Classes" / "1 Class" for a record's usage count. */
export function masterUsageText(
  table: MasterTableSchema,
  record: MasterRecord,
) {
  const count = record.usage_count ?? 0;
  const unit = capitalize(table.usage?.unit ?? "records");
  return `${count.toLocaleString()} ${count === 1 ? unit.replace(/(es|s)$/, "") : unit}`;
}

/**
 * A cell as text: a choice's label (and its index, for a colour), Yes / No for a
 * boolean, an empty string for no value.
 */
export function masterDisplayValue(
  table: MasterTableSchema,
  record: MasterRecord,
  name: string,
): { text: string; kind: "choice" | "boolean" | "text"; index: number } {
  const field = table.fields.find((item) => item.name === name);
  const value = record[name];
  if (field?.type === "boolean") {
    return { text: value ? "Yes" : "No", kind: "boolean", index: -1 };
  }
  if (field?.type === "choice") {
    const index = field.choices.findIndex((choice) => choice.value === value);
    return {
      text: index < 0 ? String(value ?? "") : field.choices[index].label,
      kind: "choice",
      index,
    };
  }
  const text =
    value === "" || value === null || value === undefined ? "" : String(value);
  return { text, kind: "text", index: -1 };
}

/** "Name, District, State, India": what a master's geo point is looked up by. */
export function masterPlaceQuery(
  table: MasterTableSchema,
  values: MasterValues,
) {
  const valueOf = (name: string) => String(values[name] ?? "").trim();
  const ofType = (type: string) =>
    table.fields
      .filter((field) => field.type === type)
      .map((field) => valueOf(field.name));
  const nameField =
    table.fields.find((field) => field.name === "name") ?? table.fields[0];
  return [
    nameField ? valueOf(nameField.name) : "",
    ...ofType("district"),
    ...ofType("state"),
    "India",
  ]
    .filter(Boolean)
    .join(", ");
}
