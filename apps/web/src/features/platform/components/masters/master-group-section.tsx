import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { MasterRecord, MasterTableSchema } from '@educard/shared';
import { cn } from '@/lib/utils';
import type { ListParams } from '../../api';
import { useMasterRecords } from '../../hooks';
import { ConsolePagination, ToneBadge, type Tone } from '../console';
import { MasterCardGrid } from './master-card-grid';
import type { MasterRowActions } from './master-columns';

const GROUP_PAGE_SIZE = 12;

interface MasterGroupSectionProps {
  table: MasterTableSchema;
  groupField: string;
  value: string;
  label: string;
  tone: Tone;
  /** Search / archived / other filters shared by every group. */
  params: ListParams;
  actions: MasterRowActions;
  itemLabel: string;
  onOpen: (record: MasterRecord) => void;
}

/**
 * One category layer of the Grid view: a collapsible header with the record count and
 * its own paged card grid, loaded with the same ?<field>=<value> filter the list uses.
 */
export function MasterGroupSection({
  table,
  groupField,
  value,
  label,
  tone,
  params,
  actions,
  itemLabel,
  onOpen,
}: Readonly<MasterGroupSectionProps>) {
  const [page, setPage] = useState(1);
  // null until the user toggles it: groups with records start open, empty ones closed.
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const { data, isLoading } = useMasterRecords(table.key, {
    ...params,
    [groupField]: value,
    page,
    page_size: GROUP_PAGE_SIZE,
  });
  const count = data?.pagination?.count ?? data?.data.length ?? 0;
  const open = expanded ?? count > 0;
  const contentId = `master-group-${table.key}-${value}`;
  const pagination = data?.pagination;

  return (
    <section className="overflow-hidden rounded-[7px] border border-slate-200">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setExpanded(!open)}
        className={cn(
          'flex w-full items-center justify-between gap-3 bg-[#f8f7ff] px-3 py-2 text-left transition-colors hover:bg-[#f3efff]',
          open && 'border-b border-slate-200'
        )}
      >
        <span className="flex items-center gap-2">
          <ChevronDown
            className={cn('h-3.5 w-3.5 text-slate-400 transition-transform', !open && '-rotate-90')}
            aria-hidden
          />
          <ToneBadge tone={tone}>{label}</ToneBadge>
        </span>
        <span className="text-2xs text-slate-500">
          {isLoading ? '…' : `${count.toLocaleString()} ${count === 1 ? 'item' : 'items'}`}
        </span>
      </button>
      {open && (
        <div id={contentId} className="bg-white p-3">
          <MasterCardGrid
            table={table}
            rows={data?.data ?? []}
            actions={actions}
            isLoading={isLoading}
            emptyMessage={`No ${label.toLowerCase()} ${itemLabel}`}
            onOpen={onOpen}
            hiddenColumns={[groupField]}
          />
          {pagination && pagination.total_pages > 1 && (
            <ConsolePagination
              pagination={pagination}
              shown={data?.data.length ?? 0}
              itemLabel={itemLabel}
              onPageChange={setPage}
              className="pb-0"
            />
          )}
        </div>
      )}
    </section>
  );
}
