import type { ReactNode } from 'react';
import type { PlatformOrganizationRow } from '@educard/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber, percentOf } from '../../utils/platform-format';
import { NameAvatar, SchoolStatusPill } from '../common';
import { ToneBadge } from '../console';

const LOADING_CARDS = 6;

function Fact({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="min-w-0">
      <dt className="text-3xs font-semibold tracking-[0.04em] text-slate-500 uppercase">{label}</dt>
      <dd className="text-2xs mt-0.5 truncate text-slate-900">{children}</dd>
    </div>
  );
}

interface SchoolGridProps {
  rows: PlatformOrganizationRow[];
  isLoading: boolean;
  emptyMessage: string;
  onOpen: (row: PlatformOrganizationRow) => void;
  renderActions: (row: PlatformOrganizationRow) => ReactNode;
}

/** The grid view of the schools list: one card per school. */
export function SchoolGrid({
  rows,
  isLoading,
  emptyMessage,
  onOpen,
  renderActions,
}: Readonly<SchoolGridProps>) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: LOADING_CARDS }, (_, index) => (
          <Skeleton key={index} className="h-[124px] rounded-[7px]" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="py-10 text-center text-xs text-slate-500">{emptyMessage}</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <li key={row.public_id} className="relative">
          <button
            type="button"
            onClick={() => onOpen(row)}
            className="block h-full w-full rounded-[7px] border border-slate-200 bg-white p-3 text-left transition-colors hover:border-violet-200 hover:bg-[#fafcff]"
          >
            <div className="flex items-center gap-2.5 pr-12">
              <NameAvatar name={row.name} className="h-9 w-9" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">{row.name}</p>
                <p className="text-2xs truncate text-slate-500">
                  {[row.school_code, [row.city, row.state].filter(Boolean).join(', ')]
                    .filter(Boolean)
                    .join(' · ') || 'No address'}
                </p>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <SchoolStatusPill school={row} />
              {row.open_feedback_count > 0 && (
                <ToneBadge tone="rose">
                  {formatNumber(row.open_feedback_count)} open tickets
                </ToneBadge>
              )}
            </div>
            <dl className="mt-2.5 grid grid-cols-2 gap-2 border-t border-[#edf0f3] pt-2.5 sm:grid-cols-4">
              <Fact label="Territory">{row.territory?.name ?? '—'}</Fact>
              <Fact label="Agent">{row.assigned_agent?.full_name ?? 'Unassigned'}</Fact>
              <Fact label="Students (added / declared)">
                {formatNumber(row.student_count)}
                {row.approx_student_count ? (
                  <span className="text-slate-400">
                    {' '}
                    / ~{formatNumber(row.approx_student_count)} (
                    {percentOf(row.student_count, row.approx_student_count)}%)
                  </span>
                ) : null}
              </Fact>
              <Fact label="Teachers">{formatNumber(row.teacher_count)}</Fact>
            </dl>
          </button>
          <div className="absolute top-2.5 right-2.5">{renderActions(row)}</div>
        </li>
      ))}
    </ul>
  );
}
