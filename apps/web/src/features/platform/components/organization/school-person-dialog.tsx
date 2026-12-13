/**
 * A teacher's or student's profile, view only, opened from a school's table. Just the
 * fields an agent needs; contact details arrive masked from the API.
 */
import type { RefObject } from 'react';
import { Lock } from 'lucide-react';
import {
  SCHOOL_DATA_PRIVACY_NOTE,
  getGenderLabel,
  humanize,
  type PlatformStudentDetail,
  type PlatformTeacherDetail,
  type SchoolPersonResource,
} from '@educard/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useSchoolPerson } from '../../hooks';
import { formatDate } from '../../utils/platform-format';

type Field = [label: string, value: string | null | undefined];

function experienceLabel(years: number | null) {
  if (years === null) {
    return null;
  }
  return `${years} ${years === 1 ? 'year' : 'years'}`;
}

const dateOrNull = (value: string | null) => (value ? formatDate(value) : null);

function teacherFields(teacher: PlatformTeacherDetail): { profile: Field[]; contact: Field[] } {
  return {
    profile: [
      ['Employee ID', teacher.employee_id],
      ['Designation', teacher.designation],
      ['Qualification', teacher.highest_qualification],
      ['Specialization', teacher.specialization],
      ['Experience', experienceLabel(teacher.experience_years)],
      ['Joined', dateOrNull(teacher.joining_date)],
      ['Gender', getGenderLabel(teacher.gender)],
      ['Subjects', teacher.subjects.join(', ') || 'None assigned'],
    ],
    contact: [
      ['Email', teacher.email],
      ['Phone', teacher.phone],
    ],
  };
}

function studentFields(student: PlatformStudentDetail): { profile: Field[]; contact: Field[] } {
  return {
    profile: [
      ['Admission no.', student.admission_number],
      ['Roll no.', student.roll_number],
      ['Class', student.class_name || 'No class'],
      ['Admitted', dateOrNull(student.admission_date)],
      ['Gender', getGenderLabel(student.gender)],
    ],
    contact: [
      ['Guardian', student.guardian_name],
      ['Relationship', humanize(student.guardian_relationship)],
      ['Phone', student.guardian_phone],
      ['Email', student.guardian_email],
    ],
  };
}

function FieldList({ title, fields }: Readonly<{ title: string; fields: Field[] }>) {
  const shown = fields.filter(([, value]) => !!value);
  if (shown.length === 0) {
    return null;
  }
  return (
    <section>
      <h3 className="text-2xs mb-1.5 font-semibold tracking-wide text-slate-500 uppercase">
        {title}
      </h3>
      <dl className="divide-y divide-slate-100 rounded-[7px] border border-slate-200">
        {shown.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 px-3 py-2 text-xs">
            <dt className="text-slate-500">{label}</dt>
            <dd className="text-right font-medium text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface SchoolPersonDialogProps {
  organizationId: string;
  resource: SchoolPersonResource;
  person: { public_id: string; full_name: string } | null;
  onOpenChange: (open: boolean) => void;
  /** The element (the table row) that gets focus back when the dialog closes. */
  returnFocusTo?: RefObject<HTMLElement | null>;
}

export function SchoolPersonDialog({
  organizationId,
  resource,
  person,
  onOpenChange,
  returnFocusTo,
}: Readonly<SchoolPersonDialogProps>) {
  const { data, isLoading, isError } = useSchoolPerson(resource, organizationId, person?.public_id);
  const isTeacher = resource === 'teachers';
  let fields: { profile: Field[]; contact: Field[] } | null = null;
  if (data) {
    fields = isTeacher
      ? teacherFields(data as PlatformTeacherDetail)
      : studentFields(data as PlatformStudentDetail);
  }

  return (
    <Dialog open={!!person} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-md rounded-[9px] p-5"
        onCloseAutoFocus={(event) => {
          // No trigger opened this dialog, so Radix has nowhere to return focus itself.
          const opener = returnFocusTo?.current;
          if (opener?.isConnected) {
            event.preventDefault();
            opener.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold text-slate-900">
            {data?.full_name ?? person?.full_name}
          </DialogTitle>
          <DialogDescription className="text-2xs text-slate-500">
            {isTeacher ? 'Teacher' : 'Student'}
          </DialogDescription>
        </DialogHeader>
        {isLoading && <p className="text-xs text-slate-500">Loading…</p>}
        {isError && (
          <p className="text-xs text-rose-600">
            Could not load this {isTeacher ? 'teacher' : 'student'}.
          </p>
        )}
        {fields && (
          <div className="space-y-4">
            <FieldList title="Profile" fields={fields.profile} />
            <FieldList title={isTeacher ? 'Contact' : 'Guardian'} fields={fields.contact} />
            <p className="text-2xs inline-flex items-center gap-1.5 text-violet-800">
              <Lock className="h-3 w-3" aria-hidden />
              {SCHOOL_DATA_PRIVACY_NOTE}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
