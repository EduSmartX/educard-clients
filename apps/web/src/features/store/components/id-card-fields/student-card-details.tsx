/**
 * The extra details this student's ID card prints (library ID, barcode, …), each with the
 * input its type needs. The Student form saves them through `save()` right after the
 * student's own details, so the page keeps one Update button. Hidden when the school's
 * cards print no extra student details, or the user cannot edit this student.
 */
import { useImperativeHandle, useState, type Ref } from 'react';
import { IdCard } from 'lucide-react';
import { toast } from 'sonner';
import {
  changedIdCardEntries,
  getErrorMessage,
  idCardFieldErrors,
  isRefusedRequestError,
  type IdCardValueEntry,
} from '@educard/shared';
import { LoadErrorNotice } from '@/components/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IdCardFieldInput } from './id-card-field-input';
import {
  useRevokeStudentCardValue,
  useSaveStudentCardValues,
  useStudentCardValues,
} from '../../hooks/use-id-card-fields';

export interface StudentCardDetailsHandle {
  /** Saves changed details; false (with the errors shown) when any was refused. */
  save: () => Promise<boolean>;
}

interface StudentCardDetailsProps {
  classId: string | undefined;
  studentId: string | undefined;
  readOnly?: boolean;
  ref?: Ref<StudentCardDetailsHandle>;
}

export function StudentCardDetails({
  classId,
  studentId,
  readOnly,
  ref,
}: Readonly<StudentCardDetailsProps>) {
  const query = useStudentCardValues(classId, studentId);
  const fields = query.data;
  const saveValues = useSaveStudentCardValues();
  const revoke = useRevokeStudentCardValue();
  const [entries, setEntries] = useState<Record<string, IdCardValueEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useImperativeHandle(
    ref,
    () => ({
      save: async () => {
        const changed = changedIdCardEntries(fields ?? [], entries);
        if (!classId || !studentId || Object.keys(changed).length === 0) {
          return true;
        }
        try {
          await saveValues.mutateAsync({ classId, studentId, entries: changed });
          setEntries({});
          setErrors({});
          return true;
        } catch (error) {
          const byKey = idCardFieldErrors(error);
          setErrors(byKey);
          if (Object.keys(byKey).length === 0) {
            toast.error(getErrorMessage(error));
          }
          return false;
        }
      },
    }),
    [classId, studentId, fields, entries, saveValues]
  );

  // A refusal hides the section; any other failed load says so, with Try again.
  if (!classId || !studentId || isRefusedRequestError(query.error)) {
    return null;
  }
  if (query.isError && !fields) {
    return (
      <LoadErrorNotice
        what="the ID card details"
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  }
  if (!fields?.length) {
    return null;
  }

  const onRevoke = (key: string) =>
    revoke.mutate(
      { classId, studentId, key },
      {
        onSuccess: () => toast.success('A new code is made; the old card now shows “Not valid”.'),
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-medium">
          <IdCard className="h-5 w-5" aria-hidden />
          ID card details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {fields.map((field) => (
          <IdCardFieldInput
            key={field.public_id}
            field={field}
            entry={entries[field.key]}
            error={errors[field.key]}
            disabled={readOnly || saveValues.isPending}
            onChange={(entry) => {
              setEntries((current) => ({ ...current, [field.key]: entry }));
              setErrors(({ [field.key]: _fixed, ...rest }) => rest);
            }}
            onRevoke={readOnly ? undefined : () => onRevoke(field.key)}
            revoking={revoke.isPending}
          />
        ))}
      </CardContent>
    </Card>
  );
}
