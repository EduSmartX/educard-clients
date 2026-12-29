import { useState } from 'react';
import { QUERY_KEYS, QueryKeys } from '@/constants';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useCriticalOperation } from '@/providers/critical-operation-provider';
import { showErrorToast } from '@/lib/utils/mutation-utils';
import {
  bulkSaveAllMarks,
  publishAllMarksForClassSession,
  unpublishAllMarksForClassSession,
  type MarksOverviewSubject,
} from '../api/exams-api';
import { buildBulkSavePayload, type StudentMarkEntry } from '../utils/marks-overview-helpers';

interface MarksOverviewActionsInput {
  sessionId: string;
  classId: string;
  studentMarks: StudentMarkEntry[];
  completedSubjects: MarksOverviewSubject[];
  completionPercent: number;
  hasPublishedCompleted: boolean;
  hasUnpublishedCompleted: boolean;
  setPublishedStateOverride: (value: boolean | null) => void;
}

/**
 * Save, save & publish, publish-only and unpublish for one session and class, with
 * their busy flags and confirmation dialog state.
 */
export function useMarksOverviewActions({
  sessionId,
  classId,
  studentMarks,
  completedSubjects,
  completionPercent,
  hasPublishedCompleted,
  hasUnpublishedCompleted,
  setPublishedStateOverride,
}: MarksOverviewActionsInput) {
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublishingOnly, setIsPublishingOnly] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [showUnpublishConfirm, setShowUnpublishConfirm] = useState(false);
  const { beginCriticalOperation, endCriticalOperation } = useCriticalOperation();
  const queryClient = useQueryClient();

  const hasSelection = () => {
    if (!sessionId || !classId || completedSubjects.length === 0) {
      toast.error('Please select a session and class first');
      return false;
    }
    return true;
  };

  const isFullyEntered = () => {
    if (completionPercent < 100) {
      toast.error(
        `Cannot publish: Only ${completionPercent}% of marks are entered. Please enter marks for all students before publishing.`
      );
      return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!hasSelection()) {
      return;
    }

    const studentsPayload = buildBulkSavePayload(studentMarks, completedSubjects);
    if (studentsPayload.length === 0) {
      toast.warning('No marks to save');
      return;
    }

    setIsSaving(true);
    beginCriticalOperation({
      title: 'Saving marks',
      description: 'Please keep this page open until the marks save completes.',
    });
    try {
      const result = await bulkSaveAllMarks({
        session_id: sessionId,
        class_id: classId,
        students: studentsPayload,
      });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exams.marksOverviewAll });
      toast.success(result.message || `Marks saved for ${result.data.count} student(s)`);
    } catch (error) {
      showErrorToast(error, 'Failed to save marks');
    } finally {
      setIsSaving(false);
      endCriticalOperation();
    }
  };

  const handleSaveAndPublish = async () => {
    if (!hasSelection() || !isFullyEntered()) {
      return;
    }

    const studentsPayload = buildBulkSavePayload(studentMarks, completedSubjects);
    if (studentsPayload.length === 0) {
      toast.warning('No marks to save');
      return;
    }

    setIsPublishing(true);
    beginCriticalOperation({
      title: 'Saving and publishing marks',
      description: 'Please keep this page open until the publish completes.',
    });
    try {
      const result = await bulkSaveAllMarks({
        session_id: sessionId,
        class_id: classId,
        students: studentsPayload,
        publish_after_save: true,
      });
      setPublishedStateOverride(true);

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exams.marksOverviewAll });
      queryClient.invalidateQueries({ queryKey: QueryKeys.EXAMS.EXAMS.ALL });
      const summary = result.data;
      const published = summary.published_exams_count ?? 0;
      const alreadyPublished = summary.already_published_count ?? 0;
      const skipped = summary.skipped_count ?? 0;
      toast.success(
        `Marks saved. Published ${published} exam(s), ${alreadyPublished} already published, ${skipped} skipped.`
      );
    } catch (error) {
      showErrorToast(error, 'Failed to save and publish. Please try again.');
    } finally {
      setIsPublishing(false);
      endCriticalOperation();
    }
  };

  const handlePublishOnly = async () => {
    if (!hasSelection() || !isFullyEntered()) {
      return;
    }

    if (!hasUnpublishedCompleted) {
      toast.success('All completed exams are already published.');
      return;
    }

    setIsPublishingOnly(true);
    beginCriticalOperation({
      title: 'Publishing marks',
      description: 'Please keep this page open until the publish completes.',
    });
    try {
      const result = await publishAllMarksForClassSession({
        session_id: sessionId,
        class_id: classId,
      });
      setPublishedStateOverride(true);
      const publishedCount = result.data.published_exams_count ?? 0;
      const alreadyPublishedCount = result.data.already_published_count ?? 0;
      const skippedCount = result.data.skipped_count ?? 0;

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exams.marksOverviewAll });
      queryClient.invalidateQueries({ queryKey: QueryKeys.EXAMS.EXAMS.ALL });
      toast.success(
        `Published ${publishedCount} exam(s). ${alreadyPublishedCount} already published, ${skippedCount} skipped.`
      );
      setShowPublishConfirm(false);
    } catch (error) {
      showErrorToast(error, 'Failed to publish marks. Please try again.');
    } finally {
      setIsPublishingOnly(false);
      endCriticalOperation();
    }
  };

  const handleUnpublish = async () => {
    if (!hasSelection()) {
      return;
    }

    if (!hasPublishedCompleted) {
      toast.success('No published exams found to unpublish.');
      return;
    }

    setIsUnpublishing(true);
    beginCriticalOperation({
      title: 'Unpublishing marks',
      description: 'Please keep this page open until the unpublish completes.',
    });
    try {
      const result = await unpublishAllMarksForClassSession({
        session_id: sessionId,
        class_id: classId,
      });
      setPublishedStateOverride(false);
      const unpublishedCount = result.data.unpublished_exams_count ?? 0;

      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.exams.marksOverviewAll });
      queryClient.invalidateQueries({ queryKey: QueryKeys.EXAMS.EXAMS.ALL });
      toast.success(`Unpublished ${unpublishedCount} exam(s) successfully.`);
      setShowUnpublishConfirm(false);
    } catch (error) {
      showErrorToast(error, 'Failed to unpublish one or more exams. Please try again.');
    } finally {
      setIsUnpublishing(false);
      endCriticalOperation();
    }
  };

  return {
    isSaving,
    isPublishing,
    isPublishingOnly,
    isUnpublishing,
    isBusy: isSaving || isPublishing || isPublishingOnly || isUnpublishing,
    showPublishConfirm,
    setShowPublishConfirm,
    showUnpublishConfirm,
    setShowUnpublishConfirm,
    handleSave,
    handleSaveAndPublish,
    handlePublishOnly,
    handleUnpublish,
  };
}

export type MarksOverviewActions = ReturnType<typeof useMarksOverviewActions>;
