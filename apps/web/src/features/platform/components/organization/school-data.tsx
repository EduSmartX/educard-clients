/**
 * A school's own data as tabs on its page: teachers, classes, subjects and students
 * (searchable, paged; contact details arrive masked) and its complaints.
 */
import { Lock } from 'lucide-react';
import type {
  PlatformClass,
  PlatformStudent,
  PlatformSubject,
  PlatformTeacher,
} from '@educard/shared';
import type { SchoolResource } from '../../api';
import { useLocalList, usePlatformFeedback, useSchoolData } from '../../hooks';
import { formatDate, formatRelative } from '../../utils/platform-format';
import { NameAvatar } from '../common';
import { ConsoleTable, SearchField, StatusPill, ToneBadge, type ConsoleColumn } from '../console';
import { FeedbackTable } from '../feedback/feedback-table';

const DASH = <span className="text-slate-400">—</span>;

/* ---------------------------------- Cells ---------------------------------- */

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
      <NameAvatar name={name} className="text-3xs h-7 w-7" />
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

function ClassFill({ row }: Readonly<{ row: PlatformClass }>) {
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
}

const notAssigned = (label: string) => (
  <span className="text-3xs font-medium text-amber-600">{label}</span>
);

/* --------------------------------- Columns --------------------------------- */

interface SchoolRows {
  teachers: PlatformTeacher;
  classes: PlatformClass;
  subjects: PlatformSubject;
  students: PlatformStudent;
}

interface ResourceConfig<T> {
  columns: ConsoleColumn<T>[];
  searchPlaceholder: string;
  emptyMessage: string;
}

const RESOURCES: { [K in SchoolResource]: ResourceConfig<SchoolRows[K]> } = {
  teachers: {
    searchPlaceholder: 'Search teachers by name or employee ID...',
    emptyMessage: 'No teachers added yet',
    columns: [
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
    ],
  },
  classes: {
    searchPlaceholder: 'Search classes...',
    emptyMessage: 'No classes created yet',
    columns: [
      { key: 'class', header: 'Class', cell: (row) => <Stacked main={row.display_name} /> },
      {
        key: 'class-teacher',
        header: 'Class teacher',
        cell: (row) => row.class_teacher_name || DASH,
      },
      { key: 'students', header: 'Students', cell: (row) => <ClassFill row={row} /> },
      {
        key: 'subjects',
        header: 'Subjects',
        cell: (row) => <ToneBadge tone="violet">{row.subject_count} subjects</ToneBadge>,
      },
      { key: 'room', header: 'Room', cell: (row) => row.room_number || DASH },
    ],
  },
  subjects: {
    searchPlaceholder: 'Search subjects or classes...',
    emptyMessage: 'No subjects assigned yet',
    columns: [
      {
        key: 'subject',
        header: 'Subject',
        cell: (row) => <Stacked main={row.name} sub={row.code} />,
      },
      {
        key: 'class',
        header: 'Class',
        cell: (row) => <ToneBadge tone="teal">{row.class_name}</ToneBadge>,
      },
      {
        key: 'teacher',
        header: 'Teacher',
        cell: (row) => row.teacher_name || notAssigned('Not assigned'),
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
    ],
  },
  students: {
    searchPlaceholder: 'Search by name, roll or admission no...',
    emptyMessage: 'No students added yet',
    columns: [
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
            notAssigned('No class')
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
    ],
  },
};

export const SCHOOL_RESOURCES = Object.keys(RESOURCES) as SchoolResource[];

/* --------------------------------- Tables ---------------------------------- */

interface SchoolDataTableProps<K extends SchoolResource> {
  organizationId: string;
  resource: K;
}

/** One school's teachers / classes / subjects / students, searchable and paged. */
export function SchoolDataTable<K extends SchoolResource>({
  organizationId,
  resource,
}: Readonly<SchoolDataTableProps<K>>) {
  const config = RESOURCES[resource];
  const list = useLocalList();
  const { data, isLoading } = useSchoolData<SchoolRows[K]>(resource, {
    organization: organizationId,
    ...list.params,
  });

  return (
    <>
      <div className="mb-[15px] flex flex-col gap-[9px] sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          placeholder={config.searchPlaceholder}
          onSearch={list.onSearch}
          className="sm:w-[300px]"
        />
        <p className="text-2xs inline-flex items-center gap-1.5 rounded-[6px] border border-[#e9ddff] bg-[#f8f7ff] px-2.5 py-1.5 text-violet-800">
          <Lock className="h-3 w-3" aria-hidden />
          Contact details are masked for privacy
        </p>
      </div>
      <ConsoleTable
        columns={config.columns}
        rows={data?.data ?? []}
        isLoading={isLoading}
        getRowKey={(row) => row.public_id}
        emptyMessage={config.emptyMessage}
        itemLabel={resource}
        pagination={data?.pagination}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
    </>
  );
}

/** The school's complaints (local paging). */
export function OrganizationFeedbackTab({ organizationId }: Readonly<{ organizationId: string }>) {
  const list = useLocalList();
  const { data, isLoading } = usePlatformFeedback({
    organization: organizationId,
    page: list.page,
    page_size: list.pageSize,
  });
  return (
    <FeedbackTable
      rows={data?.data ?? []}
      isLoading={isLoading}
      pagination={data?.pagination}
      onPageChange={list.setPage}
      onPageSizeChange={list.setPageSize}
      showSchool={false}
    />
  );
}
