/**
 * Edit Homework Screen
 * Form to edit existing homework.
 */

import {
  Colors,
  getRoleGradient,
  HOMEWORK_STATUS,
  HOMEWORK_PRIORITY,
  SUBMISSION_TYPE,
  HOMEWORK_STATUS_OPTIONS,
  extractApiError,
  getFieldErrors,
  DateFormats,
  formatDate,
  toApiDate,
  USER_ROLES,
} from '@educard/shared';
import type {
  HomeworkUpdatePayload,
  HomeworkStatus,
  HomeworkPriority,
  SubmissionType,
} from '@educard/shared';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ChevronLeft, BookOpen, AlertCircle } from 'lucide-react-native';
import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { KeyboardAwareScrollView } from '@/lib/keyboard-aware-scroll-view';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttachmentViewer } from '@/components/attachments';
import {
  FormDatePicker,
  FormAttachmentPicker,
  type SelectedFile,
} from '@/components/forms';
import {
  useHomeworkDetail,
  useUpdateHomework,
  useUploadHomeworkAttachment,
} from '@/features/homework';
import { useAuthStore } from '@/lib/auth-store';
import { LinearGradient } from '@/lib/linear-gradient';
import { useToast } from '@/lib/toast-context';
import type {
  SharedStackNavigation,
  SharedStackParamList,
} from '@/navigation/types';
import { headerStyles, layoutStyles } from '@/styles';

import {
  HomeworkDetailsFields,
  HomeworkDueTimeField,
  HomeworkOptionsFields,
  HomeworkStatusField,
  HomeworkSubmitFooter,
} from './homework-form-fields';
import { styles } from './homework-form-styles';

const adminGradient = getRoleGradient('admin');

