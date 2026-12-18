/**
 * Marks Overview Page
 * Colorful, visual marks entry interface with subject color coding
 *
 * Features:
 * - Session and Class dropdown filters
 * - Tabular format with color-coded subjects
 * - Student photos (with gender-based fallback), roll numbers
 * - Loads existing marks from backend
 * - Easy marks entry per subject
 * - Keyboard navigation (Arrow keys, Tab, Enter)
 */

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { formatDate } from '@educard/shared';
import {
  Save,
  AlertCircle,
  BookOpen,
  Users,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Upload,
  Undo2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PageHeader, StudentAvatar, WarningConfirmationDialog } from '@/components/common';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useExamSessions, useMarksOverview } from '../hooks/use-exams';
import { useClasses } from '@/features/classes/hooks/use-classes';
import {
  bulkSaveAllMarks,
  publishAllMarksForClassSession,
  unpublishAllMarksForClassSession,
} from '../api/exams-api';
import {
  buildStudentMarkEntries,
  buildBulkSavePayload,
  normalizeMarksInput,
} from '../utils/marks-overview-helpers';
import { useQueryClient } from '@tanstack/react-query';
import { useGridKeyboardNavigation } from '@/hooks/use-grid-keyboard-navigation';
import { toast } from 'sonner';
import { useCriticalOperation } from '@/providers/critical-operation-provider';

