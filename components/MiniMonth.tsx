'use client';

import { TODAY } from '@/lib/data';
import { monthGrid, sameDay, WEEK_SUN, ymd } from '@/lib/util';

export default function MiniMonth({
  year,
  month,
  dots,
  selected,
  range,
  onPick,
}: {
  year: number;
  month: number;
  dots?: Set<string>;
  selected?: Date;
  range?: [Date, Date];
  onPick?: (d: Date) => void;
}) {
  const days = monthGrid(year, month);
  return (
    <div>
      <b style={{ fontSize: 16 }}>
        {year}년 {month + 1}월
      </b>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginTop: 8, rowGap: 2 }}>
        {WEEK_SUN.map((w) => (
          <span key={w} className="sub" style={{ textAlign: 'center', fontSize: 11, paddingBottom: 4 }}>
            {w}
          </span>
        ))}
        {days.map((d, i) => {
          const inM = d.getMonth() === month;
          const today = sameDay(d, TODAY);
          const sel = selected && sameDay(d, selected);
          const inRange = range && d >= range[0] && d <= range[1];
          return (
            <button
              key={i}
              onClick={() => onPick?.(d)}
              className="col"
              style={{
                alignItems: 'center',
                height: 34,
                justifyContent: 'center',
                opacity: inM ? 1 : 0.3,
                background: inRange ? '#f1f1ef' : undefined,
                borderRadius: inRange ? 0 : undefined,
              }}
            >
              <span
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 13,
                  background: today ? '#161616' : sel ? '#e4e4e4' : undefined,
                  color: today ? '#fff' : undefined,
                }}
              >
                {d.getDate()}
              </span>
              <span className="dot" style={{ width: 4, height: 4, background: dots?.has(ymd(d)) && inM ? '#E8A9AC' : 'transparent' }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
