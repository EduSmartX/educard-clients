import { z } from 'zod';
import { MAX_APPROX_STUDENT_COUNT } from '@educard/shared';
import { createAddressSchema } from '@/components/form/address-schema';
import { isValidIndianPhone } from '@/lib/phone-utils';

export type SignupStep = 1 | 2 | 3 | 4;

export const step1Schema = z.object({
  adminEmail: z.string().email('Please enter a valid admin email'),
  orgEmail: z.string().email('Please enter a valid organization email'),
});

export const createStep1Schema = (useSameEmail: boolean) =>
  step1Schema.refine(
    (data) =>
      useSameEmail || data.adminEmail.trim().toLowerCase() !== data.orgEmail.trim().toLowerCase(),
    {
      message: 'Organization email must be different from the administrator email',
      path: ['orgEmail'],
    }
  );

export const step2Schema = z.object({
  adminOtp: z.string().length(6, 'OTP must be 6 digits'),
  orgOtp: z.string().optional(),
});

export const createStep3Schema = (includeAddress: boolean) =>
  z.object({
    orgName: z.string().min(2, 'Organization name is required'),
    orgType: z.string().min(1, 'Organization type is required'),
    orgPhone: z
      .string()
      .min(1, 'Phone number is required')
      .refine(
        (val) => {
          if (!val || val === '+91') {
            return false;
          }
          return isValidIndianPhone(val);
        },
        {
          message: 'Please enter a valid 10-digit Indian mobile number',
        }
      ),
    orgWebsite: z.string().optional(),
    boardAffiliation: z.string().optional(),
    // Approximate size, compared later with the students actually added.
    approxStudentCount: z
      .string()
      .min(1, 'Approximate number of students is required')
      .refine(
        (val) => /^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= MAX_APPROX_STUDENT_COUNT,
        { message: `Enter a number between 1 and ${MAX_APPROX_STUDENT_COUNT}` }
      ),
    ...createAddressSchema(includeAddress),
  });

export const step4Schema = z
  .object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    phoneNumber: z
      .string()
      .optional()
      .refine(
        (val) => {
          if (!val) {
            return true;
          } // Optional field
          if (val === '+91') {
            return false;
          }
          return isValidIndianPhone(val);
        },
        {
          message: 'Please enter a valid 10-digit Indian mobile number',
        }
      ),
    // Optional and never submitted: a half-typed code must not block registration.
    // The verify handler checks the 6-digit format when the admin chooses to verify.
    adminPhoneOtp: z.string().optional(),
    gender: z.string().optional(),
    notificationOptIn: z.boolean().default(true),
    canTeachSubject: z.boolean().default(true),
    employeeId: z.string().optional(),
  })
  .refine((data) => !data.canTeachSubject || !!data.employeeId?.trim(), {
    message: 'Employee ID is required',
    path: ['employeeId'],
  })
  .refine((data) => !data.canTeachSubject || !!data.gender?.trim(), {
    message: 'Gender is required',
    path: ['gender'],
  })
  .refine((data) => data.firstName.length > 1 || data.lastName.length > 1, {
    message: 'Both first and last name cannot be a single character',
    path: ['lastName'],
  });

export type Step1Data = z.infer<typeof step1Schema>;
export type Step2Data = z.infer<typeof step2Schema>;
export type Step3Data = z.infer<ReturnType<typeof createStep3Schema>>;
export type Step4Data = z.infer<typeof step4Schema>;
export type CompleteSignupData = Step1Data & Step2Data & Step3Data & Step4Data;
