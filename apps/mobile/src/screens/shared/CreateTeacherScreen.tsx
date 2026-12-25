/**
 * Create Teacher Screen — thin wrapper over TeacherFormBase.
 * Photo is picked via FormPhotoUpload and uploaded after the teacher is created.
 */

import {
  teacherQuickSchema,
  teacherFullSchema,
  buildTeacherPayload,
  type CreateTeacherPayload,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useState, useCallback, useRef } from 'react';
import type { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';

import { FormPhotoUpload } from '@/components/forms';
import {
  TeacherFormBase,
  EMPTY_TEACHER_FORM,
  useTeacherFormOptions,
} from '@/components/screens/TeacherFormBase';
import { useCreateTeacher, useRestoreTeacher } from '@/features/teachers';
import { useCreateWithRestore } from '@/hooks/useCreateWithRestore';
import { useEntityForm } from '@/hooks/useEntityForm';
import { useValidatedProfilePhoto } from '@/hooks/useValidatedProfilePhoto';
import type { SharedStackNavigation } from '@/navigation/types';

export default function CreateTeacherScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const createMutation = useCreateTeacher();
  const restoreMutation = useRestoreTeacher();
  const scrollRef = useRef<KeyboardAwareScrollView>(null);
  const options = useTeacherFormOptions();

  const [quickAdd, setQuickAdd] = useState(false);
  const [addressExpanded, setAddressExpanded] = useState(false);
  const {
    photo,
    photoUri,
    isCheckingPhoto,
    onPhotoSelected,
    onPhotoPreparingChange,
    uploadAfterCreate,
  } = useValidatedProfilePhoto();

  const schema = quickAdd ? teacherQuickSchema : teacherFullSchema;
  const entity = useEntityForm(schema, EMPTY_TEACHER_FORM);
  const { form, validateAll, showSaveError } = entity;
  const scrollToTop = () => scrollRef.current?.scrollToPosition(0, 0, true);

  const { submitCreate, duplicateModal } = useCreateWithRestore({
    createMutation,
    restoreMutation,
    restoredMessage: 'The deleted teacher has been reactivated successfully.',
    restoreFailedMessage: 'Failed to reactivate the teacher. Please try again.',
    onCreated: (response: {
      data?: { user?: { public_id?: string } };
      user?: { public_id?: string };
    }) => {
      const uid = response?.data?.user?.public_id || response?.user?.public_id;
      if (uid) uploadAfterCreate(uid, 'Teacher');
      navigation.goBack();
    },
    onCreateError: err => {
      if (
        showSaveError(
          err,
          'Failed to create teacher.',
          'Network error. Please try again.',
        )
      ) {
        scrollToTop();
      }
    },
  });

  const handleSubmit = useCallback(() => {
    if (!validateAll()) {
      scrollRef.current?.scrollToPosition(0, 0, true);
      return;
    }
    const payload = buildTeacherPayload({ ...form }, quickAdd);
    if (!quickAdd && form.subjects.length > 0) {
      payload.subjects = form.subjects.map(Number);
    }
    submitCreate(payload as unknown as CreateTeacherPayload);
  }, [form, quickAdd, validateAll, submitCreate]);

  return (
    <TeacherFormBase
      title="Add New Teacher"
      subtitle="Add a new teacher to your organization"
      submitLabel="Create Teacher"
      submitting={createMutation.isPending || isCheckingPhoto}
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      onDismissError={() => entity.setApiError(null)}
      {...options}
      updateField={entity.updateField}
      blurValidate={entity.blurValidate}
      onSubmit={handleSubmit}
      quickAdd={quickAdd}
      onQuickAddChange={setQuickAdd}
      addressExpanded={addressExpanded}
      onToggleAddress={() => setAddressExpanded(v => !v)}
      scrollRef={scrollRef}
      basicInfoPhotoSlot={
        <FormPhotoUpload
          imageUri={photoUri}
          framed={photo}
          onImageSelected={(_uri, _asset, framed) =>
            void onPhotoSelected(framed)
          }
          onPreparingChange={onPhotoPreparingChange}
          name={`${form.first_name} ${form.last_name}`.trim()}
          gender={form.gender}
        />
      }
    >
      {duplicateModal}
    </TeacherFormBase>
  );
}
