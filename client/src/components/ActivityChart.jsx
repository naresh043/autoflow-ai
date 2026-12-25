import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload || {};

  return (
    <div className="rounded bg-surface border border-outline px-3 py-2 shadow-xl text-xs">
      <p className="font-label font-semibold text-on-surface-container mb-1">{label}</p>
      <p className="text-primary-tint tabular-nums">Emails: {item.emails?.toLocaleString()}</p>
      <p className="text-success tabular-nums">Interviews: {item.interviews ?? 0}</p>
      <p className="text-warning tabular-nums">Tasks: {item.tasks ?? 0}</p>
    </div>
  );
}

export default function ActivityChart({ subtitle, points = [], range, onRangeChange }) {
  return (
    <article className="rounded-md bg-surface-container border border-outline p-5 sm:p-6 flex flex-col justify-between gap-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-headline font-semibold text-[16px] text-on-surface-container">
            Automation Activity
          </h2>
          <p className="font-body text-[13px] text-on-surface-variant truncate">{subtitle}</p>
        </div>
        <select
          aria-label="Select activity time range"
          value={range}
          onChange={(e) => onRangeChange(e.target.value)}
          className="rounded border border-outline bg-surface px-3 py-1.5 font-label text-xs text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          <option value="7d">Last 7D</option>
          <option value="30d">Last 30D</option>
          <option value="90d">Last 90D</option>
        </select>
      </div>

      <div className="w-full h-[220px] sm:h-[250px] min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="autoflowAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D0A374" stopOpacity={0.34} />
                <stop offset="100%" stopColor="#D0A374" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#362E33" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#B4A8AE', fontSize: 11, fontFamily: 'Instrument Sans' }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#B4A8AE', fontSize: 11, fontFamily: 'Instrument Sans' }}
              tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="emails"
              stroke="#D0A374"
              strokeWidth={2.5}
              fill="url(#autoflowAreaGrad)"
              activeDot={{ r: 5, fill: '#D0A374', stroke: '#130D11', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
