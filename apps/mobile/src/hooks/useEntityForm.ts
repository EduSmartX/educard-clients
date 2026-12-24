import {
  parseApiErrors,
  validateAllFields,
  validateField,
  type ApiErrorData,
} from '@educard/shared';
import { useCallback, useState } from 'react';

type Schema = Parameters<typeof validateAllFields>[0];
export type FieldErrors = Record<string, string>;

/**
 * State shared by the create and edit screens of a record: field values, per-field
 * errors (checked on blur and on submit with `schema`) and the banner error of a
 * failed save.
 */
export function useEntityForm<TForm extends object>(
  schema: Schema,
  initial: TForm,
) {
  const [form, setForm] = useState<TForm>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);

  const updateField = useCallback(
    (field: string, value: TForm[keyof TForm]) => {
      setForm(prev => ({ ...prev, [field]: value }));
      if (errors[field])
        setErrors(prev => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
    },
    [errors],
  );

  const blurValidate = useCallback(
    (field: string) => {
      const value = form[field as keyof TForm];
      const err = validateField(
        schema,
        field,
        typeof value === 'string' ? value : '',
      );
      setErrors(prev => {
        if (err) return { ...prev, [field]: err };
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    [form, schema],
  );

  /**
   * Clears the banner and checks every field, plus any `extra` errors the screen
   * finds itself; true when the form can be sent.
   */
  const validateAll = useCallback(
    (extra?: FieldErrors): boolean => {
      setApiError(null);
      const fieldErrors = {
        ...validateAllFields(schema, { ...(form as Record<string, unknown>) }),
        ...extra,
      };
      setErrors(fieldErrors);
      return Object.keys(fieldErrors).length === 0;
    },
    [form, schema],
  );

  /**
   * Shows a failed save: its field errors on their fields (returns true), else its
   * message in the banner. With `networkFallback`, a failure without a response shows
   * the request's own message or that text.
   */
  const showSaveError = useCallback(
    (err: unknown, fallback: string, networkFallback?: string): boolean => {
      const apiErr = err as {
        response?: { data?: ApiErrorData };
        message?: string;
      };
      if (networkFallback !== undefined && !apiErr?.response?.data) {
        setApiError(apiErr?.message || networkFallback);
        return false;
      }
      const { fieldErrors, generalError } = parseApiErrors(
        apiErr?.response?.data,
      );
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        return true;
      }
      setApiError(generalError || fallback);
      return false;
    },
    [],
  );

  return {
    form,
    setForm,
    errors,
    apiError,
    setApiError,
    updateField,
    blurValidate,
    validateAll,
    showSaveError,
  };
}
