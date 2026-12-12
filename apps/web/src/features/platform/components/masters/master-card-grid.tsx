import type { MasterRecord, MasterTableSchema } from '@educard/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { StatusPill } from '../console';
import {
  buildMasterColumns,
  masterCellValue,
  masterRecordName,
  usageText,
  type MasterRowActions,
} from './master-columns';
import { masterIcon } from './master-icons';

interface MasterCardGridProps {
  table: MasterTableSchema;
  rows: MasterRecord[];
  actions: MasterRowActions;
  isLoading?: boolean;
  emptyMessage: string;
  onOpen: (record: MasterRecord) => void;
  /** Columns not to repeat on each card (the group's own category). */
  hiddenColumns?: readonly string[];
}

/** The Grid view of a master: one card per record with its fields, usage and status. */
export function MasterCardGrid({
  table,
  rows,
  actions,
  isLoading = false,
  emptyMessage,
  onOpen,
  hiddenColumns = [],
}: Readonly<MasterCardGridProps>) {
  const Icon = masterIcon(table.key);
  const [nameColumn, ...detailColumns] = table.list_columns;
  const details = detailColumns.filter((name) => !hiddenColumns.includes(name));
  // The actions cell from the table columns, so cards and rows offer the same menu.
  const actionsCell = buildMasterColumns(table, actions).find((column) => column.key === 'actions');

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {['a', 'b', 'c'].map((key) => (
          <Skeleton key={key} className="h-[104px] rounded-[7px]" />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return <p className="py-8 text-center text-xs text-slate-500">{emptyMessage}</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <li key={row.public_id}>
          <div
            className={cn(
              'relative flex h-full flex-col gap-2.5 rounded-[7px] border border-slate-200 bg-white p-3 transition-colors',
              row.is_deleted
                ? 'bg-slate-50/70'
                : 'hover:border-violet-200 hover:bg-[#fafcff] has-[:focus-visible]:border-violet-300'
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-[6px] bg-gradient-to-br from-[#f3efff] to-teal-50 text-violet-700">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                {/* The name opens the record; its overlay makes the whole card clickable. */}
                <button
                  type="button"
                  title={masterRecordName(table, row)}
                  disabled={row.is_deleted}
                  onClick={() => onOpen(row)}
                  className={cn(
                    'truncate text-left text-xs font-semibold text-slate-900 focus-visible:outline-none',
                    row.is_deleted
                      ? 'cursor-default text-slate-400 line-through'
                      : 'cursor-pointer after:absolute after:inset-0 after:rounded-[7px]'
                  )}
                >
                  {masterCellValue(table, row, nameColumn)}
                </button>
              </div>
              {actionsCell && <div className="relative z-10">{actionsCell.cell(row)}</div>}
            </div>
            {details.length > 0 && (
              <div className="text-2xs flex flex-wrap items-center gap-1.5 text-slate-600">
                {details.map((name) => (
                  <span key={name}>{masterCellValue(table, row, name)}</span>
                ))}
              </div>
            )}
            <div className="text-2xs mt-auto flex items-center justify-between gap-2 border-t border-[#edf0f3] pt-2 text-slate-500">
              <span>{table.usage ? usageText(table, row) : ''}</span>
              {row.is_deleted ? (
                <StatusPill tone="slate">Archived</StatusPill>
              ) : (
                <StatusPill tone="emerald">Active</StatusPill>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