export default function EditHomeworkScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<SharedStackParamList, 'HomeworkEdit'>>();
  const { showToast } = useToast();
  const { id } = route.params;

  const user = useAuthStore(state => state.user);

  const handleBack = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
  }, [navigation]);

  const { data: homework, isLoading: loadingHomework } = useHomeworkDetail(
    id ?? '',
  );
  const updateMutation = useUpdateHomework();
  const uploadMutation = useUploadHomeworkAttachment();

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('17:00');
  const [priority, setPriority] = useState<string>(HOMEWORK_PRIORITY.MEDIUM);
  const [submissionType, setSubmissionType] = useState<string>(
    SUBMISSION_TYPE.OFFLINE,
  );
  const [chapter, setChapter] = useState('');
  const [referenceLink, setReferenceLink] = useState('');
  const [status, setStatus] = useState<string>(HOMEWORK_STATUS.PUBLISHED);
  const [attachments, setAttachments] = useState<SelectedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Initialize form from homework data
  useEffect(() => {
    if (homework && !initialized) {
      setTitle(homework.title || '');
      setDescription(homework.description || '');
      setInstructions(homework.instructions || '');

      if (homework.due_datetime) {
        const dueDateTime = new Date(homework.due_datetime);
        setDueDate(toApiDate(dueDateTime));
        setDueTime(formatDate(dueDateTime, DateFormats.TIME_24));
      }

      setPriority(homework.priority || HOMEWORK_PRIORITY.MEDIUM);
      setSubmissionType(homework.submission_type || SUBMISSION_TYPE.OFFLINE);
      setReferenceLink(homework.reference_link || '');
      setChapter(homework.chapter || '');
      setStatus(homework.status || HOMEWORK_STATUS.PUBLISHED);
      setInitialized(true);
    }
  }, [homework, initialized]);

  const isAdmin = user?.role?.toLowerCase() === USER_ROLES.ADMIN;
  const isTeacher = user?.role?.toLowerCase() === USER_ROLES.TEACHER;

  const canEdit = useMemo(() => {
    if (!homework || !user) return false;
    if (isAdmin) return true;
    if (isTeacher) return true;
    return false;
  }, [homework, user, isAdmin, isTeacher]);

  const canSave = useMemo(() => {
    if (!canEdit) return false;
    if (!title.trim()) return false;
    return true;
  }, [canEdit, title]);

  const uploadAttachments = async (homeworkId: string) => {
    if (attachments.length === 0) return;

    setIsUploading(true);
    try {
      for (const file of attachments) {
        const formData = new FormData();
        formData.append('file', {
          uri: file.uri,
          name: file.name,
          type: file.type,
        } as unknown as Blob);

        await uploadMutation.mutateAsync({ publicId: homeworkId, formData }); // NOSONAR - uploads must stay ordered and stop on first failure
      }
    } catch {
      Alert.alert(
        'Warning',
        'Homework updated but some attachments failed to upload',
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = () => {
    if (!canSave || !homework) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    const dueDateTime = `${dueDate}T${dueTime}:00`;

    const payload: HomeworkUpdatePayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      instructions: instructions.trim() || undefined,
      due_datetime: dueDateTime,
      status: status as HomeworkStatus,
      priority: priority as HomeworkPriority,
      submission_type: submissionType as SubmissionType,
      reference_link: referenceLink.trim() || undefined,
      chapter: chapter.trim() || undefined,
    };

    updateMutation.mutate(
      { publicId: homework.public_id, data: payload },
      {
        onSuccess: () => {
          if (attachments.length > 0) {
            void uploadAttachments(homework.public_id);
          }
          showToast({
            type: 'success',
            title: 'Success',
            message: 'Homework updated successfully',
          });
          handleBack();
        },
        onError: (error: unknown) => {
          const fieldErrors = getFieldErrors(error);
          if (Object.keys(fieldErrors).length > 0) {
            const firstField = Object.keys(fieldErrors)[0];
            const message = fieldErrors[firstField];
            showToast({
              type: 'error',
              title: 'Validation Error',
              message: `${firstField.replaceAll('_', ' ')}: ${message}`,
            });
            return;
          }
          const message = extractApiError(error, 'Failed to update homework');
          showToast({ type: 'error', title: 'Error', message });
        },
      },
    );
  };

  if (loadingHomework) {
    return (
      <View style={[layoutStyles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={Colors.primary[500]} />
      </View>
    );
  }

  if (!homework) {
    return (
      <View style={[layoutStyles.container, styles.centerContent]}>
        <AlertCircle size={48} color={Colors.gray[300]} />
        <Text style={styles.notFoundText}>Homework not found</Text>
        <TouchableOpacity style={styles.goBackBtn} onPress={handleBack}>
          <Text style={styles.goBackBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!canEdit) {
    return (
      <View style={[layoutStyles.container, styles.centerContent]}>
        <AlertCircle size={48} color={Colors.gray[300]} />
        <Text style={styles.notFoundText}>
          You don&apos;t have permission to edit this homework
        </Text>
        <TouchableOpacity style={styles.goBackBtn} onPress={handleBack}>
          <Text style={styles.goBackBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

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
              <Text style={headerStyles.title}>Edit Homework</Text>
              <Text style={headerStyles.subtitle}>
                {homework.class_name} • {homework.subject_name}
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
        {/* Class & Subject Display (Readonly) */}
        <Animated.View entering={FadeInDown.delay(100)} style={styles.section}>
          <Text style={styles.sectionTitle}>Class & Subject</Text>
          <View style={styles.readonlyField}>
            <BookOpen size={18} color={Colors.primary[500]} />
            <Text style={styles.readonlyText}>
              {homework.class_name} - {homework.subject_name}
            </Text>
          </View>
        </Animated.View>

        <HomeworkDetailsFields
          delay={125}
          chapter={chapter}
          onChapterChange={setChapter}
          title={title}
          onTitleChange={setTitle}
          description={description}
          onDescriptionChange={setDescription}
          instructions={instructions}
          onInstructionsChange={setInstructions}
        />

        {/* Dates */}
        <Animated.View entering={FadeInDown.delay(300)} style={styles.section}>
          <Text style={styles.sectionTitle}>Schedule</Text>
          <View style={styles.dateRow}>
            <View style={styles.flex1}>
              <Text style={styles.inputLabel}>Assigned Date</Text>
              <View style={styles.readonlyField}>
                <Text style={styles.readonlyText}>
                  {homework.assigned_date}
                </Text>
              </View>
            </View>
            <View style={styles.flex1}>
              <FormDatePicker
                label="Due Date"
                value={dueDate}
                onChange={setDueDate}
              />
            </View>
          </View>
          <HomeworkDueTimeField value={dueTime} onChange={setDueTime} />
        </Animated.View>

        <HomeworkOptionsFields
          delay={350}
          priority={priority}
          onPriorityChange={setPriority}
          submissionType={submissionType}
          onSubmissionTypeChange={setSubmissionType}
          referenceLink={referenceLink}
          onReferenceLinkChange={setReferenceLink}
        />

        {/* Existing Attachments Info */}
        {homework.attachments && homework.attachments.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(480)}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>
              Existing Attachments ({homework.attachments.length})
            </Text>
            <View style={styles.existingAttachments}>
              {homework.attachments.map((att, idx) => (
                <AttachmentViewer
                  key={att.public_id || att.file_name || `att-${idx}`}
                  url={att.url}
                  fileName={att.file_name}
                />
              ))}
            </View>
          </Animated.View>
        )}

        {/* New Attachments */}
        <Animated.View entering={FadeInDown.delay(500)} style={styles.section}>
          <FormAttachmentPicker
            files={attachments}
            onChange={setAttachments}
            maxFiles={5}
            label="Add New Attachments"
            buttonText="Add Attachment"
            hint="Supported: Images, PDF, Word documents (Max 5MB each)"
          />
        </Animated.View>

        <HomeworkStatusField
          delay={530}
          value={status}
          onChange={setStatus}
          options={HOMEWORK_STATUS_OPTIONS}
        />

        <View style={styles.bottomSpacer} />

        <HomeworkSubmitFooter
          bottomInset={insets.bottom}
          canSubmit={canSave}
          isPending={updateMutation.isPending}
          isUploading={isUploading}
          onPress={handleSubmit}
          label="Save Changes"
          pendingLabel="Saving..."
          fileCount={attachments.length}
          fileWord="new files"
        />
      </KeyboardAwareScrollView>
    </View>
  );
}
