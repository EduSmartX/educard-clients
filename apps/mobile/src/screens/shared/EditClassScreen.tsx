/**
 * Edit Class Screen — Uses shared ClassFormBase
 */

import { classFormSchema, buildClassPayload } from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useState, useCallback, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import {
  ClassFormBase,
  EMPTY_CLASS_FORM,
  useClassFormOptions,
} from '@/components/screens/ClassFormBase';
import { useClassDetail, useUpdateClass } from '@/features/classes';
import { useEntityForm } from '@/hooks/useEntityForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

export default function EditClassScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'ClassEdit'>>();
  const { id } = route.params;
  const { data: classDetail, isLoading: detailLoading } = useClassDetail(
    id || '',
  );
  const updateMutation = useUpdateClass();
  const options = useClassFormOptions();
  const entity = useEntityForm(classFormSchema, EMPTY_CLASS_FORM);
  const { form, setForm, validateAll, showSaveError } = entity;
  const [formLoaded, setFormLoaded] = useState(false);

  useEffect(() => {
    if (classDetail && !formLoaded) {
      const detail = classDetail as {
        class_master?: { id?: number };
        name?: string;
        section?: string;
        capacity?: number;
        class_teacher?: { public_id?: string };
        class_teacher_id?: string;
        room_number?: string;
        info?: string;
        description?: string;
      };
      setForm({
        class_master: detail.class_master?.id?.toString() || '',
        name: detail.name || detail.section || '',
        capacity: detail.capacity?.toString() || '',
        class_teacher_id:
          detail.class_teacher?.public_id || detail.class_teacher_id || '',
        room_number: detail.room_number || '',
        info: detail.info || detail.description || '',
      });
      setFormLoaded(true);
    }
  }, [classDetail, formLoaded, setForm]);

  const handleSubmit = useCallback(() => {
    if (!validateAll()) return;
    updateMutation.mutate(
      { publicId: id, data: buildClassPayload({ ...form }) },
      {
        onSuccess: () => navigation.goBack(),
        onError: (err: unknown) => {
          showSaveError(err, 'Failed to update class.');
        },
      },
    );
  }, [form, id, updateMutation, navigation, validateAll, showSaveError]);

  if (detailLoading || !formLoaded) {
    return (
      <View style={[layoutStyles.container, layoutStyles.centered]}>
        <ActivityIndicator size="large" color="#7c3aed" />
        <Text style={styles.loadingText}>Loading class data...</Text>
      </View>
    );
  }

  return (
    <ClassFormBase
      title="Edit Class"
      subtitle={form.name}
      submitLabel="Update Class"
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      isSaving={updateMutation.isPending}
      {...options}
      updateField={entity.updateField}
      blurValidate={entity.blurValidate}
      onSubmit={handleSubmit}
      onDismissError={() => entity.setApiError(null)}
      classMasterDisabled
    />
  );
}

const styles = StyleSheet.create({
  loadingText: { marginTop: 12, color: '#64748b' },
});
