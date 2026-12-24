/**
 * Edit Teacher Screen — thin wrapper over TeacherFormBase.
 * Photo: ProfilePhotoEditor (tap to choose, saved only with "Add / Update picture").
 */

import {
  ADDRESS_TYPE,
  teacherFullSchema,
  buildTeacherPayload,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import type { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ProfilePhotoEditor } from '@/components/common/ProfilePhotoEditor';
import {
  TeacherFormBase,
  EMPTY_TEACHER_FORM,
  useTeacherFormOptions,
} from '@/components/screens/TeacherFormBase';
import {
  useTeacherDetail,
  useUpdateTeacher,
  teacherKeys,
} from '@/features/teachers';
import { useEntityForm } from '@/hooks/useEntityForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';

export default function EditTeacherScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'TeacherEdit'>>();
  const { id } = route.params;
  const { data: teacher, isLoading: detailLoading } = useTeacherDetail(
    id || '',
  );
  const updateMutation = useUpdateTeacher();
  const scrollRef = useRef<KeyboardAwareScrollView>(null);

  const [addressExpanded, setAddressExpanded] = useState(false);
  const [formLoaded, setFormLoaded] = useState(false);
  const entity = useEntityForm(teacherFullSchema, EMPTY_TEACHER_FORM);
  const { form, setForm, validateAll, showSaveError } = entity;
  const options = useTeacherFormOptions(form.email);

  useEffect(() => {
    if (teacher && !formLoaded) {
      const u = teacher.user;
      const addr = u?.address;
      setForm({
        employee_id: teacher.employee_id ?? '',
        email: u?.email ?? '',
        first_name: u?.first_name ?? '',
        last_name: u?.last_name ?? '',
        gender: u?.gender ?? '',
        organization_role: u?.organization_role?.id?.toString() ?? '',
        phone: u?.phone ?? '',
        blood_group: u?.blood_group ?? '',
        date_of_birth: u?.date_of_birth ?? '',
        designation: teacher.designation ?? '',
        highest_qualification: teacher.highest_qualification ?? '',
        specialization: teacher.specialization ?? '',
        experience_years: teacher.experience_years?.toString() ?? '',
        joining_date: teacher.joining_date ?? '',
        supervisor_email: u?.supervisor?.email ?? '',
        subjects: (teacher.subjects ?? []).map(
          s => s.id?.toString() ?? s.public_id,
        ),
        address_type: addr?.address_type ?? ADDRESS_TYPE.USER_CURRENT,
        street_address: addr?.street_address ?? '',
        address_line_2: addr?.address_line_2 ?? '',
        city: addr?.city ?? '',
        state: addr?.state ?? '',
        postal_code: addr?.zip_code ?? '',
        country: addr?.country ?? '',
      });
      setFormLoaded(true);
    }
  }, [teacher, formLoaded, setForm]);

  const handleSubmit = useCallback(() => {
    if (updateMutation.isPending) return;
    if (!validateAll()) {
      scrollRef.current?.scrollToPosition(0, 0, true);
      return;
    }
    const payload = buildTeacherPayload({ ...form }, false);
    if (form.subjects.length > 0) {
      payload.subjects = form.subjects.map(Number);
    }
    updateMutation.mutate(
      { publicId: id ?? '', data: payload },
      {
        onSuccess: () => navigation.goBack(),
        onError: (err: unknown) => {
          if (
            showSaveError(err, 'Failed to update teacher.', 'Network error.')
          ) {
            scrollRef.current?.scrollToPosition(0, 0, true);
          }
        },
      },
    );
  }, [form, id, updateMutation, navigation, validateAll, showSaveError]);

  if (detailLoading || !formLoaded) {
    return (
      <View style={[layoutStyles.container, layoutStyles.centered]}>
        <ActivityIndicator size="large" color="#7c3aed" />
        <Text style={styles.loadingText}>Loading teacher data...</Text>
      </View>
    );
  }

  return (
    <TeacherFormBase
      title="Edit Teacher"
      subtitle={`${form.first_name} ${form.last_name}`}
      submitLabel="Update Teacher"
      submitting={updateMutation.isPending}
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      onDismissError={() => entity.setApiError(null)}
      {...options}
      updateField={entity.updateField}
      blurValidate={entity.blurValidate}
      onSubmit={handleSubmit}
      quickAdd={false}
      addressExpanded={addressExpanded}
      onToggleAddress={() => setAddressExpanded(v => !v)}
      scrollRef={scrollRef}
      topPhotoSlot={
        <Animated.View entering={FadeIn.delay(150)} style={styles.avatarWrap}>
          <ProfilePhotoEditor
            userPublicId={teacher?.user?.public_id}
            name={`${form.first_name} ${form.last_name}`.trim()}
            savedUri={teacher?.profile_photo_thumbnail}
            size={90}
            invalidateKeys={id ? [teacherKeys.detail(id)] : undefined}
            caption={
              <Text style={styles.avatarName}>
                {form.first_name} {form.last_name}
              </Text>
            }
          />
        </Animated.View>
      }
    />
  );
}

const styles = StyleSheet.create({
  loadingText: { marginTop: 12, color: '#64748b' },
  avatarWrap: { marginBottom: 16 },
  avatarName: {
    marginTop: 8,
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
});
