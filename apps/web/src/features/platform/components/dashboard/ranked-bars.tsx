import { formatNumber } from '../../utils/platform-format';

export interface RankedBarRow {
  key: string;
  label: string;
  value: number;
  onClick?: () => void;
}

/** A ranked list with a proportional bar per row (e.g. schools per state). */
export function RankedBars({ rows, unit }: Readonly<{ rows: RankedBarRow[]; unit: string }>) {
  const max = Math.max(1, ...rows.map((row) => row.value));

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => {
        const content = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="truncate font-medium text-slate-900">{row.label}</span>
              <span className="text-2xs flex-shrink-0 text-slate-500">
                {formatNumber(row.value)} {row.value === 1 ? unit.replace(/s$/, '') : unit}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#0d9488,#6d28d9)]"
                style={{ width: `${Math.max(4, (row.value / max) * 100)}%` }}
              />
            </div>
          </>
        );
        return (
          <li key={row.key}>
            {row.onClick ? (
              <button
                type="button"
                onClick={row.onClick}
                className="w-full rounded-lg text-left transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
              >
                {content}
              </button>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}
