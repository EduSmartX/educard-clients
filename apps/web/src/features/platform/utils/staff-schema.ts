/**
 * Validation for the EduCard staff form (the backend re-validates everything).
 */
import { z } from 'zod';
import type { EducardStaff, EducardStaffPayload } from '@educard/shared';

const PHONE_PATTERN = /^\d{10}$/;
export const MIN_PASSWORD_LENGTH = 8;

const EMPLOYEE_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

export const staffSchema = z.object({
  /** Blank on create: the server assigns the next code. */
  employee_code: z
    .string()
    .trim()
    .max(20, 'At most 20 characters')
    .refine(
      (value) => !value || EMPLOYEE_CODE_PATTERN.test(value),
      'Use letters, numbers and dashes only'
    ),
  first_name: z.string().trim().min(1, 'First name is required').max(255),
  last_name: z.string().trim().min(1, 'Last name is required').max(255),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .refine((value) => !value || PHONE_PATTERN.test(value), 'Phone number must be 10 digits'),
  gender: z.string(),
  role: z.enum(['educard_agent', 'educard_engineer', 'educard_admin']),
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
  employee_code: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  gender: '',
  role: 'educard_agent',
  designation: '',
  territories: [],
  supervisor: '',
  joining_date: '',
  notes: '',
};

export function staffToForm(staff: EducardStaff): StaffFormValues {
  return {
    employee_code: staff.profile?.employee_code ?? '',
    first_name: staff.first_name,
    last_name: staff.last_name,
    email: staff.email,
    phone: staff.phone,
    gender: staff.gender,
    role: staff.role,
    designation: staff.profile?.designation?.public_id ?? '',
    territories: staff.profile?.territories.map((territory) => territory.public_id) ?? [],
    supervisor: staff.supervisor?.public_id ?? '',
    joining_date: staff.profile?.joining_date ?? '',
    notes: staff.profile?.notes ?? '',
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