// Subject color schemes (same as exam overview)
const SUBJECT_COLORS = [
  { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200', header: 'bg-blue-200' },
  {
    bg: 'bg-purple-100',
    text: 'text-purple-800',
    border: 'border-purple-200',
    header: 'bg-purple-200',
  },
  {
    bg: 'bg-green-100',
    text: 'text-green-800',
    border: 'border-green-200',
    header: 'bg-green-200',
  },
  {
    bg: 'bg-yellow-100',
    text: 'text-yellow-800',
    border: 'border-yellow-200',
    header: 'bg-yellow-200',
  },
  { bg: 'bg-pink-100', text: 'text-pink-800', border: 'border-pink-200', header: 'bg-pink-200' },
  {
    bg: 'bg-indigo-100',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
    header: 'bg-indigo-200',
  },
  {
    bg: 'bg-orange-100',
    text: 'text-orange-800',
    border: 'border-orange-200',
    header: 'bg-orange-200',
  },
  { bg: 'bg-teal-100', text: 'text-teal-800', border: 'border-teal-200', header: 'bg-teal-200' },
];

interface StudentMarkEntry {
  studentId: string;
  rollNumber: string;
  name: string;
  photo?: string;
  gender?: string;
  marks: Record<string, string>; // examId -> marks value (string for input)
}

function getMarkInputStyle({
  editable,
  isAbsent,
  isPassing,
  isFailing,
}: {
  editable: boolean;
  isAbsent: boolean;
  isPassing: boolean;
  isFailing: boolean;
}): string {
  if (!editable) {
    return 'cursor-not-allowed border-gray-300 bg-gray-100 text-gray-500';
  }
  if (isAbsent) {
    return 'border-gray-400 bg-gray-200 text-gray-600';
  }
  if (isPassing) {
    return 'border-green-400 bg-green-100 text-green-800';
  }
  if (isFailing) {
    return 'border-red-400 bg-red-100 text-red-800';
  }
  return 'bg-white';
}

/** Get a color for a subject name */
function getSubjectColor(subjectName: string) {
  const hash = subjectName.split('').reduce((acc, char) => acc + (char.codePointAt(0) ?? 0), 0);
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

/** Footer colours and hint for locked (published) vs editable marks. */
const MARKS_STATUS_TONE = {
  locked: {
    container: 'border-blue-300 bg-blue-50',
    icon: 'text-blue-600',
    headline: 'text-blue-800',
    detail: 'text-blue-600',
    detailText: 'Marks are locked. Unpublish to make changes.',
  },
  open: {
    container: 'border-green-300 bg-green-50',
    icon: 'text-green-600',
    headline: 'text-green-800',
    detail: 'text-green-600',
    detailText: 'Save marks to preserve your entries. Save & Publish to finalize results.',
  },
};

interface CompletedSubjectRef {
  exam_public_id: string;
  max_marks: number;
}

/** A numeric mark ('AB' and blanks are not numbers). */
function isEnteredMark(value: string | undefined): value is string {
  return !!value && !Number.isNaN(Number.parseFloat(value));
}

/** How many of the student x subject cells have a value. */
function computeCompletionStats(
  studentMarks: StudentMarkEntry[],
  completedSubjects: CompletedSubjectRef[]
) {
  const totalStudents = studentMarks.length;
  const totalExams = completedSubjects.length;
  let filledCount = 0;
  let totalCells = 0;

  studentMarks.forEach((student) => {
    completedSubjects.forEach((subject) => {
      totalCells++;
      if (student.marks[subject.exam_public_id]) {
        filledCount++;
      }
    });
  });

  const completionPercent = totalCells > 0 ? Math.round((filledCount / totalCells) * 100) : 0;

  return { totalStudents, totalExams, filledCount, totalCells, completionPercent };
}

/** Absent / entered counts and the average mark, per exam. */
function computeSubjectStats(
  studentMarks: StudentMarkEntry[],
  completedSubjects: CompletedSubjectRef[]
) {
  const statsMap: Record<string, { absent: number; entered: number; total: number; avg: number }> =
    {};
  completedSubjects.forEach((subject) => {
    let absent = 0;
    let entered = 0;
    let sum = 0;
    studentMarks.forEach((student) => {
      const val = student.marks[subject.exam_public_id];
      if (val === 'AB') {
        absent++;
      } else if (isEnteredMark(val)) {
        entered++;
        sum += Number.parseFloat(val);
      }
    });
    statsMap[subject.exam_public_id] = {
      absent,
      entered,
      total: studentMarks.length,
      avg: entered > 0 ? Math.round((sum / entered) * 100) / 100 : 0,
    };
  });
  return statsMap;
}

/** Total, maximum and percentage across the entered marks, per student. */
function computeStudentTotals(
  studentMarks: StudentMarkEntry[],
  completedSubjects: CompletedSubjectRef[]
) {
  const totalsMap: Record<
    string,
    {
      total: number;
      maxTotal: number;
      percentage: number;
      subjectsAttempted: number;
      absent: number;
    }
  > = {};
  studentMarks.forEach((student) => {
    let total = 0;
    let maxTotal = 0;
    let attempted = 0;
    let absentCount = 0;
    completedSubjects.forEach((subject) => {
      const val = student.marks[subject.exam_public_id];
      if (val === 'AB') {
        absentCount++;
      } else if (isEnteredMark(val)) {
        total += Number.parseFloat(val);
        maxTotal += subject.max_marks;
        attempted++;
      }
    });
    totalsMap[student.studentId] = {
      total,
      maxTotal,
      percentage: maxTotal > 0 ? Math.round((total / maxTotal) * 10000) / 100 : 0,
      subjectsAttempted: attempted,
      absent: absentCount,
    };
  });
  return totalsMap;
}

interface MarksEditPermissions {
  is_admin: boolean;
  is_class_teacher: boolean;
  /** null = all subjects, [] = view-only */
  editable_subject_ids: string[] | null;
}

/** Whether these permissions allow editing marks for the subject (no permissions = editable). */
function canEditSubjectMarks(
  permissions: MarksEditPermissions | undefined,
  subjectPublicId: string
): boolean {
  if (!permissions) {
    return true;
  }
  if (!permissions.is_admin && !permissions.is_class_teacher) {
    return false;
  }
  if (permissions.editable_subject_ids === null) {
    return true;
  }
  return permissions.editable_subject_ids.includes(subjectPublicId);
}

function getMarksStatusHeadline(isMarksLocked: boolean, completionPercent: number): string {
  if (isMarksLocked) {
    return '🔒 All marks published — unpublish to allow editing';
  }
  if (completionPercent === 100) {
    return 'All marks entered — ready to publish';
  }
  return `${completionPercent}% complete — enter all marks to enable publishing`;
}

export function MarksOverviewPage() {
  // Links (e.g. from global search) can preselect: ?session=<public id>&class=<public id>.
  const [searchParams] = useSearchParams();
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    searchParams.get('session') ?? ''
  );
  const [selectedClassId, setSelectedClassId] = useState<string>(searchParams.get('class') ?? '');
  const [studentMarks, setStudentMarks] = useState<StudentMarkEntry[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPublishingOnly, setIsPublishingOnly] = useState(false);
  const [isUnpublishing, setIsUnpublishing] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [showUnpublishConfirm, setShowUnpublishConfirm] = useState(false);
  const [publishedStateOverride, setPublishedStateOverride] = useState<boolean | null>(null);
  const { beginCriticalOperation, endCriticalOperation } = useCriticalOperation();

  // Fetch sessions and classes (always fetch these)
  const { data: sessionsData } = useExamSessions({ page: 1, page_size: 100 });
  const { data: classesData } = useClasses({ page: 1, page_size: 200 });

  // Fetch marks overview only when both session and class are selected
  const marksOverviewParams =
    selectedSessionId && selectedClassId
      ? { session_id: selectedSessionId, class_id: selectedClassId }
      : null;

  const { data: marksOverviewData, isLoading: isLoadingMarks } =
    useMarksOverview(marksOverviewParams);

  const sessionsList = useMemo(() => sessionsData?.data || [], [sessionsData]);
  const classesList = useMemo(() => classesData?.data || [], [classesData]);

  // Extract data from marks overview response
  const marksOverview = marksOverviewData?.data;
  const subjects = useMemo(() => marksOverview?.subjects || [], [marksOverview]);
  const completedSubjects = useMemo(
    () => subjects.filter((subject) => subject.status === 'completed'),
    [subjects]
  );
  const permissions = marksOverview?.permissions;
  const canManagePublish = useMemo(
    () => !!permissions && (permissions.is_admin || permissions.is_class_teacher),
    [permissions]
  );
  const hasPublishedCompleted = useMemo(
    () => completedSubjects.some((subject) => subject.is_marks_published),
    [completedSubjects]
  );
  const hasUnpublishedCompleted = useMemo(
    () => completedSubjects.some((subject) => !subject.is_marks_published),
    [completedSubjects]
  );
  const effectiveHasPublishedCompleted =
    publishedStateOverride === null ? hasPublishedCompleted : publishedStateOverride;
  const effectiveHasUnpublishedCompleted =
    publishedStateOverride === null ? hasUnpublishedCompleted : !publishedStateOverride;
  const isMarksLocked =
    publishedStateOverride === true ||
    (publishedStateOverride === null && hasPublishedCompleted && !hasUnpublishedCompleted);

  // Helper to check if a subject is editable
  const isSubjectEditable = (subjectPublicId: string): boolean =>
    canEditSubjectMarks(permissions, subjectPublicId);

  // Check if user can edit ANY marks
  const canEditAny = useMemo(
    () => !permissions || permissions.is_admin || permissions.is_class_teacher,
    [permissions]
  );

  // Keyboard navigation for the marks grid
  const { containerRef, handleKeyDown } = useGridKeyboardNavigation({
    rows: studentMarks.length,
    cols: completedSubjects.length,
    wrap: false,
  });

  // Initialize/update student marks when marks overview data changes
  useEffect(() => {
    if (marksOverview?.students && completedSubjects.length > 0) {
      setStudentMarks(buildStudentMarkEntries(marksOverview.students));
    } else {
      setStudentMarks([]);
    }
  }, [marksOverview, completedSubjects]);

  // Handle marks change
  const handleMarksChange = (
    studentId: string,
    examId: string,
    value: string,
    maxMarks: number
  ) => {
    const result = normalizeMarksInput(value, maxMarks);
    if (result === null) {
      toast.error(`Marks must be between 0 and ${maxMarks}`);
      return;
    }

    setStudentMarks((prev) =>
      prev.map((student) =>
        student.studentId === studentId
          ? { ...student, marks: { ...student.marks, [examId]: result.normalized } }
          : student
      )
    );
  };

  // Handle save - calls bulk save all API (single call for all data)
  const queryClient = useQueryClient();

  const handleSave = async () => {
    if (!selectedSessionId || !selectedClassId || completedSubjects.length === 0) {
      toast.error('Please select a session and class first');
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
        session_id: selectedSessionId,
        class_id: selectedClassId,
        students: studentsPayload,
      });
      queryClient.invalidateQueries({ queryKey: ['marks-overview'] });
      toast.success(result.message || `Marks saved for ${result.data.count} student(s)`);
    } catch {
      toast.error('Failed to save marks');
    } finally {
      setIsSaving(false);
      endCriticalOperation();
    }
  };

  const handleSaveAndPublish = async () => {
    if (!selectedSessionId || !selectedClassId || completedSubjects.length === 0) {
      toast.error('Please select a session and class first');
      return;
    }

    if (stats.completionPercent < 100) {
      toast.error(
        `Cannot publish: Only ${stats.completionPercent}% of marks are entered. Please enter marks for all students before publishing.`
      );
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
        session_id: selectedSessionId,
        class_id: selectedClassId,
        students: studentsPayload,
        publish_after_save: true,
      });
      setPublishedStateOverride(true);

      queryClient.invalidateQueries({ queryKey: ['marks-overview'] });
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      const summary = result.data;
      const published = summary.published_exams_count ?? 0;
      const alreadyPublished = summary.already_published_count ?? 0;
      const skipped = summary.skipped_count ?? 0;
      toast.success(
        `Marks saved. Published ${published} exam(s), ${alreadyPublished} already published, ${skipped} skipped.`
      );
    } catch {
      toast.error('Failed to save and publish. Please try again.');
    } finally {
      setIsPublishing(false);
      endCriticalOperation();
    }
  };

  const handlePublishOnly = async () => {
    if (!selectedSessionId || !selectedClassId || completedSubjects.length === 0) {
      toast.error('Please select a session and class first');
      return;
    }

    if (stats.completionPercent < 100) {
      toast.error(
        `Cannot publish: Only ${stats.completionPercent}% of marks are entered. Please enter marks for all students before publishing.`
      );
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
        session_id: selectedSessionId,
        class_id: selectedClassId,
      });
      setPublishedStateOverride(true);
      const publishedCount = result.data.published_exams_count ?? 0;
      const alreadyPublishedCount = result.data.already_published_count ?? 0;
      const skippedCount = result.data.skipped_count ?? 0;

      queryClient.invalidateQueries({ queryKey: ['marks-overview'] });
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      toast.success(
        `Published ${publishedCount} exam(s). ${alreadyPublishedCount} already published, ${skippedCount} skipped.`
      );
      setShowPublishConfirm(false);
    } catch {
      toast.error('Failed to publish marks. Please try again.');
    } finally {
      setIsPublishingOnly(false);
      endCriticalOperation();
    }
  };

  const handleUnpublish = async () => {
    if (!selectedSessionId || !selectedClassId || completedSubjects.length === 0) {
      toast.error('Please select a session and class first');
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
        session_id: selectedSessionId,
        class_id: selectedClassId,
      });
      setPublishedStateOverride(false);
      const unpublishedCount = result.data.unpublished_exams_count ?? 0;

      queryClient.invalidateQueries({ queryKey: ['marks-overview'] });
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      toast.success(`Unpublished ${unpublishedCount} exam(s) successfully.`);
      setShowUnpublishConfirm(false);
    } catch {
      toast.error('Failed to unpublish one or more exams. Please try again.');
    } finally {
      setIsUnpublishing(false);
      endCriticalOperation();
    }
  };

  // Calculate statistics
  const stats = useMemo(
    () => computeCompletionStats(studentMarks, completedSubjects),
    [studentMarks, completedSubjects]
  );

  // Per-subject analytics
  const subjectStats = useMemo(
    () => computeSubjectStats(studentMarks, completedSubjects),
    [studentMarks, completedSubjects]
  );

  // Per-student totals
  const studentTotals = useMemo(
    () => computeStudentTotals(studentMarks, completedSubjects),
    [studentMarks, completedSubjects]
  );

  // Get selected session info for display
  const selectedSession = sessionsList.find((s) => s.public_id === selectedSessionId);
  const statusTone = isMarksLocked ? MARKS_STATUS_TONE.locked : MARKS_STATUS_TONE.open;

  return (
    <div className="space-y-6">
      <PageHeader title="Marks Overview" />

      {/* Filters Section */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-lg">Select Session & Class</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Session Filter */}
            <label className="block space-y-2">
              <span className="text-sm font-medium text-gray-700">Exam Session *</span>
              <SearchableSelect
                key={`session-${selectedSessionId || 'empty'}`}
                options={sessionsList.map((session) => ({
                  value: session.public_id,
                  label: `${session.name} (${session.academic_year})`,
                }))}
                value={selectedSessionId}
                onValueChange={(value) => {
                  // A class preselected by a link (no session yet) is kept for the first
                  // session; changing an already chosen session clears it.
                  if (selectedSessionId) {
                    setSelectedClassId('');
                  }
                  setSelectedSessionId(value);
                  setPublishedStateOverride(null);
                }}
                placeholder="Select session"
                searchPlaceholder="Search sessions..."
              />
            </label>

            {/* Class Filter */}
            <label className="block space-y-2">
              <span className="text-sm font-medium text-gray-700">Class *</span>
              <SearchableSelect
                key={`class-${selectedClassId || 'empty'}`}
                options={classesList.map((cls) => ({
                  value: cls.public_id,
                  label: `${cls.class_master?.name || 'Unknown'} - ${cls.name}`,
                }))}
                value={selectedClassId}
                onValueChange={(value) => {
                  setSelectedClassId(value);
                  setPublishedStateOverride(null);
                }}
                disabled={!selectedSessionId}
                placeholder={selectedSessionId ? 'Select class' : 'Select session first'}
                searchPlaceholder="Search classes..."
              />
            </label>
          </div>

          {/* Session Info */}
          {selectedSession && selectedClassId && marksOverview && (
            <div className="from-brand-50 to-brand-100 border-brand-200 rounded-lg border-2 bg-gradient-to-r p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold">{marksOverview.session.name}</h3>
                  <p className="text-sm text-gray-600">{marksOverview.session.session_type}</p>
                  <p className="mt-1 text-sm font-medium text-gray-600">
                    Class: {marksOverview.class_info.class_master_name} -{' '}
                    {marksOverview.class_info.section_name}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="px-3 py-1 text-base">
                    <Users className="mr-1 h-4 w-4" />
                    {stats.totalStudents} Students
                  </Badge>
                  <Badge variant="outline" className="px-3 py-1 text-base">
                    <BookOpen className="mr-1 h-4 w-4" />
                    {stats.totalExams} Exams
                  </Badge>
                  <Badge variant="outline" className="px-3 py-1 text-base">
                    <CheckCircle2 className="mr-1 h-4 w-4" />
                    {stats.completionPercent}% Complete
                  </Badge>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Marks Entry Table */}
      {(!selectedSessionId || !selectedClassId) && (
        <Card>
          <CardContent className="py-20">
            <div className="text-center text-gray-500">
              <AlertCircle className="mx-auto mb-4 h-16 w-16 text-gray-400" />
              <p className="text-lg">Please select both Session and Class to view marks entry</p>
            </div>
          </CardContent>
        </Card>
      )}
      {selectedSessionId && selectedClassId && isLoadingMarks && (
        <Card>
          <CardContent className="py-20">
            <div className="text-center text-gray-500">
              <Loader2 className="text-brand-500 mx-auto mb-4 h-16 w-16 animate-spin" />
              <p className="text-lg">Loading marks data...</p>
            </div>
          </CardContent>
        </Card>
      )}
      {selectedSessionId && selectedClassId && !isLoadingMarks && subjects.length === 0 && (
        <Card>
          <CardContent className="py-20">
            <div className="text-center text-gray-500">
              <BookOpen className="mx-auto mb-4 h-16 w-16 text-gray-400" />
              <p className="text-lg">No exams found for this session and class</p>
            </div>
          </CardContent>
        </Card>
      )}
      {selectedSessionId &&
        selectedClassId &&
        !isLoadingMarks &&
        subjects.length > 0 &&
        completedSubjects.length === 0 && (
          <Card>
            <CardContent className="py-20">
              <div className="text-center text-gray-500">
                <AlertCircle className="mx-auto mb-4 h-16 w-16 text-amber-500" />
                <p className="text-lg font-medium text-gray-700">Exams not yet completed</p>
                <p className="mt-1 text-sm text-gray-500">
                  Marks can be entered from this page only after exams are marked as completed.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      {selectedSessionId &&
        selectedClassId &&
        !isLoadingMarks &&
        completedSubjects.length > 0 &&
        studentMarks.length === 0 && (
          <Card>
            <CardContent className="py-20">
              <div className="text-center text-gray-500">
                <Users className="mx-auto mb-4 h-16 w-16 text-gray-400" />
                <p className="text-lg">No students found in this class</p>
              </div>
            </CardContent>
          </Card>
        )}
      {selectedSessionId &&
        selectedClassId &&
        !isLoadingMarks &&
        completedSubjects.length > 0 &&
        studentMarks.length > 0 && (
          <>
            <Card className="border-2">
              <CardHeader className="from-brand-50 to-brand-100 border-b-2 bg-gradient-to-r">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">Marks Entry</CardTitle>
                    <p className="mt-1 text-xs text-gray-500">
                      {canEditAny
                        ? 'Use Arrow keys, Tab, or Enter to navigate between cells'
                        : 'View only - You can only edit marks for subjects assigned to you'}
                    </p>
                  </div>
                </div>
              </CardHeader>
              {/* View-only banner */}
              {!canEditAny && (
                <div className="flex items-center gap-2 border-b border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    You are not a class teacher or admin, so you cannot edit marks here. To enter
                    marks for your assigned subjects, go to the <strong>Enter Marks</strong> page
                    from the sidebar.
                  </span>
                </div>
              )}
              <CardContent className="p-0">
                {/* Scrollable container with max height and sticky header */}
                <div className="relative max-h-[70vh] overflow-auto" ref={containerRef}>
                  <table className="w-full border-collapse">
                    <thead className="sticky top-0 z-20 bg-gray-100">
                      <tr>
                        <th className="sticky top-0 left-0 z-30 min-w-[56px] border-2 border-gray-300 bg-gray-100 p-3 text-left font-semibold sm:min-w-[80px]">
                          S.No
                        </th>
                        <th className="sticky top-0 left-[56px] z-30 min-w-[56px] border-2 border-gray-300 bg-gray-100 p-3 text-left font-semibold sm:left-[80px] sm:min-w-[80px]">
                          Photo
                        </th>
                        <th className="sticky top-0 left-[112px] z-30 min-w-[84px] border-2 border-gray-300 bg-gray-100 p-3 text-left font-semibold sm:left-[160px] sm:min-w-[120px]">
                          Roll No
                        </th>
                        <th className="sticky top-0 left-[196px] z-30 min-w-[140px] border-2 border-gray-300 bg-gray-100 p-3 text-left font-semibold sm:left-[280px] sm:min-w-[200px]">
                          Student Name
                        </th>
                        {completedSubjects.map((subject) => {
                          const colors = getSubjectColor(subject.subject_name);
                          return (
                            <th
                              key={subject.exam_public_id}
                              className={`border-2 ${colors.border} p-3 text-center font-semibold ${colors.header} sticky top-0 z-20 min-w-[110px] sm:min-w-[150px]`}
                            >
                              <div className="space-y-1">
                                <div className={`font-bold ${colors.text}`}>
                                  {subject.subject_name}
                                  {subject.is_marks_published && (
                                    <span className="ml-1 text-xs text-green-700" title="Published">
                                      🔒
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-gray-600">
                                  Max: {subject.max_marks} | Pass: {subject.passing_marks}
                                </div>
                                {!!subject.date && (
                                  <div className="text-xs text-gray-500">
                                    {formatDate(subject.date)}
                                  </div>
                                )}
                              </div>
                            </th>
                          );
                        })}
                        {/* Total & Percentage columns */}
                        <th className="sticky top-0 z-20 min-w-[82px] border-2 border-gray-300 bg-emerald-200 p-3 text-center font-semibold sm:min-w-[100px]">
                          <div className="space-y-1">
                            <div className="font-bold text-emerald-800">Total</div>
                            <div className="text-xs text-gray-600">
                              Max: {completedSubjects.reduce((s, sub) => s + sub.max_marks, 0)}
                            </div>
                          </div>
                        </th>
                        <th className="sticky top-0 z-20 min-w-[74px] border-2 border-gray-300 bg-amber-200 p-3 text-center font-semibold sm:min-w-[90px]">
                          <div className="font-bold text-amber-800">%</div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentMarks.map((student, rowIndex) => (
                        <tr
                          key={student.studentId}
                          className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                        >
                          <td className="sticky left-0 z-10 border-2 border-gray-300 bg-inherit p-3 text-center font-medium">
                            {rowIndex + 1}
                          </td>
                          <td className="sticky left-[56px] z-10 border-2 border-gray-300 bg-inherit p-3 sm:left-[80px]">
                            <StudentAvatar
                              name={student.name}
                              photoUrl={student.photo}
                              gender={student.gender}
                              size="md"
                            />
                          </td>
                          <td className="sticky left-[112px] z-10 border-2 border-gray-300 bg-inherit p-3 font-medium sm:left-[160px]">
                            {student.rollNumber}
                          </td>
                          <td className="sticky left-[196px] z-10 border-2 border-gray-300 bg-inherit p-3 font-medium sm:left-[280px]">
                            {student.name}
                          </td>
                          {completedSubjects.map((subject, colIndex) => {
                            const colors = getSubjectColor(subject.subject_name);
                            const markValue = student.marks[subject.exam_public_id] || '';
                            const numMark = Number.parseFloat(markValue);
                            const isPassing =
                              !Number.isNaN(numMark) && numMark >= subject.passing_marks;
                            const isFailing =
                              markValue &&
                              markValue !== 'AB' &&
                              !Number.isNaN(numMark) &&
                              numMark < subject.passing_marks;
                            const isAbsent = markValue === 'AB';
                            const editable =
                              isSubjectEditable(subject.subject_public_id) &&
                              !subject.is_marks_published;

                            return (
                              <td
                                key={subject.exam_public_id}
                                className={`border-2 ${colors.border} p-2 ${colors.bg}`}
                              >
                                <Input
                                  type="text"
                                  value={markValue}
                                  data-row={rowIndex}
                                  data-col={colIndex}
                                  onKeyDown={handleKeyDown}
                                  disabled={!editable}
                                  onChange={(e) =>
                                    handleMarksChange(
                                      student.studentId,
                                      subject.exam_public_id,
                                      e.target.value,
                                      subject.max_marks
                                    )
                                  }
                                  className={`text-center font-semibold ${getMarkInputStyle({ editable, isAbsent, isPassing, isFailing: !!isFailing })}`}
                                  placeholder="--"
                                />
                              </td>
                            );
                          })}
                          {/* Total marks cell */}
                          {(() => {
                            const t = studentTotals[student.studentId];
                            if (!t || t.subjectsAttempted === 0) {
                              return (
                                <>
                                  <td className="border-2 border-gray-300 bg-emerald-50 p-3 text-center font-medium text-gray-400">
                                    --
                                  </td>
                                  <td className="border-2 border-gray-300 bg-amber-50 p-3 text-center font-medium text-gray-400">
                                    --
                                  </td>
                                </>
                              );
                            }
                            const pct = t.percentage;
                            const getPctColor = (p: number) => {
                              if (p >= 75) {
                                return 'text-green-700 bg-green-50';
                              }
                              if (p >= 50) {
                                return 'text-amber-700 bg-amber-50';
                              }
                              if (p >= 35) {
                                return 'text-orange-700 bg-orange-50';
                              }
                              return 'text-red-700 bg-red-50';
                            };
                            const pctColor = getPctColor(pct);
                            return (
                              <>
                                <td className="border-2 border-gray-300 bg-emerald-50 p-3 text-center font-bold text-emerald-800">
                                  {t.total}
                                  <span className="text-xs font-normal text-gray-500">
                                    /{t.maxTotal}
                                  </span>
                                </td>
                                <td
                                  className={`border-2 border-gray-300 p-3 text-center font-bold ${pctColor}`}
                                >
                                  {pct}%
                                </td>
                              </>
                            );
                          })()}
                        </tr>
                      ))}
                    </tbody>
                    {/* Analytics Footer */}
                    <tfoot>
                      <tr className="bg-gray-200 font-semibold">
                        <td
                          colSpan={4}
                          className="sticky left-0 z-10 border-2 border-gray-300 bg-gray-200 p-3 text-right"
                        >
                          📊 Analytics
                        </td>
                        {completedSubjects.map((subject) => {
                          const st = subjectStats[subject.exam_public_id];
                          const colors = getSubjectColor(subject.subject_name);
                          return (
                            <td
                              key={subject.exam_public_id}
                              className={`border-2 ${colors.border} p-2 ${colors.bg} text-center text-xs`}
                            >
                              <div className="space-y-0.5">
                                <div className="font-bold text-red-600">AB: {st?.absent || 0}</div>
                                <div className="text-gray-600">
                                  Entered: {st?.entered || 0}/{st?.total || 0}
                                </div>
                                <div className="font-medium text-blue-700">Avg: {st?.avg || 0}</div>
                              </div>
                            </td>
                          );
                        })}
                        <td className="border-2 border-gray-300 bg-emerald-100 p-2 text-center text-xs">
                          <div className="font-bold text-emerald-700">
                            Class Avg:{' '}
                            {(() => {
                              const vals = Object.values(studentTotals).filter(
                                (t) => t.subjectsAttempted > 0
                              );
                              if (vals.length === 0) {
                                return '--';
                              }
                              const avg = vals.reduce((s, t) => s + t.total, 0) / vals.length;
                              return Math.round(avg * 100) / 100;
                            })()}
                          </div>
                        </td>
                        <td className="border-2 border-gray-300 bg-amber-100 p-2 text-center text-xs">
                          <div className="font-bold text-amber-700">
                            Avg:{' '}
                            {(() => {
                              const vals = Object.values(studentTotals).filter(
                                (t) => t.subjectsAttempted > 0
                              );
                              if (vals.length === 0) {
                                return '--';
                              }
                              const avg = vals.reduce((s, t) => s + t.percentage, 0) / vals.length;
                              return `${Math.round(avg * 100) / 100}%`;
                            })()}
                          </div>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons Footer */}
            {canEditAny && (
              <div
                className={cn(
                  'flex items-center justify-between rounded-lg border-2 border-dashed p-4',
                  statusTone.container
                )}
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className={cn('h-5 w-5', statusTone.icon)} />
                  <div>
                    <p className={cn('font-medium', statusTone.headline)}>
                      {getMarksStatusHeadline(isMarksLocked, stats.completionPercent)}
                    </p>
                    <p className={cn('text-sm', statusTone.detail)}>{statusTone.detailText}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {canManagePublish && effectiveHasUnpublishedCompleted && !isMarksLocked && (
                    <Button
                      variant="success"
                      onClick={() => setShowPublishConfirm(true)}
                      disabled={
                        isSaving ||
                        isPublishing ||
                        isPublishingOnly ||
                        isUnpublishing ||
                        stats.completionPercent < 100 ||
                        isMarksLocked
                      }
                      className="gap-2"
                    >
                      {isPublishingOnly ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      Publish
                    </Button>
                  )}
                  {canManagePublish &&
                    !effectiveHasUnpublishedCompleted &&
                    effectiveHasPublishedCompleted && (
                      <Button
                        variant="outline"
                        onClick={() => setShowUnpublishConfirm(true)}
                        disabled={isSaving || isPublishing || isPublishingOnly || isUnpublishing}
                        className="gap-2 border-amber-200 text-amber-700 hover:bg-amber-50"
                      >
                        {isUnpublishing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Undo2 className="h-4 w-4" />
                        )}
                        Unpublish
                      </Button>
                    )}
                  <Button
                    variant="outline"
                    onClick={handleSave}
                    disabled={
                      isSaving ||
                      isPublishing ||
                      isPublishingOnly ||
                      isUnpublishing ||
                      isMarksLocked
                    }
                    className="gap-2"
                  >
                    <Save className="h-4 w-4" />
                    {isSaving ? 'Saving...' : 'Save'}
                  </Button>
                  {!isMarksLocked && (
                    <Button
                      variant="success"
                      onClick={handleSaveAndPublish}
                      disabled={
                        isSaving ||
                        isPublishing ||
                        isPublishingOnly ||
                        isUnpublishing ||
                        stats.completionPercent < 100
                      }
                      className="gap-2"
                    >
                      {isPublishing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Save &amp; Publish
                    </Button>
                  )}
                </div>
              </div>
            )}

            {canManagePublish && (
              <WarningConfirmationDialog
                open={showPublishConfirm}
                onOpenChange={setShowPublishConfirm}
                onConfirm={handlePublishOnly}
                title="Publish Completed Subjects"
                description={`Publish marks for all completed subjects in this session/class without saving again.`}
                warningText="After publishing, marks become locked until unpublished."
                confirmButtonText="Publish"
                cancelButtonText="Cancel"
                isLoading={isPublishingOnly}
              />
            )}

            {canManagePublish && (
              <WarningConfirmationDialog
                open={showUnpublishConfirm}
                onOpenChange={setShowUnpublishConfirm}
                onConfirm={handleUnpublish}
                title="Unpublish Completed Subjects"
                description="Unpublish marks for all currently published completed subjects in this class."
                warningText="This will re-enable editing for those subjects."
                confirmButtonText="Unpublish"
                cancelButtonText="Cancel"
                isLoading={isUnpublishing}
              />
            )}
          </>
        )}
    </div>
  );
}
