/**
 * Table columns for the school data an agent browses. Contact details arrive masked.
 */
import type {
  PlatformClass,
  PlatformStudent,
  PlatformSubject,
  PlatformTeacher,
} from '@educard/shared';
import { StatusPill, ToneBadge, type ConsoleColumn } from '../console';
import { formatDate, formatRelative } from '../../utils/platform-format';
import { SchoolAvatar } from './school-badges';

const DASH = <span className="text-slate-400">—</span>;

function ActivePill({ active }: Readonly<{ active: boolean }>) {
  return (
    <StatusPill tone={active ? 'emerald' : 'slate'}>{active ? 'Active' : 'Inactive'}</StatusPill>
  );
}

function Stacked({ main, sub }: Readonly<{ main: string; sub?: string }>) {
  return (
    <div className="min-w-[140px]">
      <p className="font-semibold text-slate-900">{main}</p>
      {sub && <p className="text-3xs text-slate-500">{sub}</p>}
    </div>
  );
}

/** A person: coloured initials, name and a sub-line. */
function Person({ name, sub }: Readonly<{ name: string; sub?: string }>) {
  return (
    <div className="flex min-w-[180px] items-center gap-2.5">
      <SchoolAvatar name={name} className="text-3xs h-7 w-7" />
      <Stacked main={name} sub={sub} />
    </div>
  );
}

/** Comma list as small pills, with "+n" past the first few. */
function Chips({ items, tone }: Readonly<{ items: string[]; tone: 'violet' | 'teal' | 'blue' }>) {
  if (items.length === 0) {
    return DASH;
  }
  const shown = items.slice(0, 3);
  return (
    <div className="flex flex-wrap gap-1">
      {shown.map((item) => (
        <ToneBadge key={item} tone={tone}>
          {item}
        </ToneBadge>
      ))}
      {items.length > shown.length && <ToneBadge>+{items.length - shown.length}</ToneBadge>}
    </div>
  );
}

export const TEACHER_COLUMNS: ConsoleColumn<PlatformTeacher>[] = [
  {
    key: 'teacher',
    header: 'Teacher',
    cell: (row) => <Person name={row.full_name} sub={row.employee_id} />,
  },
  { key: 'designation', header: 'Designation', cell: (row) => row.designation || DASH },
  {
    key: 'class-teacher',
    header: 'Class teacher of',
    cell: (row) => <Chips items={row.class_teacher_of} tone="teal" />,
  },
  {
    key: 'subjects',
    header: 'Subjects',
    cell: (row) => <Chips items={row.subjects} tone="violet" />,
  },
  {
    key: 'contact',
    header: 'Contact',
    cell: (row) => <Stacked main={row.phone || '—'} sub={row.email} />,
  },
  { key: 'last-login', header: 'Last login', cell: (row) => formatRelative(row.last_login) },
  { key: 'status', header: 'Status', cell: (row) => <ActivePill active={row.is_active} /> },
];

export const CLASS_COLUMNS: ConsoleColumn<PlatformClass>[] = [
  { key: 'class', header: 'Class', cell: (row) => <Stacked main={row.display_name} /> },
  { key: 'class-teacher', header: 'Class teacher', cell: (row) => row.class_teacher_name || DASH },
  {
    key: 'students',
    header: 'Students',
    cell: (row) => {
      const percent = row.capacity
        ? Math.min(100, Math.round((row.student_count / row.capacity) * 100))
        : 0;
      return (
        <div className="w-28">
          <p>
            {row.student_count} <span className="text-slate-400">/ {row.capacity}</span>
          </p>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#14b8a6,#7c3aed)]"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    key: 'subjects',
    header: 'Subjects',
    cell: (row) => <ToneBadge tone="violet">{row.subject_count} subjects</ToneBadge>,
  },
  { key: 'room', header: 'Room', cell: (row) => row.room_number || DASH },
];

export const SUBJECT_COLUMNS: ConsoleColumn<PlatformSubject>[] = [
  { key: 'subject', header: 'Subject', cell: (row) => <Stacked main={row.name} sub={row.code} /> },
  {
    key: 'class',
    header: 'Class',
    cell: (row) => <ToneBadge tone="teal">{row.class_name}</ToneBadge>,
  },
  {
    key: 'teacher',
    header: 'Teacher',
    cell: (row) =>
      row.teacher_name || <span className="text-3xs font-medium text-amber-600">Not assigned</span>,
  },
  {
    key: 'type',
    header: 'Type',
    cell: (row) =>
      row.subject_type_display ? (
        <ToneBadge tone="blue">{row.subject_type_display}</ToneBadge>
      ) : (
        DASH
      ),
  },
];

export const STUDENT_COLUMNS: ConsoleColumn<PlatformStudent>[] = [
  {
    key: 'student',
    header: 'Student',
    cell: (row) => <Person name={row.full_name} sub={row.admission_number ?? undefined} />,
  },
  {
    key: 'class',
    header: 'Class',
    cell: (row) =>
      row.class_name ? (
        <ToneBadge tone="teal">{row.class_name}</ToneBadge>
      ) : (
        <span className="text-3xs font-medium text-amber-600">No class</span>
      ),
  },
  { key: 'roll', header: 'Roll no.', cell: (row) => row.roll_number || DASH },
  {
    key: 'guardian',
    header: 'Guardian',
    cell: (row) => (
      <Stacked
        main={row.guardian_name || '—'}
        sub={[row.guardian_phone, row.guardian_email].filter(Boolean).join(' · ')}
      />
    ),
  },
  { key: 'added', header: 'Added', cell: (row) => formatDate(row.created_at) },
  { key: 'status', header: 'Status', cell: (row) => <ActivePill active={row.is_active} /> },
];
