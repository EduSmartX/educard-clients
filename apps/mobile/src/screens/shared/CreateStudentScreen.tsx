/**
 * Create Student Screen — thin wrapper over StudentFormBase.
 * Photo is picked via FormPhotoUpload and uploaded after the student is created.
 */

import {
  studentQuickSchema,
  studentFullSchema,
  buildStudentPayload,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { FormPhotoUpload } from '@/components/forms';
import {
  StudentFormBase,
  EMPTY_STUDENT_FORM,
  studentGenderError,
  useStudentFormOptions,
} from '@/components/screens/StudentFormBase';
import { useCreateStudent, useRestoreStudent } from '@/features/students';
import { useCreateWithRestore } from '@/hooks/useCreateWithRestore';
import { useEntityForm } from '@/hooks/useEntityForm';
import { useValidatedProfilePhoto } from '@/hooks/useValidatedProfilePhoto';
import { useAuthStore } from '@/lib/auth-store';
import type { SharedStackNavigation } from '@/navigation/types';
import { isTeacherRole } from '@/utils/role-utils';

interface CreateStudentResponse {
  data?: { user_info?: { public_id?: string } };
  user_info?: { public_id?: string };
}

export default function CreateStudentScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const user = useAuthStore(state => state.user);
  const createMutation = useCreateStudent();
  const restoreMutation = useRestoreStudent();
  const scrollRef = useRef<KeyboardAwareScrollView>(null);

  const isTeacher = isTeacherRole(user?.role);
  const { classOptions, bloodGroupOpts, relationOpts } =
    useStudentFormOptions();

  const [quickAdd, setQuickAdd] = useState(false);
  const [addressExpanded, setAddressExpanded] = useState(false);
  const [prevSchoolExpanded, setPrevSchoolExpanded] = useState(false);
  const {
    photo,
    photoUri,
    isCheckingPhoto,
    onPhotoSelected,
    onPhotoPreparingChange,
    uploadAfterCreate,
  } = useValidatedProfilePhoto();

  const schema = quickAdd ? studentQuickSchema : studentFullSchema;
  const entity = useEntityForm(schema, EMPTY_STUDENT_FORM);
  const { form, validateAll, showSaveError } = entity;

  const { submitCreate, duplicateModal } = useCreateWithRestore({
    createMutation,
    restoreMutation,
    restoreVariables: (publicId: string) => ({ publicId }),
    restoredMessage: 'The deleted student has been reactivated.',
    restoreFailedMessage: 'Failed to reactivate. Please try again.',
    onCreated: (response: CreateStudentResponse) => {
      const uid =
        response?.data?.user_info?.public_id || response?.user_info?.public_id;
      if (uid) uploadAfterCreate(uid, 'Student');
      navigation.goBack();
    },
    onCreateError: err => showSaveError(err, 'Failed to create student.'),
  });

  const handleSubmit = useCallback(() => {
    if (!validateAll(studentGenderError(form))) return;
    submitCreate(buildStudentPayload({ ...form }, quickAdd));
  }, [form, quickAdd, validateAll, submitCreate]);

  const classSelected = !!form.class_id;

  return (
    <StudentFormBase
      title="Add New Student"
      subtitle="Enroll a new student"
      submitLabel="Create Student"
      submitting={createMutation.isPending || isCheckingPhoto}
      form={form}
      errors={entity.errors}
      apiError={entity.apiError}
      onDismissError={() => entity.setApiError(null)}
      classOptions={classOptions}
      bloodGroupOpts={bloodGroupOpts}
      relationOpts={relationOpts}
      updateField={entity.updateField}
      blurValidate={entity.blurValidate}
      onSubmit={handleSubmit}
      quickAdd={quickAdd}
      onQuickAddChange={setQuickAdd}
      classEditable
      fieldsEditable={classSelected}
      addressExpanded={addressExpanded}
      onToggleAddress={() => setAddressExpanded(v => !v)}
      prevSchoolExpanded={prevSchoolExpanded}
      onTogglePrevSchool={() => setPrevSchoolExpanded(v => !v)}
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
      bannersSlot={
        isTeacher ? (
          <>
            <Animated.View entering={FadeInDown.delay(60)}>
              <View style={st.infoBanner}>
                <Text style={st.infoBannerText}>
                  ℹ️ You can add students only for classes where you are
                  assigned as the class teacher.
                </Text>
              </View>
            </Animated.View>
            {classOptions.length === 0 && (
              <Animated.View entering={FadeInDown.delay(60)}>
                <View style={st.warningBanner}>
                  <Text style={st.warningBannerText}>
                    ⚠️ You are not assigned as a class teacher for any class.
                    Please contact your administrator to be assigned as a class
                    teacher before adding students.
                  </Text>
                </View>
              </Animated.View>
            )}
          </>
        ) : null
      }
      classHintSlot={
        !classSelected ? (
          <View style={st.hint}>
            <Text style={st.hintText}>
              ⚠️ Please select a class to continue filling the student
              information.
            </Text>
          </View>
        ) : null
      }
    >
      {duplicateModal}
    </StudentFormBase>
  );
}

const st = StyleSheet.create({
  infoBanner: {
    backgroundColor: '#dbeafe',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#93c5fd',
  },
  infoBannerText: { fontSize: 13, color: '#1e40af', lineHeight: 18 },
  warningBanner: {
    backgroundColor: '#fef2f2',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  warningBannerText: { fontSize: 13, color: '#b91c1c', lineHeight: 18 },
  hint: {
    backgroundColor: '#fffbeb',
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  hintText: { fontSize: 13, color: '#92400e' },
});
