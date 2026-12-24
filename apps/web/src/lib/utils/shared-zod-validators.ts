/**
 * Shared Zod Validation Helpers
 * Reusable Zod schemas based on existing field-validators.ts
 * Use these validators across all forms for consistency
 */

import { z } from 'zod';

export const PHONE_REGEX = /^\d{10}$/;
export const EMPLOYEE_ID_REGEX = /^[A-Z0-9_-]+$/i;
export const NAME_REGEX = /^[a-zA-Z\s'-]+$/;

/**
 * Check if phone number is masked (contains asterisks from backend)
 */
export const isPhoneMasked = (phone: string): boolean => {
  return phone.includes('*');
};

export const cleanPhoneNumber = (phone: string): string => {
  // If phone is masked, return as-is
  if (isPhoneMasked(phone)) {
    return phone;
  }
  return phone.replaceAll(/\D/g, '');
};

const emailBase = () =>
  z
    .string()
    .email('Please enter a valid email address')
    .max(255, 'Email must not exceed 255 characters')
    .transform((val) => val.trim().toLowerCase());

// Overloads keep a required field typed `string` instead of `string | undefined`.
export function emailSchema(
  required?: true
): z.ZodPipeline<z.ZodString, ReturnType<typeof emailBase>>;
export function emailSchema(
  required: false
): z.ZodUnion<[z.ZodOptional<ReturnType<typeof emailBase>>, z.ZodLiteral<''>]>;
export function emailSchema(required: boolean): z.ZodTypeAny;
export function emailSchema(required = true): z.ZodTypeAny {
  if (required) {
    return z.string().min(1, 'Email is required').pipe(emailBase());
  }
  return emailBase().optional().or(z.literal(''));
}

/** Phone number schema; masked numbers from the backend (containing *) are allowed. */
export const phoneSchema = (required = false) => {
  const validator = z
    .string()
    .refine(
      (val) => {
        if (!val) {
          return true;
        }
        if (isPhoneMasked(val)) {
          return true;
        }
        const cleaned = cleanPhoneNumber(val);
        return PHONE_REGEX.test(cleaned);
      },
      { message: 'Phone number must be 10 digits' }
    )
    .transform((val) => (val ? cleanPhoneNumber(val) : undefined));

  return required ? validator : validator.optional();
};

const nameBase = (fieldName: string, maxLength: number) =>
  z
    .string()
    .max(maxLength, `${fieldName} must not exceed ${maxLength} characters`)
    .regex(NAME_REGEX, `${fieldName} can only contain letters, spaces, hyphens, and apostrophes`)
    .transform((val) => val.trim());

type NameBase = ReturnType<typeof nameBase>;

export function nameSchema(
  fieldName: string,
  required?: true,
  minLength?: number,
  maxLength?: number
): z.ZodPipeline<z.ZodString, NameBase>;
export function nameSchema(
  fieldName: string,
  required: false,
  minLength?: number,
  maxLength?: number
): z.ZodOptional<NameBase>;
export function nameSchema(
  fieldName: string,
  required: boolean,
  minLength?: number,
  maxLength?: number
): z.ZodTypeAny;
export function nameSchema(
  fieldName: string,
  required = true,
  minLength = 2,
  maxLength = 100
): z.ZodTypeAny {
  const base = nameBase(fieldName, maxLength);
  if (required) {
    return z
      .string()
      .min(1, `${fieldName} is required`)
      .min(minLength, `${fieldName} must be at least ${minLength} characters`)
      .pipe(base);
  }
  return base.optional();
}

const employeeIdBase = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Employee ID must not exceed ${maxLength} characters`)
    .regex(
      EMPLOYEE_ID_REGEX,
      'Employee ID can only contain letters, numbers, hyphens, and underscores'
    )
    .transform((val) => val.toUpperCase());

type EmployeeIdBase = ReturnType<typeof employeeIdBase>;

export function employeeIdSchema(
  required?: true,
  maxLength?: number
): z.ZodPipeline<z.ZodString, EmployeeIdBase>;
export function employeeIdSchema(
  required: false,
  maxLength?: number
): z.ZodOptional<EmployeeIdBase>;
export function employeeIdSchema(required: boolean, maxLength?: number): z.ZodTypeAny;
export function employeeIdSchema(required = true, maxLength = 50): z.ZodTypeAny {
  const base = employeeIdBase(maxLength);
  if (required) {
    return z.string().trim().min(1, 'Employee ID is required').pipe(base);
  }
  return base.optional();
}

export const dateSchema = (fieldName: string, required = false) => {
  const validator = z.string().refine((val) => !val || !Number.isNaN(Date.parse(val)), {
    message: `Please enter a valid ${fieldName.toLowerCase()}`,
  });

  return required ? validator : validator.optional();
};

export const numberSchema = (
  fieldName: string,
  options: { required?: boolean; min?: number; max?: number; integer?: boolean } = {}
) => {
  const { required = false, min, max, integer = true } = options;

  const validator = z
    .union([z.string(), z.number()])
    .transform((val) => {
      if (!val) {
        return undefined;
      }
      const num = typeof val === 'string' ? Number.parseFloat(val) : val;
      return Number.isNaN(num) ? undefined : num;
    })
    .refine(
      (val) => {
        if (val === undefined) {
          return true;
        }
        if (integer && !Number.isInteger(val)) {
          return false;
        }
        if (min !== undefined && val < min) {
          return false;
        }
        if (max !== undefined && val > max) {
          return false;
        }
        return true;
      },
      (val) => {
        if (val === undefined) {
          return { message: '' };
        }
        if (integer && !Number.isInteger(val)) {
          return { message: `${fieldName} must be a whole number` };
        }
        if (min !== undefined && val < min) {
          return { message: `${fieldName} must be at least ${min}` };
        }
        if (max !== undefined && val > max) {
          return { message: `${fieldName} cannot exceed ${max}` };
        }
        return { message: '' };
      }
    );

  return required ? validator : validator.optional();
};

export const textSchema = (
  fieldName: string,
  options: { required?: boolean; minLength?: number; maxLength?: number } = {}
) => {
  const { required = false, minLength, maxLength } = options;

  let base = z.string();

  if (minLength !== undefined) {
    base = base.min(minLength, `${fieldName} must be at least ${minLength} characters`);
  }

  if (maxLength !== undefined) {
    base = base.max(maxLength, `${fieldName} must not exceed ${maxLength} characters`);
  }

  if (required) {
    base = base.min(1, `${fieldName} is required`);
  }

  return required ? base : base.optional();
};

export const enumSchema = <T extends [string, ...string[]]>(
  enumValues: T,
  fieldName: string,
  required = true
) => {
  const base = z.enum(enumValues, {
    required_error: `${fieldName} is required`,
    invalid_type_error: `Please select a valid ${fieldName.toLowerCase()}`,
  });

  return required ? base : base.optional();
};

export const postalCodeSchema = (required = false) => {
  const validator = z.string().max(20, 'Postal code must not exceed 20 characters');

  return required ? validator : validator.optional();
};

export const numberArraySchema = (
  fieldName: string,
  options: { required?: boolean; minItems?: number; maxItems?: number } = {}
) => {
  const { required = false, minItems, maxItems } = options;

  let validator = z.array(z.coerce.number());

  if (minItems !== undefined) {
    validator = validator.min(
      minItems,
      `Please select at least ${minItems} ${fieldName.toLowerCase()}`
    );
  }

  if (maxItems !== undefined) {
    validator = validator.max(
      maxItems,
      `Please select at most ${maxItems} ${fieldName.toLowerCase()}`
    );
  }

  return required ? validator : validator.optional();
};
