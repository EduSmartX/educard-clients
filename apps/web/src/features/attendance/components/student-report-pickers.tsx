/**
 * The attendance report's student selection: a class first, then a student in it.
 */
import { toApiDate } from '@educard/shared';

import { Combobox } from '@/components/ui/combobox';
import { useComprehensiveAttendance, useEligibleClasses } from '../hooks/use-attendance';

interface StudentReportPickersProps {
  classId: string;
  studentId: string;
  onClassChange: (classId: string) => void;
  onStudentChange: (studentId: string) => void;
}

/** Class and student pickers; students come from the class roster (today's sheet lists all). */
export function StudentReportPickers({
  classId,
  studentId,
  onClassChange,
  onStudentChange,
}: Readonly<StudentReportPickersProps>) {
  const { data: classes = [], isLoading: isLoadingClasses } = useEligibleClasses();
  const { data: students = [], isLoading: isLoadingStudents } = useComprehensiveAttendance(
    classId,
    toApiDate(new Date())
  );

  return (
    <>
      <div>
        <span className="mb-2 block text-sm font-semibold text-gray-700">Select Class</span>
        <Combobox
          options={classes.map((cls) => ({ value: cls.public_id, label: cls.display_name }))}
          value={classId}
          onValueChange={onClassChange}
          placeholder="Choose class"
          searchPlaceholder="Search classes..."
          emptyText="No classes found"
          disabled={isLoadingClasses}
          className="bg-white"
        />
      </div>
      <div>
        <span className="mb-2 block text-sm font-semibold text-gray-700">Select Student</span>
        <Combobox
          options={students.map((student) => ({
            value: student.public_id,
            label: [
              `${student.first_name} ${student.last_name}`.trim(),
              student.roll_number && `Roll ${student.roll_number}`,
            ]
              .filter(Boolean)
              .join(' · '),
          }))}
          value={studentId}
          onValueChange={onStudentChange}
          placeholder={classId ? 'Choose student' : 'Choose a class first'}
          searchPlaceholder="Search students..."
          emptyText="No students found"
          disabled={!classId || isLoadingStudents}
          className="bg-white"
        />
      </div>
    </>
  );
}
