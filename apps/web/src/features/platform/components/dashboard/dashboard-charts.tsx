/**
 * Dashboard charts: new registrations per month, and ranked bars (schools per state, ...).
 */
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonth, formatNumber } from '../../utils/platform-format';

// Single series: the brand teal-to-purple gradient, the card title names it (no legend).
const BAR_GRADIENT_ID = 'registrations-bar';
const AXIS_COLOR = '#94a3b8';
const GRID_COLOR = '#e2e8f0';
const AXIS_TICK = { fill: AXIS_COLOR, fontSize: 11 };

/** New school registrations per month (last six months). */
export function RegistrationsChart({
  data,
}: Readonly<{ data: { month: string; count: number }[] }>) {
  const rows = data.map((row) => ({ label: formatMonth(row.month), count: row.count }));

  return (
    <div className="h-52 w-full" role="img" aria-label="New schools registered per month">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 6, right: 6, bottom: 0, left: -22 }} barGap={2}>
          <defs>
            <linearGradient id={BAR_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#14b8a6" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID_COLOR} strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <Tooltip
            cursor={{ fill: 'rgba(109, 40, 217, 0.06)' }}
            formatter={(value: number) => [value, 'New schools']}
            contentStyle={{ borderRadius: 7, borderColor: GRID_COLOR, fontSize: 11 }}
          />
          <Bar
            dataKey="count"
            fill={`url(#${BAR_GRADIENT_ID})`}
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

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
