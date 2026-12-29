/**
 * Edit Student Screen — thin wrapper over StudentFormBase.
 * Photo: ProfilePhotoEditor (tap to choose, saved only with "Add / Update picture").
 */

import {
  studentFullSchema,
  buildStudentPayload,
  type Student,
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
  StudentFormBase,
  EMPTY_STUDENT_FORM,
  studentGenderError,
  useStudentFormOptions,
} from '@/components/screens/StudentFormBase';
import {
  useStudentDetail,
  useUpdateStudent,
  studentKeys,
} from '@/features/students';
import {
  StudentCardDetails,
  type StudentCardDetailsHandle,
} from '@/features/store/components/StudentCardDetails';
import { useEntityForm } from '@/hooks/useEntityForm';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { layoutStyles } from '@/styles';
import { showToast } from '@/utils/toast';

export default function EditStudentScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const route = useRoute<RouteProp<SharedStackParamList, 'StudentEdit'>>();
  const { id } = route.params;
  const { data: student, isLoading: detailLoading } = useStudentDetail(
    id || '',
  );
  const updateMutation = useUpdateStudent();
  const scrollRef = useRef<KeyboardAwareScrollView>(null);
  const cardDetailsRef = useRef<StudentCardDetailsHandle>(null);
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const options = useStudentFormOptions();
  const [addressExpanded, setAddressExpanded] = useState(false);
  const [prevSchoolExpanded, setPrevSchoolExpanded] = useState(false);
  const [formLoaded, setFormLoaded] = useState(false);
  const entity = useEntityForm(studentFullSchema, EMPTY_STUDENT_FORM);
  const { form, setForm, validateAll, showSaveError } = entity;

  useEffect(() => {
    if (student && !formLoaded) {
      const userInfo = student.user_info;
      const addr = userInfo?.address;
      setForm({
        class_id: student.class_info?.public_id ?? '',
        first_name: userInfo?.first_name ?? '',
        last_name: userInfo?.last_name ?? '',
        roll_number: student.roll_number ?? '',
        email: userInfo?.email ?? '',
        phone: userInfo?.phone ?? '',
        gender: userInfo?.gender ?? '',
        blood_group: userInfo?.blood_group ?? '',
        date_of_birth: userInfo?.date_of_birth ?? '',
        admission_number: student.admission_number ?? '',
        admission_date: student.admission_date ?? '',
        guardian_name: student.guardian_name ?? '',
        guardian_relationship: student.guardian_relationship ?? '',
        medical_conditions: student.medical_conditions ?? '',
        description: student.description ?? '',
        previous_school_name: student.previous_school_name ?? '',
        previous_school_class: student.previous_school_class ?? '',
        previous_school_address: student.previous_school_address ?? '',
        street_address: addr?.street_address ?? '',
        address_line_2: addr?.address_line_2 ?? '',
        city: addr?.city ?? '',
        state: addr?.state ?? '',
        postal_code: addr?.zip_code ?? '',
        country: addr?.country ?? '',
      });
      setFormLoaded(true);
    }
  }, [student, formLoaded, setForm]);

  // One guard covers the student save and the card details save that follows it, so the
  // button stays busy until both finish and the screen closes once.
  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    if (!validateAll(studentGenderError(form))) {
      scrollRef.current?.scrollToPosition(0, 0, true);
      return;
    }
    if (!id) return;
    const payload = buildStudentPayload({ ...form }, false) as Partial<Student>;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      try {
        await updateMutation.mutateAsync({ publicId: id, data: payload });
      } catch (err) {
        if (showSaveError(err, 'Failed to update student.')) {
          scrollRef.current?.scrollToPosition(0, 0, true);
        }
        return;
      }
      const cardSaved = (await cardDetailsRef.current?.save()) ?? true;
      if (!cardSaved) {
        showToast(
          'error',
          'Student saved, but some ID card details need fixing.',
        );
        return;
      }
      navigation.goBack();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [form, id, updateMutation, navigation, validateAll, showSaveError]);

  if (detailLoading || !formLoaded) {
    return (
      <View style={[layoutStyles.container, layoutStyles.centered]}>
        <ActivityIndicator size="large" color="#7c3aed" />
        <Text style={styles.loadingText}>Loading student data...</Text>
      </View>
    );
  }

  return (
    <StudentFormBase
      title="Edit Student"
      subtitle={`${form.first_name} ${form.last_name}`}
      submitLabel="Update Student"
      submitting={submitting}
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      onDismissError={() => entity.setApiError(null)}
      {...options}
      updateField={entity.updateField}
      blurValidate={entity.blurValidate}
      onSubmit={() => void handleSubmit()}
      quickAdd={false}
      classEditable={false}
      fieldsEditable
      addressExpanded={addressExpanded}
      onToggleAddress={() => setAddressExpanded(v => !v)}
      prevSchoolExpanded={prevSchoolExpanded}
      onTogglePrevSchool={() => setPrevSchoolExpanded(v => !v)}
      scrollRef={scrollRef}
      beforeSubmitSlot={
        <StudentCardDetails
          key={id}
          ref={cardDetailsRef}
          classId={student?.class_info?.public_id}
          studentId={id}
        />
      }
      topPhotoSlot={
        <Animated.View entering={FadeIn.delay(150)} style={styles.avatarWrap}>
          <ProfilePhotoEditor
            userPublicId={student?.user_info?.public_id}
            name={`${form.first_name} ${form.last_name}`.trim()}
            savedUri={student?.profile_photo_thumbnail}
            size={90}
            invalidateKeys={id ? [studentKeys.detail(id)] : undefined}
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
