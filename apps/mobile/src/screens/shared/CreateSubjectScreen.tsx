/**
 * Create Subject Screen — Uses shared SubjectFormBase
 */

import { subjectFormSchema, buildSubjectPayload } from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import { View, Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  SubjectFormBase,
  EMPTY_SUBJECT_FORM,
  useSubjectFormOptions,
  subjectFormStyles as st,
} from '@/components/screens/SubjectFormBase';
import { useCreateSubject, useRestoreSubject } from '@/features/subjects';
import { useCreateWithRestore } from '@/hooks/useCreateWithRestore';
import { useEntityForm } from '@/hooks/useEntityForm';
import { useAuthStore } from '@/lib/auth-store';
import type { SharedStackNavigation } from '@/navigation/types';
import { isTeacherRole } from '@/utils/role-utils';

export default function CreateSubjectScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const user = useAuthStore(state => state.user);
  const createMutation = useCreateSubject();
  const restoreMutation = useRestoreSubject();
  const isTeacher = isTeacherRole(user?.role);
  const options = useSubjectFormOptions();
  const entity = useEntityForm(subjectFormSchema, EMPTY_SUBJECT_FORM);
  const { form, validateAll, showSaveError } = entity;

  const { submitCreate, duplicateModal } = useCreateWithRestore({
    createMutation,
    restoreMutation,
    restoredMessage: 'The deleted subject has been reactivated.',
    restoreFailedMessage: 'Failed to reactivate. Please try again.',
    onCreated: () => navigation.goBack(),
    onCreateError: err => showSaveError(err, 'Failed to create subject.'),
  });

  const handleSubmit = useCallback(() => {
    if (!validateAll()) return;
    submitCreate(buildSubjectPayload({ ...form }));
  }, [form, validateAll, submitCreate]);

  const infoBanner = isTeacher ? (
    <Animated.View entering={FadeInDown.delay(50)}>
      <View style={st.infoBanner}>
        <Text style={st.infoBannerText}>
          ℹ️ You can add subjects only for classes where you are assigned as the
          class teacher.
        </Text>
      </View>
    </Animated.View>
  ) : undefined;

  return (
    <SubjectFormBase
      title="Add Subject"
      subtitle="Assign a subject to a class"
      submitLabel="Create Subject"
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      isSaving={createMutation.isPending}
      {...options}
      updateField={entity.updateField}
      onSubmit={handleSubmit}
      onDismissError={() => entity.setApiError(null)}
      infoBanner={infoBanner}
    >
      {duplicateModal}
    </SubjectFormBase>
  );
}
