import { ResponsiveContainer, LineChart, Line } from 'recharts';

export default function MetricCard({ label, value, delta, strokeColor = '#D0A374', sparkData = [] }) {
  const chartData = sparkData.map((v, idx) => ({ idx, v }));

  return (
    <article className="rounded-md bg-surface-container border border-outline p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors duration-150">
      <div className="flex items-start justify-between gap-2">
        <span className="font-body text-[13px] leading-snug text-on-surface-variant">{label}</span>
        {delta && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-success/15 text-success font-label text-[11px] font-medium tabular-nums shrink-0">
            {delta}
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-3">
        <span className="font-headline font-bold text-[28px] leading-none text-on-surface-container tabular-nums">
          {value}
        </span>

        <div className="w-[84px] h-[30px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <Line
                type="monotone"
                dataKey="v"
                stroke={strokeColor}
                strokeWidth={2}
                dot={(props) => {
                  if (props.index !== chartData.length - 1) return <g key={props.index} />;
                  return (
                    <circle
                      key={props.index}
                      cx={props.cx}
                      cy={props.cy}
                      r={2.8}
                      fill={strokeColor}
                    />
                  );
                }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </article>
  );
}
