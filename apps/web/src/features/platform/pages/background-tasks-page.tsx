import { useState } from 'react';
import { Activity, CheckCircle2, CircleDashed, Clock, Loader, XCircle } from 'lucide-react';
import type { BackgroundTaskStatus, PlatformBackgroundTask } from '@educard/shared';
import {
  ConsoleHeader,
  ConsoleTable,
  FilterSelect,
  ListCard,
  SearchField,
  StatCard,
  StatusPill,
  type ConsoleColumn,
  type Tone,
} from '../components/console';
import { useBackgroundTaskSummary, useBackgroundTasks, useListFilters } from '../hooks';
import { formatDateTime, formatNumber, humanize } from '../utils/platform-format';

const FILTER_DEFAULTS = { status: '' };

const STATUSES: {
  value: BackgroundTaskStatus;
  title: string;
  meta: string;
  tone: Tone;
  icon: typeof Activity;
}[] = [
  { value: 'queued', title: 'Queued', meta: 'Waiting to start', tone: 'blue', icon: Clock },
  { value: 'running', title: 'Running', meta: 'Started', tone: 'amber', icon: Loader },
  {
    value: 'succeeded',
    title: 'Succeeded',
    meta: 'Finished without error',
    tone: 'emerald',
    icon: CheckCircle2,
  },
  { value: 'failed', title: 'Failed', meta: 'Raised an error', tone: 'rose', icon: XCircle },
  {
    value: 'lost',
    title: 'Lost',
    meta: 'Never started or never finished',
    tone: 'slate',
    icon: CircleDashed,
  },
];

const STATUS_BY_VALUE = Object.fromEntries(STATUSES.map((status) => [status.value, status]));

// The counts default to the last 24 hours (the select's "all" choice).
const WINDOW_OPTIONS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

const COLUMNS: ConsoleColumn<PlatformBackgroundTask>[] = [
  {
    key: 'task',
    header: 'Task',
    cell: (row) => (
      <div className="min-w-[220px]">
        <p className="font-semibold text-slate-900">
          {humanize(row.task_name.split('.').pop() ?? row.task_name)}
        </p>
        <p className="text-3xs font-mono text-slate-500">{row.task_name}</p>
      </div>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    cell: (row) => {
      const status = STATUS_BY_VALUE[row.status];
      return (
        <StatusPill tone={status?.tone ?? 'slate'}>
          {status?.title ?? humanize(row.status)}
        </StatusPill>
      );
    },
  },
  { key: 'attempts', header: 'Attempts', cell: (row) => row.attempts },
  { key: 'backend', header: 'Runs on', cell: (row) => humanize(row.backend) },
  { key: 'created', header: 'Queued at', cell: (row) => formatDateTime(row.created_at) },
  {
    key: 'finished',
    header: 'Finished at',
    cell: (row) => (row.finished_at ? formatDateTime(row.finished_at) : '—'),
  },
  {
    key: 'error',
    header: 'Last error',
    className: 'max-w-[320px]',
    cell: (row) =>
      row.last_error ? (
        <span className="text-2xs line-clamp-2 text-rose-700" title={row.last_error}>
          {row.last_error}
        </span>
      ) : (
        '—'
      ),
  },
];

/**
 * Background task records (emails, SMS, receipts, exports) for EduCard admins and
 * engineers: counts by status over a chosen window, and the list with its last error.
 */
export default function BackgroundTasksPage() {
  const list = useListFilters(FILTER_DEFAULTS);
  const [days, setDays] = useState('1');
  const { data, isLoading, isFetching } = useBackgroundTasks(list.params);
  const { data: summary, isLoading: summaryLoading } = useBackgroundTaskSummary(Number(days));

  return (
    <div className="flex flex-col">
      <ConsoleHeader
        className="mb-[22px]"
        title="Background Tasks"
        icon={Activity}
        description="Emails, messages, receipts and exports sent in the background, and where each one got to."
      >
        <FilterSelect
          allLabel="Last 24 hours"
          options={WINDOW_OPTIONS}
          value={days === '1' ? '' : days}
          onChange={(value) => setDays(value || '1')}
        />
      </ConsoleHeader>

      <div className="mb-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {STATUSES.map((status) => (
          <StatCard
            key={status.value}
            icon={status.icon}
            tone={status.tone}
            title={status.title}
            value={formatNumber(summary?.counts[status.value] ?? 0)}
            meta={status.meta}
            isLoading={summaryLoading}
            active={list.filters.status === status.value}
            onClick={() => list.toggleFilter('status', status.value)}
          />
        ))}
      </div>

      <ListCard
        toolbar={
          <>
            <SearchField
              placeholder="Search task name..."
              value={list.search}
              onSearch={list.onSearch}
            />
            <FilterSelect
              allLabel="Status: All"
              options={STATUSES.map(({ value, title }) => ({ value, label: title }))}
              value={list.filters.status}
              onChange={(value) => list.setFilter('status', value)}
            />
          </>
        }
      >
        <ConsoleTable
          columns={COLUMNS}
          rows={data?.data ?? []}
          getRowKey={(row) => row.public_id}
          isLoading={isLoading || (isFetching && !data)}
          emptyMessage="No background tasks match these filters."
          pagination={data?.pagination}
          itemLabel="tasks"
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </ListCard>
    </div>
  );
}
