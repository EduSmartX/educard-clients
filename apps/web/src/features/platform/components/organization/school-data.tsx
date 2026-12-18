/**
 * A school's own data as tabs on its page: teachers, classes, subjects and students
 * (searchable, paged) and its complaints. Teachers and students are active ones only;
 * clicking one opens a view-only profile, where contact details arrive masked.
 */
import { useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  SCHOOL_DATA_PRIVACY_NOTE,
  SCHOOL_RESOURCE_COPY,
  type PlatformClass,
  type SchoolPersonResource,
  type SchoolResource,
  type SchoolResourceRows as SchoolRows,
} from '@educard/shared';
import { useLocalList, usePlatformFeedback, useSchoolData } from '../../hooks';
import { NameAvatar } from '../common';
import { ConsoleTable, SearchField, ToneBadge, type ConsoleColumn } from '../console';
import { FeedbackTable } from '../feedback/feedback-table';
import { SchoolPersonDialog } from './school-person-dialog';

const DASH = <span className="text-slate-400">—</span>;

type PersonRef = { public_id: string; full_name: string };

const isPersonResource = (resource: SchoolResource): resource is SchoolPersonResource =>
  resource === 'teachers' || resource === 'students';

/* ---------------------------------- Cells ---------------------------------- */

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

interface ResourceConfig<T> {
  columns: ConsoleColumn<T>[];
}

// Search and empty wording come from @educard/shared (the same as the mobile app).
const RESOURCES: { [K in SchoolResource]: ResourceConfig<SchoolRows[K]> } = {
  teachers: {
    columns: [
      {
        key: 'teacher',
        header: 'Teacher',
        cell: (row) => <Person name={row.full_name} sub={row.employee_id} />,
      },
      { key: 'designation', header: 'Designation', cell: (row) => row.designation || DASH },
    ],
  },
  classes: {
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
    ],
  },
};

export { SCHOOL_RESOURCES } from '@educard/shared';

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
  const copy = SCHOOL_RESOURCE_COPY[resource];
  const list = useLocalList();
  const { data, isLoading } = useSchoolData<SchoolRows[K]>(resource, {
    organization: organizationId,
    ...list.params,
  });
  // Teachers and students open a view-only profile; classes and subjects don't.
  const personResource = isPersonResource(resource) ? resource : null;
  const [person, setPerson] = useState<PersonRef | null>(null);
  // The row that opened the profile gets focus back when it closes (keyboard users).
  const openerRef = useRef<HTMLElement | null>(null);
  const openPerson = (row: PersonRef) => {
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement ? active : null;
    setPerson(row);
  };

  return (
    <>
      <div className="mb-[15px] flex flex-col gap-[9px] sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          placeholder={copy.searchPlaceholder}
          value={list.search}
          onSearch={list.onSearch}
          className="sm:w-[300px]"
        />
        <p className="text-2xs inline-flex items-center gap-1.5 rounded-[6px] border border-[#e9ddff] bg-[#f8f7ff] px-2.5 py-1.5 text-violet-800">
          <Lock className="h-3 w-3" aria-hidden />
          {SCHOOL_DATA_PRIVACY_NOTE}
        </p>
      </div>
      <ConsoleTable
        columns={config.columns}
        rows={data?.data ?? []}
        isLoading={isLoading}
        getRowKey={(row) => row.public_id}
        onRowClick={personResource ? (row) => openPerson(row as PersonRef) : undefined}
        emptyMessage={copy.emptyMessage}
        itemLabel={resource}
        pagination={data?.pagination}
        onPageChange={list.setPage}
        onPageSizeChange={list.setPageSize}
      />
      {personResource && (
        <SchoolPersonDialog
          organizationId={organizationId}
          resource={personResource}
          person={person}
          onOpenChange={(open) => !open && setPerson(null)}
          returnFocusTo={openerRef}
        />
      )}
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
