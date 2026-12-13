/**
 * The EduCard staff form rules live in @educard/shared, so the web console and the
 * mobile app validate and convert staff the same way.
 */
export {
  EMPTY_STAFF,
  MIN_PASSWORD_LENGTH,
  formToPayload,
  staffSchema,
  staffToForm,
  type StaffFormValues,
} from '@educard/shared';
