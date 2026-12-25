/**
 * Create Homework Screen
 * Form to create new homework with class/subject pre-selection from route params.
 */

import {
  Colors,
  getRoleGradient,
  HOMEWORK_STATUS_OPTIONS,
  getSubjectColor,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, BookOpen, AlertCircle } from 'lucide-react-native';
import { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormDatePicker, FormAttachmentPicker } from '@/components/forms';
import { LinearGradient } from '@/lib/linear-gradient';
import type { SharedStackNavigation } from '@/navigation/types';
import { headerStyles, layoutStyles } from '@/styles';

import {
  HomeworkDetailsFields,
  HomeworkDueTimeField,
  HomeworkOptionsFields,
  HomeworkStatusField,
  HomeworkSubmitFooter,
} from './homework-form-fields';
import { styles } from './homework-form-styles';
import {
  getTodayDate,
  useCreateHomeworkForm,
} from './use-create-homework-form';

const adminGradient = getRoleGradient('admin');
const CREATE_STATUS_OPTIONS = HOMEWORK_STATUS_OPTIONS.slice(0, 2);

export default function CreateHomeworkScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const form = useCreateHomeworkForm();

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const {
    selectedClass,
    selectedSubject,
    setSelectedSubject,
    title,
    setTitle,
    description,
    setDescription,
    instructions,
    setInstructions,
    assignedDate,
    setAssignedDate,
    dueDate,
    setDueDate,
    dueTime,
    setDueTime,
    priority,
    setPriority,
    submissionType,
    setSubmissionType,
    chapter,
    setChapter,
    referenceLink,
    setReferenceLink,
    status,
    setStatus,
    attachments,
    setAttachments,
    isUploading,
    classesLoading,
    selectedClassData,
    availableSubjects,
    selectedSubjectData,
    canCreate,
    errors,
    clearFieldError,
    isPending,
    handleSubmit,
  } = form;

  return (
    <View style={layoutStyles.container}>
      <LinearGradient colors={adminGradient} style={headerStyles.header}>
        <Animated.View
          entering={FadeIn.delay(100)}
          style={headerStyles.circle1}
          pointerEvents="none"
        />
        <Animated.View
          entering={FadeIn.delay(200)}
          style={headerStyles.circle2}
          pointerEvents="none"
        />
        <View style={headerStyles.content}>
          <View style={headerStyles.topRow}>
            <TouchableOpacity style={headerStyles.backBtn} onPress={handleBack}>
              <ChevronLeft size={24} color="#fff" />
            </TouchableOpacity>
            <View style={headerStyles.titleContainer}>
              <Text style={headerStyles.title}>Create Homework</Text>
              <Text style={headerStyles.subtitle}>
                {selectedSubjectData
                  ? `${selectedClassData?.name} - ${selectedSubjectData.subject_name}`
                  : selectedClassData?.name || 'New assignment'}
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <KeyboardAwareScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        enableOnAndroid
        extraScrollHeight={120}
        keyboardShouldPersistTaps="handled"
      >
        {/* Class Display (Readonly) */}
        <Animated.View entering={FadeInDown.delay(100)} style={styles.section}>
          <Text style={styles.sectionTitle}>Class</Text>
          {classesLoading && (
            <ActivityIndicator size="small" color={Colors.primary[500]} />
          )}
          {!classesLoading && selectedClassData && (
            <View style={styles.readonlyField}>
              <BookOpen size={18} color={Colors.primary[500]} />
              <Text style={styles.readonlyText}>{selectedClassData.name}</Text>
              {!!selectedClassData.is_class_teacher && (
                <View style={styles.ctBadge}>
                  <Text style={styles.ctText}>Class Teacher</Text>
                </View>
              )}
            </View>
          )}
          {!classesLoading && !selectedClassData && (
            <View style={styles.errorField}>
              <AlertCircle size={18} color="#dc2626" />
              <Text style={styles.errorFieldText}>
                No class selected. Please go back and try again.
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Subject Selection */}
        {selectedClass && availableSubjects.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(150)}
            style={styles.section}
          >
            <Text
              style={[
                styles.sectionTitle,
                !!errors.subject && styles.sectionTitleError,
              ]}
            >
              Select Subject *
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipContainer}
            >
              {availableSubjects.map(subject => {
                const subjectColor = getSubjectColor(subject.subject_name);
                const isSelected = selectedSubject === subject.public_id;
                return (
                  <TouchableOpacity
                    key={subject.public_id}
                    style={[
                      styles.chip,
                      !!errors.subject && styles.chipError,
                      isSelected && [
                        styles.chipSelected,
                        { backgroundColor: subjectColor.hex },
                      ],
                    ]}
                    onPress={() => {
                      setSelectedSubject(subject.public_id);
                      clearFieldError('subject');
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        isSelected && styles.chipTextSelected,
                      ]}
                    >
                      {subject.subject_name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {!!errors.subject && (
              <View style={styles.errorRow}>
                <AlertCircle size={13} color="#ef4444" />
                <Text style={styles.fieldErrorText}>{errors.subject}</Text>
              </View>
            )}
          </Animated.View>
        )}

        <HomeworkDetailsFields
          delay={175}
          chapter={chapter}
          onChapterChange={setChapter}
          title={title}
          onTitleChange={text => {
            setTitle(text);
            clearFieldError('title');
          }}
          titleError={errors.title}
          description={description}
          onDescriptionChange={setDescription}
          instructions={instructions}
          onInstructionsChange={setInstructions}
        />

        {/* Dates */}
        <Animated.View entering={FadeInDown.delay(350)} style={styles.section}>
          <Text style={styles.sectionTitle}>Schedule</Text>
          <View style={styles.dateRow}>
            <View style={styles.flex1}>
              <FormDatePicker
                label="Assigned Date"
                value={assignedDate}
                onChange={v => {
                  setAssignedDate(v);
                  clearFieldError('assigned_date');
                }}
                minDate={getTodayDate()}
                error={errors.assigned_date}
              />
            </View>
            <View style={styles.flex1}>
              <FormDatePicker
                label="Due Date"
                value={dueDate}
                onChange={v => {
                  setDueDate(v);
                  clearFieldError('dueDate');
                }}
                minDate={assignedDate || getTodayDate()}
                error={errors.dueDate}
              />
            </View>
          </View>
          <HomeworkDueTimeField value={dueTime} onChange={setDueTime} />
        </Animated.View>

        <HomeworkOptionsFields
          delay={400}
          priority={priority}
          onPriorityChange={setPriority}
          submissionType={submissionType}
          onSubmissionTypeChange={setSubmissionType}
          referenceLink={referenceLink}
          onReferenceLinkChange={text => {
            setReferenceLink(text);
            clearFieldError('reference_link');
          }}
          referenceLinkError={errors.reference_link}
        />

        {/* Attachments */}
        <Animated.View entering={FadeInDown.delay(530)} style={styles.section}>
          <FormAttachmentPicker
            files={attachments}
            onChange={setAttachments}
            maxFiles={5}
            label="Attachments"
            buttonText="Add Attachment"
            hint="Supported: Images, PDF, Word documents (Max 5MB each)"
          />
        </Animated.View>

        <HomeworkStatusField
          delay={560}
          value={status}
          onChange={setStatus}
          options={CREATE_STATUS_OPTIONS}
        />

        <View style={styles.bottomSpacer} />

        <HomeworkSubmitFooter
          bottomInset={insets.bottom}
          canSubmit={canCreate}
          isPending={isPending}
          isUploading={isUploading}
          onPress={handleSubmit}
          label="Create Homework"
          pendingLabel="Creating..."
          fileCount={attachments.length}
          fileWord="files"
        />
      </KeyboardAwareScrollView>
    </View>
  );
}
