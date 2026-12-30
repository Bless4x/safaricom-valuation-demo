import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { kes } from '../format.js';

const ACCENT = '#0f5c55';
const ACCENT_SOFT = '#8dbdb6';
const INK = '#0d1f1c';
const MUTED = '#56615e';

function RangeShape(props) {
  const { x, y, width, height, payload } = props;
  if (width == null || Number.isNaN(width)) return null;
  const [lo, hi] = payload.range;
  const markX = hi > lo ? x + (width * (payload.mark - lo)) / (hi - lo) : x;
  const h = Math.min(height, 22);
  const yy = y + (height - h) / 2;
  return (
    <g>
      <rect x={x} y={yy} width={Math.max(width, 3)} height={h} rx={4} fill={payload.live ? ACCENT : ACCENT_SOFT} />
      <line x1={markX} x2={markX} y1={yy - 4} y2={yy + h + 4} stroke={INK} strokeWidth={2.5} />
    </g>
  );
}

function LineLabel({ viewBox, text, side, color, weight }) {
  if (!viewBox) return null;
  const x = viewBox.x + (side === 'left' ? -5 : 5);
  return (
    <text x={x} y={viewBox.y - 8} textAnchor={side === 'left' ? 'end' : 'start'} fill={color} fontSize={12} fontWeight={weight}>
      {text}
    </text>
  );
}

function Tip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload;
  return (
    <div className="tip">
      <p className="tip-title">{p.label}</p>
      <p className="mono">
        {kes(p.range[0])} – {kes(p.range[1])}
      </p>
      <p className="mono muted">point {kes(p.mark)}</p>
      {p.note && <p className="small muted">{p.note}</p>}
    </div>
  );
}

export default function FootballField({ rows, price, target, baseTarget, narrow }) {
  const data = rows.map((r) => ({ ...r, label: narrow ? r.short : r.label }));
  return (
    <figure className="ff">
      <div className="ff-chart" style={{ height: narrow ? 330 : 340 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 26, right: 14, bottom: 8, left: 4 }} barCategoryGap="28%">
            <CartesianGrid horizontal={false} stroke="#dde3e1" />
            <XAxis type="number" domain={[15, 60]} ticks={[15, 20, 25, 30, 35, 40, 45, 50, 55, 60]} tick={{ fontSize: 12, fill: MUTED }} stroke="#c9d1cf" />
            <YAxis type="category" dataKey="label" width={narrow ? 92 : 250} tick={{ fontSize: narrow ? 11.5 : 13, fill: INK }} stroke="#c9d1cf" interval={0} />
            <Tooltip content={<Tip />} cursor={{ fill: 'rgba(15,92,85,0.06)' }} />
            <Bar dataKey="range" shape={<RangeShape />} isAnimationActive={false} />
            <ReferenceLine x={price} stroke={MUTED} strokeDasharray="5 4" strokeWidth={1.5} label={<LineLabel text={`Price ${kes(price)}`} side={price >= target ? 'right' : 'left'} color={MUTED} weight={400} />} />
            <ReferenceLine x={target} stroke={INK} strokeWidth={2} label={<LineLabel text={`Target ${kes(target)}`} side={price >= target ? 'left' : 'right'} color={INK} weight={700} />} />
            {Math.abs(baseTarget - target) > 0.005 && (
              <ReferenceLine x={baseTarget} stroke={ACCENT} strokeDasharray="2 3" strokeWidth={1.5} label={{ value: 'base', position: 'bottom', fill: ACCENT, fontSize: 11 }} />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="small muted">
        KES per share. Dark bars move with your assumptions; pale bars are fixed. Black tick = point estimate. Dashed line = price on 29 Dec 2026
        {Math.abs(baseTarget - target) > 0.005 ? '; dotted line = base-case target.' : '.'} Analyst targets are context only.
      </figcaption>
    </figure>
  );
}
