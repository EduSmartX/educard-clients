/**
 * Edit Subject Screen — Uses shared SubjectFormBase
 */

import { subjectFormSchema, buildSubjectPayload } from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useState, useCallback, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import {
  SubjectFormBase,
  EMPTY_SUBJECT_FORM,
  useSubjectFormOptions,
} from '@/components/screens/SubjectFormBase';
import { useSubjectDetail, useUpdateSubject } from '@/features/subjects';
import { useEntityForm } from '@/hooks/useEntityForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

export default function EditSubjectScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'SubjectEdit'>>();
  const { id } = route.params;
  const { data: subject, isLoading: detailLoading } = useSubjectDetail(
    id || '',
  );
  const updateMutation = useUpdateSubject();
  const options = useSubjectFormOptions();
  const entity = useEntityForm(subjectFormSchema, EMPTY_SUBJECT_FORM);
  const { form, setForm, validateAll, showSaveError } = entity;
  const [formLoaded, setFormLoaded] = useState(false);

  useEffect(() => {
    if (subject && !formLoaded) {
      const s = subject as {
        class_info?: { public_id?: string };
        class_assigned?: { public_id?: string };
        class_id?: string;
        subject_info?: { id?: number };
        subject_master?: { id?: number };
        subject_id?: string;
        subject_type?: string;
        teacher_info?: { public_id?: string };
        teacher?: { public_id?: string };
        teacher_assigned?: { public_id?: string };
        teacher_id?: string;
        description?: string;
        display_order?: number;
      };
      setForm({
        class_id:
          s.class_info?.public_id ||
          s.class_assigned?.public_id ||
          s.class_id ||
          '',
        subject_id: String(
          s.subject_info?.id || s.subject_master?.id || s.subject_id || '',
        ),
        subject_type:
          (s.subject_type as 'core' | 'elective' | 'language') || 'core',
        teacher_id:
          s.teacher_info?.public_id ||
          s.teacher?.public_id ||
          s.teacher_id ||
          '',
        description: s.description || '',
        display_order:
          s.display_order !== undefined ? String(s.display_order) : '',
      });
      setFormLoaded(true);
    }
  }, [subject, formLoaded, setForm]);

  const handleSubmit = useCallback(() => {
    if (!validateAll()) return;
    updateMutation.mutate(
      { publicId: id, data: buildSubjectPayload({ ...form }) },
      {
        onSuccess: () => navigation.goBack(),
        onError: (err: unknown) => {
          showSaveError(err, 'Failed to update subject.');
        },
      },
    );
  }, [form, id, updateMutation, navigation, validateAll, showSaveError]);

  if (detailLoading || !formLoaded) {
    return (
      <View style={[layoutStyles.container, layoutStyles.centered]}>
        <ActivityIndicator size="large" color="#7c3aed" />
        <Text style={styles.loadingText}>Loading subject data...</Text>
      </View>
    );
  }

  return (
    <SubjectFormBase
      title="Edit Subject"
      subtitle="Update subject assignment"
      submitLabel="Update Subject"
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      isSaving={updateMutation.isPending}
      {...options}
      updateField={entity.updateField}
      onSubmit={handleSubmit}
      onDismissError={() => entity.setApiError(null)}
    />
  );
}

const styles = StyleSheet.create({
  loadingText: { marginTop: 12, color: '#64748b' },
});
