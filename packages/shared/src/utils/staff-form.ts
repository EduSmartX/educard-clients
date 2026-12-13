/**
 * The EduCard staff form (web console and mobile app): validation, empty values, and
 * conversions to and from the API. The backend re-validates everything.
 */

import { z } from "zod";
import { USER_ROLES } from "../constants/user-constants";
import type {
  EducardStaff,
  EducardStaffPayload,
  MasterRecord,
} from "../types/platform";

const PHONE_PATTERN = /^\d{10}$/;
const EMPLOYEE_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

export const MIN_PASSWORD_LENGTH = 8;

export const staffSchema = z.object({
  /** Blank on create: the server assigns the next code. */
  employee_code: z
    .string()
    .trim()
    .max(20, "At most 20 characters")
    .refine(
      (value) => !value || EMPLOYEE_CODE_PATTERN.test(value),
      "Use letters, numbers and dashes only",
    ),
  first_name: z.string().trim().min(1, "First name is required").max(255),
  last_name: z.string().trim().min(1, "Last name is required").max(255),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => !value || PHONE_PATTERN.test(value),
      "Phone number must be 10 digits",
    ),
  gender: z.string(),
  role: z.enum(["educard_agent", "educard_engineer", "educard_admin"]),
  designation: z.string(),
  /** Territory public ids. */
  territories: z.array(z.string()),
  /** Supervisor public id ('' for none). */
  supervisor: z.string(),
  joining_date: z.string(),
  notes: z.string().trim(),
});

export type StaffFormValues = z.infer<typeof staffSchema>;

export const EMPTY_STAFF: StaffFormValues = {
  employee_code: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  gender: "",
  role: "educard_agent",
  designation: "",
  territories: [],
  supervisor: "",
  joining_date: "",
  notes: "",
};

export function staffToForm(staff: EducardStaff): StaffFormValues {
  return {
    employee_code: staff.profile?.employee_code ?? "",
    first_name: staff.first_name,
    last_name: staff.last_name,
    email: staff.email,
    phone: staff.phone,
    gender: staff.gender,
    role: staff.role,
    designation: staff.profile?.designation?.public_id ?? "",
    territories:
      staff.profile?.territories.map((territory) => territory.public_id) ?? [],
    supervisor: staff.supervisor?.public_id ?? "",
    joining_date: staff.profile?.joining_date ?? "",
    notes: staff.profile?.notes ?? "",
  };
}

/** Form values to the API payload: blanks become null for relations and dates. */
export function formToPayload(values: StaffFormValues): EducardStaffPayload {
  return {
    employee_code: values.employee_code.toUpperCase(),
    first_name: values.first_name,
    last_name: values.last_name,
    email: values.email,
    phone: values.phone,
    gender: values.gender,
    role: values.role,
    designation: values.designation || null,
    territories: values.territories,
    supervisor: values.supervisor || null,
    joining_date: values.joining_date || null,
    notes: values.notes,
  };
}

/** Largest profile picture the API takes. */
export const STAFF_PHOTO_MAX_MB = 5;

/** The master table holding EduCard designations. */
export const STAFF_DESIGNATION_MASTER = "educard-designations";

/** Picking one of these roles fills in the matching designation when none is chosen yet. */
const ROLE_DESIGNATION_CODES: Record<string, string> = {
  [USER_ROLES.EDUCARD_ENGINEER]: "ENGINEER",
  [USER_ROLES.EDUCARD_AGENT]: "AGENT",
};

/** The designation (public id) a newly chosen role suggests, if any. */
export function designationForRole(
  role: string,
  designations: MasterRecord[],
): string | undefined {
  const code = ROLE_DESIGNATION_CODES[role];
  return code
    ? designations.find((row) => String(row.code) === code)?.public_id
    : undefined;
}

export const designationOptions = (designations: MasterRecord[]) =>
  designations.map((row) => ({
    value: row.public_id,
    label: String(row.name),
  }));

/** Anyone but the person themselves; the API also rejects someone from their own team. */
export const supervisorOptions = (people: EducardStaff[], selfId?: string) =>
  people
    .filter((person) => person.public_id !== selfId)
    .map((person) => ({
      value: person.public_id,
      label: [person.full_name, person.profile?.designation?.name]
        .filter(Boolean)
        .join(" · "),
    }));

/** Field → first error message, or null when the values are valid. */
export function staffFormErrors(
  values: StaffFormValues,
): Partial<Record<keyof StaffFormValues, string>> | null {
  const result = staffSchema.safeParse(values);
  if (result.success) {
    return null;
  }
  const errors: Partial<Record<keyof StaffFormValues, string>> = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof StaffFormValues;
    errors[field] ??= issue.message;
  }
  return errors;
}
