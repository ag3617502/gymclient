import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Chart chrome for the dark surface (#141417).
const INK = '#efeff1';
const INK_2 = '#9c9ca3';
const GRID = '#2a2a30';
const VOLT = '#c6ff00';
const DIM = '#3d4a12';

const axis = { stroke: GRID, tick: { fill: INK_2, fontSize: 11 }, tickLine: false, axisLine: false };

function TooltipBox({ active, payload, label, formatValue, labelFormatter, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-[#1b1b1f]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1 text-muted">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="font-semibold tabular" style={{ color: INK }}>
          {formatValue ? formatValue(p.value) : p.value}
          {unit && <span className="ml-1 font-normal text-muted">{unit}</span>}
        </p>
      ))}
    </div>
  );
}

/** Single-series vertical bars. `highlight` marks one bar (e.g. the peak hour) brighter. */
export function Bars({ data, x, y, height = 240, formatValue, labelFormatter, unit, highlight, tickFormatter, interval }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="0" />
        <XAxis dataKey={x} {...axis} tickFormatter={tickFormatter} interval={interval ?? 'preserveStartEnd'} />
        <YAxis {...axis} width={48} tickFormatter={formatValue ? (v) => formatValue(v, true) : undefined} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<TooltipBox formatValue={formatValue} labelFormatter={labelFormatter} unit={unit} />} />
        <Bar dataKey={y} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={highlight === undefined || highlight(d) ? VOLT : DIM} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Ranked horizontal bars with direct value labels (e.g. revenue per plan). */
export function RankBars({ data, label, value, formatValue, height }) {
  const h = height || Math.max(160, data.length * 46);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 72, left: 0, bottom: 0 }} barCategoryGap={10}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey={label} {...axis} width={92} tick={{ fill: INK, fontSize: 12 }} />
        <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<TooltipBox formatValue={formatValue} />} />
        <Bar dataKey={value} radius={[0, 4, 4, 0]} fill={VOLT} isAnimationActive={false}>
          {data.map((d, i) => (
            <Cell key={i} fill={i === 0 ? VOLT : '#8fb800'} />
          ))}
          <LabelList dataKey={value} position="right" formatter={formatValue} style={{ fill: INK, fontSize: 12, fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Single-series trend line with a soft fill and crosshair tooltip. */
export function Trend({ data, x, y, height = 260, formatValue, tickFormatter, labelFormatter }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <defs>
          <linearGradient id="voltFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={VOLT} stopOpacity={0.28} />
            <stop offset="100%" stopColor={VOLT} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey={x} {...axis} tickFormatter={tickFormatter} />
        <YAxis {...axis} width={56} tickFormatter={formatValue ? (v) => formatValue(v, true) : undefined} />
        <Tooltip
          cursor={{ stroke: INK_2, strokeDasharray: '3 3' }}
          content={<TooltipBox formatValue={formatValue} labelFormatter={labelFormatter || tickFormatter} />}
        />
        <Area
          type="monotone"
          dataKey={y}
          stroke={VOLT}
          strokeWidth={2}
          fill="url(#voltFill)"
          dot={false}
          activeDot={{ r: 5, fill: VOLT, stroke: '#141417', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Proportion bar for a few parts of a whole (fee status, payment modes) with labels. */
export function SplitBar({ parts }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-surface-2">
        {parts.map((p) =>
          p.value ? <div key={p.label} className={p.className} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label}: ${p.value}`} /> : null,
        )}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2 text-xs">
            <span className={`size-2.5 rounded-sm ${p.className}`} />
            <span className="text-muted">{p.label}</span>
            <span className="ml-auto font-semibold tabular text-fg">{p.display ?? p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
