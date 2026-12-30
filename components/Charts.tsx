// 간단한 SVG 차트 (라이브러리 없이)

export function Pie({ values, colors, size = 120, hole = 0 }: { values: number[]; colors: string[]; size?: number; hole?: number }) {
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const r = size / 2;
  let a0 = -Math.PI / 2;
  const nonzero = values.filter((v) => v > 0).length;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {nonzero === 1 && <circle cx={r} cy={r} r={r} fill={colors[values.findIndex((v) => v > 0)]} />}
      {nonzero > 1 &&
        values.map((v, i) => {
          if (v <= 0) return null;
          const a1 = a0 + (v / total) * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          // 서버와 브라우저의 소수 끝자리가 달라 경고가 나지 않게 반올림
          const f = (v: number) => (Math.round(v * 100) / 100).toString();
          const d = `M${r},${r} L${f(r + r * Math.cos(a0))},${f(r + r * Math.sin(a0))} A${r},${r} 0 ${large} 1 ${f(r + r * Math.cos(a1))},${f(r + r * Math.sin(a1))} Z`;
          a0 = a1;
          return <path key={i} d={d} fill={colors[i]} stroke="#fff" strokeWidth="1" />;
        })}
      {hole > 0 && <circle cx={r} cy={r} r={hole} fill="#fff" />}
    </svg>
  );
}

export function PairBars({
  labels,
  a,
  b,
  colorA = '#9CC3DA',
  colorB = '#E8A9AC',
  height = 180,
  highlight,
}: {
  labels: string[];
  a: number[];
  b: number[];
  colorA?: string;
  colorB?: string;
  height?: number;
  highlight?: number;
}) {
  const max = Math.max(...a, ...b, 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, height: height + 24, padding: '0 4px' }}>
      {labels.map((l, i) => (
        <div key={l} className="col" style={{ flex: 1, alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height }}>
            <div title={a[i].toLocaleString('ko-KR')} style={{ width: 14, height: (a[i] / max) * height, background: colorA, borderRadius: '4px 4px 0 0', opacity: highlight == null || highlight === i ? 1 : 0.45 }} />
            <div title={b[i].toLocaleString('ko-KR')} style={{ width: 14, height: (b[i] / max) * height, background: colorB, borderRadius: '4px 4px 0 0', opacity: highlight == null || highlight === i ? 1 : 0.45 }} />
          </div>
          <span className="sub" style={{ fontSize: 12, color: highlight === i ? '#161616' : undefined }}>{l}</span>
        </div>
      ))}
    </div>
  );
}

export function StackBars({ days, series, colors, height = 200 }: { days: string[]; series: number[][]; colors: string[]; height?: number }) {
  // series[cat][day]
  const totals = days.map((_, d) => series.reduce((s, row) => s + row[d], 0));
  const max = Math.max(...totals, 1);
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: height + 22 }}>
      {days.map((label, d) => (
        <div key={label} className="col" style={{ flex: 1, alignItems: 'center', gap: 4, minWidth: 0 }}>
          <div title={`${label} ${totals[d].toLocaleString('ko-KR')}원`} style={{ width: '70%', maxWidth: 22, height: (totals[d] / max) * height, display: 'flex', flexDirection: 'column-reverse', borderRadius: 4, overflow: 'hidden' }}>
            {series.map((row, c) => (row[d] > 0 ? <div key={c} style={{ height: `${(row[d] / totals[d]) * 100}%`, background: colors[c] }} /> : null))}
          </div>
          <span className="sub" style={{ fontSize: 10 }}>{label}</span>
        </div>
      ))}
    </div>
  );
}
