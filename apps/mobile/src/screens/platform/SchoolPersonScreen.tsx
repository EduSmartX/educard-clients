/**
 * A teacher's or student's profile in a school, view only, opened from the school's
 * list. Just the fields an agent needs; contact details arrive masked from the API.
 */

import {
  SCHOOL_DATA_PRIVACY_NOTE,
  getGenderLabel,
  humanize,
  type PlatformStudentDetail,
  type PlatformTeacherDetail,
} from '@educard/shared';
import { useRoute, type RouteProp } from '@react-navigation/native';

import {
  InfoRow,
  PlatformDetailScreen,
  Section,
  useSchoolPerson,
} from '@/features/platform';
import { formatDate } from '@/features/store';
import type { SharedStackParamList } from '@/navigation/types';

const dateOrNull = (value: string | null) => (value ? formatDate(value) : null);

function experienceLabel(years: number | null) {
  if (years === null) {
    return null;
  }
  return `${years} ${years === 1 ? 'year' : 'years'}`;
}

function TeacherProfile({
  teacher,
}: Readonly<{ teacher: PlatformTeacherDetail }>) {
  return (
    <>
      <Section title="Profile">
        <InfoRow label="Employee ID" value={teacher.employee_id} />
        <InfoRow label="Designation" value={teacher.designation} />
        <InfoRow label="Qualification" value={teacher.highest_qualification} />
        <InfoRow label="Specialization" value={teacher.specialization} />
        <InfoRow
          label="Experience"
          value={experienceLabel(teacher.experience_years)}
        />
        <InfoRow label="Joined" value={dateOrNull(teacher.joining_date)} />
        <InfoRow label="Gender" value={getGenderLabel(teacher.gender)} />
        <InfoRow
          label="Subjects"
          value={teacher.subjects.join(', ') || 'None assigned'}
        />
      </Section>
      <Section title="Contact" hint={SCHOOL_DATA_PRIVACY_NOTE}>
        <InfoRow label="Email" value={teacher.email || '—'} />
        <InfoRow label="Phone" value={teacher.phone || '—'} />
      </Section>
    </>
  );
}

function StudentProfile({
  student,
}: Readonly<{ student: PlatformStudentDetail }>) {
  return (
    <>
      <Section title="Profile">
        <InfoRow label="Admission no." value={student.admission_number} />
        <InfoRow label="Roll no." value={student.roll_number} />
        <InfoRow label="Class" value={student.class_name || 'No class'} />
        <InfoRow label="Admitted" value={dateOrNull(student.admission_date)} />
        <InfoRow label="Gender" value={getGenderLabel(student.gender)} />
      </Section>
      <Section title="Guardian" hint={SCHOOL_DATA_PRIVACY_NOTE}>
        <InfoRow label="Name" value={student.guardian_name || '—'} />
        <InfoRow
          label="Relationship"
          value={humanize(student.guardian_relationship)}
        />
        <InfoRow label="Phone" value={student.guardian_phone} />
        <InfoRow label="Email" value={student.guardian_email} />
      </Section>
    </>
  );
}

export default function SchoolPersonScreen() {
  const { params } =
    useRoute<RouteProp<SharedStackParamList, 'PlatformSchoolPerson'>>();
  const { organization, resource, id, name } = params;
  const { data, isLoading, isRefetching, refetch } = useSchoolPerson(
    resource,
    organization,
    id,
  );
  const isTeacher = resource === 'teachers';
  const noun = isTeacher ? 'teacher' : 'student';

  return (
    <PlatformDetailScreen
      title={data?.full_name ?? name}
      subtitle={isTeacher ? 'Teacher' : 'Student'}
      isLoading={isLoading}
      notFound={!data}
      notFoundMessage={`Could not load this ${noun}.`}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {data && isTeacher ? (
        <TeacherProfile teacher={data as PlatformTeacherDetail} />
      ) : null}
      {data && !isTeacher ? (
        <StudentProfile student={data as PlatformStudentDetail} />
      ) : null}
    </PlatformDetailScreen>
  );
}
