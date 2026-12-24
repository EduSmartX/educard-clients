/**
 * The console's data table: small uppercase column headings on a lavender band, 40px
 * rows, and a footer with "Showing 1–10 of 42 items", page numbers and a page-size picker.
 */
import type { KeyboardEvent, MouseEvent, ReactNode, SyntheticEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationInfo } from '@/components/ui/data-table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface ConsoleColumn<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
}

const PAGE_SIZES = [10, 25, 50, 100];
const LOADING_ROWS = 5;

/**
 * True for clicks and keys that come from a row's own controls (buttons, links, inputs,
 * `data-row-control`), including their menus, which render in a portal outside the row
 * but still bubble through React: those must not open the row.
 */
function isRowControlEvent(event: SyntheticEvent<HTMLElement>) {
  const target = event.target as Element;
  if (!event.currentTarget.contains(target)) {
    return true;
  }
  return target.closest('button, a, input, select, textarea, [data-row-control]') !== null;
}
const PAGE_WINDOW = 5;

/** Up to five page numbers around the current page. */
function pageWindow(current: number, total: number): number[] {
  const start = Math.max(
    1,
    Math.min(current - Math.floor(PAGE_WINDOW / 2), total - PAGE_WINDOW + 1)
  );
  return Array.from({ length: Math.min(PAGE_WINDOW, total) }, (_, index) => start + index);
}

interface ConsolePaginationProps {
  pagination: PaginationInfo;
  shown: number;
  itemLabel: string;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  className?: string;
}

/** The previous / next arrows are tinted like the step navigators, grey once at either end. */
export function ConsolePagination({
  pagination,
  shown,
  itemLabel,
  onPageChange,
  onPageSizeChange,
  className,
}: Readonly<ConsolePaginationProps>) {
  const { current_page: page, total_pages: totalPages, count, page_size: pageSize } = pagination;
  const first = count ? (page - 1) * pageSize + 1 : 0;
  const last = count ? first + shown - 1 : 0;
  const pageButton =
    'grid h-7 min-w-7 place-items-center rounded-[5px] border bg-white px-1.5 text-2xs transition-colors';
  const arrowButton = cn(
    pageButton,
    'border-violet-200 bg-[#f6f3ff] text-violet-700 hover:border-violet-300 hover:bg-violet-100',
    'disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-300'
  );

  return (
    <div
      className={cn(
        'text-2xs flex flex-col gap-2 pt-3 pb-2 text-slate-500 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <p>
        Showing {first}–{last} of {count.toLocaleString()} {itemLabel}
      </p>
      <div className="flex items-center gap-[7px]">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange?.(page - 1)}
          className={arrowButton}
        >
          <ChevronLeft className="h-3 w-3" />
        </button>
        {pageWindow(page, Math.max(totalPages, 1)).map((number) => (
          <button
            key={number}
            type="button"
            aria-current={number === page ? 'page' : undefined}
            onClick={() => onPageChange?.(number)}
            className={cn(
              pageButton,
              number === page
                ? 'border-violet-300 bg-[#f3efff] font-semibold text-violet-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            )}
          >
            {number}
          </button>
        ))}
        <button
          type="button"
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onPageChange?.(page + 1)}
          className={arrowButton}
        >
          <ChevronRight className="h-3 w-3" />
        </button>
        {onPageSizeChange && (
          <Select value={String(pageSize)} onValueChange={(size) => onPageSizeChange(Number(size))}>
            <SelectTrigger
              aria-label="Rows per page"
              className="text-2xs ml-1 h-7 w-16 rounded-[5px] border border-slate-200 px-2 text-slate-700 shadow-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)} className="text-xs">
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}

interface ConsoleTableProps<T> {
  columns: ConsoleColumn<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  pagination?: PaginationInfo;
  /** Plural noun for the footer: "items", "schools". */
  itemLabel?: string;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  rowClassName?: (row: T) => string | undefined;
  /** Off when the table sits inside another bordered box. */
  bordered?: boolean;
}

/** Cells pad 8px around a pill or icon button, giving 40px rows. */
export function ConsoleTable<T>({
  columns,
  rows,
  getRowKey,
  onRowClick,
  isLoading = false,
  emptyMessage = 'Nothing to show',
  pagination,
  itemLabel = 'items',
  onPageChange,
  onPageSizeChange,
  rowClassName,
  bordered = true,
}: Readonly<ConsoleTableProps<T>>) {
  const onClick = (row: T) => (event: MouseEvent<HTMLTableRowElement>) => {
    if (onRowClick && !isRowControlEvent(event)) {
      onRowClick(row);
    }
  };
  const onKeyDown = (row: T) => (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (onRowClick && !isRowControlEvent(event) && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onRowClick(row);
    }
  };
  const cellClass = 'h-10 border-t border-[#edf0f3] px-3 py-2 text-2xs text-slate-900';

  let body: ReactNode;
  if (isLoading) {
    body = Array.from({ length: LOADING_ROWS }, (_, index) => (
      <tr key={`loading-${index}`}>
        {columns.map((column) => (
          <td key={column.key} className={cellClass}>
            <Skeleton className="h-3.5 w-3/4" />
          </td>
        ))}
      </tr>
    ));
  } else if (rows.length === 0) {
    body = (
      <tr>
        <td
          colSpan={columns.length}
          className={cn(cellClass, 'py-10 text-center text-xs text-slate-500')}
        >
          {emptyMessage}
        </td>
      </tr>
    );
  } else {
    body = rows.map((row) => (
      <tr
        key={getRowKey(row)}
        onClick={onRowClick ? onClick(row) : undefined}
        onKeyDown={onRowClick ? onKeyDown(row) : undefined}
        tabIndex={onRowClick ? 0 : undefined}
        className={cn(
          'transition-colors even:bg-[#fcfcfe] hover:bg-[#f6f3ff]',
          onRowClick && 'cursor-pointer focus-visible:bg-violet-50/50 focus-visible:outline-none',
          rowClassName?.(row)
        )}
      >
        {columns.map((column) => (
          <td key={column.key} className={cn(cellClass, column.className)}>
            {column.cell(row)}
          </td>
        ))}
      </tr>
    ));
  }

  return (
    <div>
      <div
        className={cn(
          'overflow-x-auto bg-white',
          bordered && 'rounded-[7px] border border-slate-200'
        )}
      >
        <table className="w-full border-collapse text-left whitespace-nowrap">
          <thead className="bg-[linear-gradient(90deg,#effcf9_0%,#f8f7ff_45%,#f3efff_100%)]">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    'text-3xs border-b border-[#e9ddff]/70 px-3 py-2.5 font-semibold tracking-[0.04em] text-[#4c3d7a] uppercase',
                    column.headerClassName
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>{body}</tbody>
        </table>
      </div>
      {pagination && !isLoading && (
        <ConsolePagination
          pagination={pagination}
          shown={rows.length}
          itemLabel={itemLabel}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          className={bordered ? undefined : 'border-t border-slate-200 px-3'}
        />
      )}
    </div>
  );
}
