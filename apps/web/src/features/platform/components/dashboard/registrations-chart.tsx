import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonth } from '../../utils/platform-format';

// Single series: the brand teal-to-purple gradient, the card title names it (no legend).
const BAR_GRADIENT_ID = 'registrations-bar';
const AXIS_COLOR = '#94a3b8';
const GRID_COLOR = '#e2e8f0';

interface RegistrationsChartProps {
  data: { month: string; count: number }[];
}

/** New school registrations per month (last six months). */
export function RegistrationsChart({ data }: Readonly<RegistrationsChartProps>) {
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
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: AXIS_COLOR, fontSize: 11 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: AXIS_COLOR, fontSize: 11 }}
          />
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
