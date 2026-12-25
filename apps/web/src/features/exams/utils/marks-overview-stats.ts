/**
 * Pure calculations and styling rules for the marks overview grid: subject colours,
 * completion / subject / student statistics, edit permissions and status wording.
 */
import type { StudentMarkEntry } from './marks-overview-helpers';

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

export function getMarkInputStyle({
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
export function getSubjectColor(subjectName: string) {
  const hash = subjectName.split('').reduce((acc, char) => acc + (char.codePointAt(0) ?? 0), 0);
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

/** Footer colours and hint for locked (published) vs editable marks. */
export const MARKS_STATUS_TONE = {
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
export function computeCompletionStats(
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

export type SubjectStats = Record<
  string,
  { absent: number; entered: number; total: number; avg: number }
>;

/** Absent / entered counts and the average mark, per exam. */
export function computeSubjectStats(
  studentMarks: StudentMarkEntry[],
  completedSubjects: CompletedSubjectRef[]
): SubjectStats {
  const statsMap: SubjectStats = {};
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

export type StudentTotals = Record<
  string,
  {
    total: number;
    maxTotal: number;
    percentage: number;
    subjectsAttempted: number;
    absent: number;
  }
>;

/** Total, maximum and percentage across the entered marks, per student. */
export function computeStudentTotals(
  studentMarks: StudentMarkEntry[],
  completedSubjects: CompletedSubjectRef[]
): StudentTotals {
  const totalsMap: StudentTotals = {};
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

/** The class average of a student total field, over students with a mark, or null. */
export function classAverage(totals: StudentTotals, field: 'total' | 'percentage'): number | null {
  const vals = Object.values(totals).filter((t) => t.subjectsAttempted > 0);
  if (vals.length === 0) {
    return null;
  }
  const avg = vals.reduce((s, t) => s + t[field], 0) / vals.length;
  return Math.round(avg * 100) / 100;
}

export function percentColor(p: number): string {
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
}

export interface MarksEditPermissions {
  is_admin: boolean;
  is_class_teacher: boolean;
  /** null = all subjects, [] = view-only */
  editable_subject_ids: string[] | null;
}

/** Whether these permissions allow editing marks for the subject (no permissions = editable). */
export function canEditSubjectMarks(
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

export function getMarksStatusHeadline(isMarksLocked: boolean, completionPercent: number): string {
  if (isMarksLocked) {
    return '🔒 All marks published — unpublish to allow editing';
  }
  if (completionPercent === 100) {
    return 'All marks entered — ready to publish';
  }
  return `${completionPercent}% complete — enter all marks to enable publishing`;
}
