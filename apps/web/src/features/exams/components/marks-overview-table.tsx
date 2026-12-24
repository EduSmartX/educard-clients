import type { KeyboardEvent, RefObject } from 'react';
import { formatDate } from '@educard/shared';
import { Input } from '@/components/ui/input';
import { StudentAvatar } from '@/components/common';
import type { MarksOverviewSubject } from '../api/exams-api';
import type { StudentMarkEntry } from '../utils/marks-overview-helpers';
import {
  classAverage,
  getMarkInputStyle,
  getSubjectColor,
  percentColor,
  type StudentTotals,
  type SubjectStats,
} from '../utils/marks-overview-stats';

interface MarksOverviewTableProps {
  containerRef: RefObject<HTMLDivElement | null>;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  studentMarks: StudentMarkEntry[];
  completedSubjects: MarksOverviewSubject[];
  subjectStats: SubjectStats;
  studentTotals: StudentTotals;
  isSubjectEditable: (subjectPublicId: string) => boolean;
  onMarksChange: (studentId: string, examId: string, value: string, maxMarks: number) => void;
}

function TotalCells({ totals }: Readonly<{ totals: StudentTotals[string] | undefined }>) {
  if (!totals || totals.subjectsAttempted === 0) {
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
  return (
    <>
      <td className="border-2 border-gray-300 bg-emerald-50 p-3 text-center font-bold text-emerald-800">
        {totals.total}
        <span className="text-xs font-normal text-gray-500">/{totals.maxTotal}</span>
      </td>
      <td
        className={`border-2 border-gray-300 p-3 text-center font-bold ${percentColor(totals.percentage)}`}
      >
        {totals.percentage}%
      </td>
    </>
  );
}

/** The marks grid: sticky student columns, one input per completed subject, totals and analytics. */
export function MarksOverviewTable({
  containerRef,
  onKeyDown,
  studentMarks,
  completedSubjects,
  subjectStats,
  studentTotals,
  isSubjectEditable,
  onMarksChange,
}: Readonly<MarksOverviewTableProps>) {
  const classTotalAvg = classAverage(studentTotals, 'total');
  const classPercentAvg = classAverage(studentTotals, 'percentage');

  return (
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
                      <div className="text-xs text-gray-500">{formatDate(subject.date)}</div>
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
            <tr key={student.studentId} className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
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
                const isPassing = !Number.isNaN(numMark) && numMark >= subject.passing_marks;
                const isFailing =
                  markValue &&
                  markValue !== 'AB' &&
                  !Number.isNaN(numMark) &&
                  numMark < subject.passing_marks;
                const isAbsent = markValue === 'AB';
                const editable =
                  isSubjectEditable(subject.subject_public_id) && !subject.is_marks_published;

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
                      onKeyDown={onKeyDown}
                      disabled={!editable}
                      onChange={(e) =>
                        onMarksChange(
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
              <TotalCells totals={studentTotals[student.studentId]} />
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
              <div className="font-bold text-emerald-700">Class Avg: {classTotalAvg ?? '--'}</div>
            </td>
            <td className="border-2 border-gray-300 bg-amber-100 p-2 text-center text-xs">
              <div className="font-bold text-amber-700">
                Avg: {classPercentAvg === null ? '--' : `${classPercentAvg}%`}
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
