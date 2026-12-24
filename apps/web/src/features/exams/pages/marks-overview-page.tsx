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

import { useState, useMemo, useEffect, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, BookOpen, Users, CheckCircle2, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/common';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Badge } from '@/components/ui/badge';
import { useExamSessions, useMarksOverview } from '../hooks/use-exams';
import { useMarksOverviewActions } from '../hooks/use-marks-overview-actions';
import { useClasses } from '@/features/classes/hooks/use-classes';
import {
  buildStudentMarkEntries,
  normalizeMarksInput,
  type StudentMarkEntry,
} from '../utils/marks-overview-helpers';
import {
  canEditSubjectMarks,
  computeCompletionStats,
  computeStudentTotals,
  computeSubjectStats,
} from '../utils/marks-overview-stats';
import { MarksOverviewFooter } from '../components/marks-overview-footer';
import { MarksOverviewTable } from '../components/marks-overview-table';
import { useGridKeyboardNavigation } from '@/hooks/use-grid-keyboard-navigation';
import { toast } from 'sonner';

function EmptyStateCard({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Card>
      <CardContent className="py-20">
        <div className="text-center text-gray-500">{children}</div>
      </CardContent>
    </Card>
  );
}

export function MarksOverviewPage() {
  // Links (e.g. from global search) can preselect: ?session=<public id>&class=<public id>.
  const [searchParams] = useSearchParams();
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    searchParams.get('session') ?? ''
  );
  const [selectedClassId, setSelectedClassId] = useState<string>(searchParams.get('class') ?? '');
  const [studentMarks, setStudentMarks] = useState<StudentMarkEntry[]>([]);
  const [publishedStateOverride, setPublishedStateOverride] = useState<boolean | null>(null);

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

  const actions = useMarksOverviewActions({
    sessionId: selectedSessionId,
    classId: selectedClassId,
    studentMarks,
    completedSubjects,
    completionPercent: stats.completionPercent,
    hasPublishedCompleted,
    hasUnpublishedCompleted,
    setPublishedStateOverride,
  });

  // Get selected session info for display
  const selectedSession = sessionsList.find((s) => s.public_id === selectedSessionId);
  const hasSelection = !!selectedSessionId && !!selectedClassId;
  const isReady = hasSelection && !isLoadingMarks;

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
      {!hasSelection && (
        <EmptyStateCard>
          <AlertCircle className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <p className="text-lg">Please select both Session and Class to view marks entry</p>
        </EmptyStateCard>
      )}
      {hasSelection && isLoadingMarks && (
        <EmptyStateCard>
          <Loader2 className="text-brand-500 mx-auto mb-4 h-16 w-16 animate-spin" />
          <p className="text-lg">Loading marks data...</p>
        </EmptyStateCard>
      )}
      {isReady && subjects.length === 0 && (
        <EmptyStateCard>
          <BookOpen className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <p className="text-lg">No exams found for this session and class</p>
        </EmptyStateCard>
      )}
      {isReady && subjects.length > 0 && completedSubjects.length === 0 && (
        <EmptyStateCard>
          <AlertCircle className="mx-auto mb-4 h-16 w-16 text-amber-500" />
          <p className="text-lg font-medium text-gray-700">Exams not yet completed</p>
          <p className="mt-1 text-sm text-gray-500">
            Marks can be entered from this page only after exams are marked as completed.
          </p>
        </EmptyStateCard>
      )}
      {isReady && completedSubjects.length > 0 && studentMarks.length === 0 && (
        <EmptyStateCard>
          <Users className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <p className="text-lg">No students found in this class</p>
        </EmptyStateCard>
      )}
      {isReady && completedSubjects.length > 0 && studentMarks.length > 0 && (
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
                  marks for your assigned subjects, go to the <strong>Enter Marks</strong> page from
                  the sidebar.
                </span>
              </div>
            )}
            <CardContent className="p-0">
              <MarksOverviewTable
                containerRef={containerRef}
                onKeyDown={handleKeyDown}
                studentMarks={studentMarks}
                completedSubjects={completedSubjects}
                subjectStats={subjectStats}
                studentTotals={studentTotals}
                isSubjectEditable={isSubjectEditable}
                onMarksChange={handleMarksChange}
              />
            </CardContent>
          </Card>

          <MarksOverviewFooter
            actions={actions}
            canEditAny={canEditAny}
            canManagePublish={canManagePublish}
            isMarksLocked={isMarksLocked}
            completionPercent={stats.completionPercent}
            hasUnpublishedCompleted={effectiveHasUnpublishedCompleted}
            hasPublishedCompleted={effectiveHasPublishedCompleted}
          />
        </>
      )}
    </div>
  );
}
