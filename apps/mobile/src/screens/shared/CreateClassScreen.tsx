/**
 * Create Class Screen — Uses shared ClassFormBase
 */

import { classFormSchema, buildClassPayload } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';

import {
  ClassFormBase,
  EMPTY_CLASS_FORM,
  useClassFormOptions,
} from '@/components/screens/ClassFormBase';
import { useCreateClass, useRestoreClass } from '@/features/classes';
import { useCreateWithRestore } from '@/hooks/useCreateWithRestore';
import { useEntityForm } from '@/hooks/useEntityForm';
import type { SharedStackNavigation } from '@/navigation/types';

export default function CreateClassScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const createMutation = useCreateClass();
  const restoreMutation = useRestoreClass();
  const options = useClassFormOptions();
  const entity = useEntityForm(classFormSchema, EMPTY_CLASS_FORM);
  const { form, validateAll, showSaveError } = entity;

  const { submitCreate, duplicateModal } = useCreateWithRestore({
    createMutation,
    restoreMutation,
    restoredMessage: 'The deleted class has been reactivated.',
    restoreFailedMessage: 'Failed to reactivate. Please try again.',
    onCreated: () => navigation.goBack(),
    onCreateError: err => showSaveError(err, 'Failed to create class.'),
  });

  const handleSubmit = useCallback(() => {
    if (!validateAll()) return;
    submitCreate(buildClassPayload({ ...form }));
  }, [form, validateAll, submitCreate]);

  return (
    <ClassFormBase
      title="Add New Class"
      subtitle="Create a new section"
      submitLabel="Create Class"
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      isSaving={createMutation.isPending}
      {...options}
      updateField={entity.updateField}
      blurValidate={entity.blurValidate}
      onSubmit={handleSubmit}
      onDismissError={() => entity.setApiError(null)}
    >
      {duplicateModal}
    </ClassFormBase>
  );
}
