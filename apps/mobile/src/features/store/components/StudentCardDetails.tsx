/**
 * The extra details this student's ID card prints, each with the input its type needs.
 * Edit Student saves them through `save()` right after the student's own details, so
 * the screen keeps one Update button. Hidden when the school's cards print no extra
 * student details, or the user cannot edit this student.
 */
import {
  changedIdCardEntries,
  getErrorMessage,
  idCardFieldErrors,
  isRefusedRequestError,
  type IdCardValueEntry,
} from '@educard/shared';
import { useImperativeHandle, useState, type Ref } from 'react';
import { View } from 'react-native';

import { ErrorState } from '@/components/common/ListStates';
import { FormSection } from '@/components/forms';
import { showToast } from '@/utils/toast';

import {
  useRevokeStudentCardValue,
  useSaveStudentCardValues,
  useStudentCardValues,
} from '../hooks/use-id-card-fields';
import { IdCardFieldInput } from './IdCardFieldInput';

export interface StudentCardDetailsHandle {
  /** Saves changed details; false (with the errors shown) when any was refused. */
  save: () => Promise<boolean>;
}

interface StudentCardDetailsProps {
  classId: string | undefined;
  studentId: string | undefined;
  ref?: Ref<StudentCardDetailsHandle>;
}

export function StudentCardDetails({
  classId,
  studentId,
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
          await saveValues.mutateAsync({
            classId,
            studentId,
            entries: changed,
          });
          setEntries({});
          setErrors({});
          return true;
        } catch (error) {
          const byKey = idCardFieldErrors(error);
          setErrors(byKey);
          if (Object.keys(byKey).length === 0) {
            showToast('error', getErrorMessage(error));
          }
          return false;
        }
      },
    }),
    [classId, studentId, fields, entries, saveValues],
  );

  // A refusal hides the section; any other failed load says so, with Retry.
  if (!classId || !studentId || isRefusedRequestError(query.error)) {
    return null;
  }
  if (query.isError && !fields) {
    return (
      <FormSection title="ID card details" icon="🪪">
        <ErrorState
          message="Could not load the ID card details"
          onRetry={() => void query.refetch()}
        />
      </FormSection>
    );
  }
  if (!fields?.length) {
    return null;
  }

  const onRevoke = (key: string) =>
    revoke.mutate(
      { classId, studentId, key },
      {
        onSuccess: () =>
          showToast(
            'success',
            'A new code is made; the old card now shows "Not valid".',
          ),
        onError: error => showToast('error', getErrorMessage(error)),
      },
    );

  return (
    <View>
      <FormSection title="ID card details" icon="🪪">
        {fields.map(field => (
          <IdCardFieldInput
            key={field.public_id}
            field={field}
            entry={entries[field.key]}
            error={errors[field.key]}
            disabled={saveValues.isPending}
            onChange={entry => {
              setEntries(current => ({ ...current, [field.key]: entry }));
              setErrors(({ [field.key]: _fixed, ...rest }) => rest);
            }}
            onRevoke={() => onRevoke(field.key)}
            revoking={revoke.isPending}
          />
        ))}
      </FormSection>
    </View>
  );
}
