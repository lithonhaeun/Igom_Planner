'use client';

import { useRef, useState } from 'react';
import { ACC, FILL, NOW_MIN, TODAY, type CalEvent, evFill, evAcc } from '@/lib/data';
import { newId, saveEvent, useStore } from '@/lib/store';
import { addDays, cx, hhmm, monthGrid, sameDay, startOfWeek, WEEK_SUN, ymd } from '@/lib/util';
import { eventsOn, weekLanes } from '../Calendar';
import EventModal from '../popups/EventModal';
import { useEventDrag } from '../useEventDrag';

const H0 = 6; // 6시부터
const H1 = 24; // 24시까지
const RH = 28; // 한 시간 높이
const GUT = 28; // 왼쪽 시간 글씨 칸
const SNAP = 30;


/** 홈 가운데: 캘린더. 주간 보기(시간표)와 월별 보기를 오가요 */
export default function WeekColumn() {
  useStore(); // 일정이 바뀌면 다시 그려요
  const [cursor, setCursor] = useState(TODAY);
  const [picked, setPicked] = useState<CalEvent | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [view, setView] = useState<'주간' | '월별'>('주간');
  const grid = useRef<HTMLDivElement>(null);

  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const end = days[6];
  const weekTitle = start.getMonth() === end.getMonth() ? `${start.getMonth() + 1}월 ${start.getDate()}일 ~ ${end.getDate()}일` : `${start.getMonth() + 1}월 ${start.getDate()}일 ~ ${end.getMonth() + 1}월 ${end.getDate()}일`;
  const lanes = weekLanes(days).filter((l) => l.e.allDay);
  const laneCount = Math.max(1, ...lanes.map((l) => l.lane + 1));

  const open = (e: CalEvent, fresh = false) => {
    setIsNew(fresh);
    setPicked(e);
  };
  const addAt = (d: Date, min?: number) =>
    open(
      min == null
        ? { id: newId(), date: ymd(d), title: '', cat: 'E', allDay: true, span: 1 }
        : { id: newId(), date: ymd(d), title: '', cat: 'E', start: min, end: Math.min(1440, min + 60) },
      true,
    );
  const colW = () => ((grid.current?.clientWidth ?? 700) - GUT) / 7;

  // 끌어서 옮기기 · 모서리로 시간 조정 (useEventDrag)
  const dragger = useEventDrag({ rh: RH, colW, onOpen: (e) => open(e), snap: SNAP });

  const todayIdx = days.findIndex((d) => sameDay(d, TODAY));

  return (
    <section className="c h-week">
      <div className="row" style={{ gap: 5, flexWrap: 'wrap', rowGap: 6 }}>
        <span style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{view === '주간' ? weekTitle : `${cursor.getFullYear()}년 ${cursor.getMonth() + 1}월`}</span>
        <span style={{ width: 8 }} />
        <div className="nav" style={{ paddingBottom: 0 }}>
          <button className="nav-btn sm" onClick={() => setCursor(view === '주간' ? addDays(cursor, -7) : new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label={view === '주간' ? '지난주' : '지난달'}>
            ‹
          </button>
          <button className="nav-btn sm" onClick={() => setCursor(TODAY)}>
            오늘
          </button>
          <button className="nav-btn sm" onClick={() => setCursor(view === '주간' ? addDays(cursor, 7) : new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label={view === '주간' ? '다음 주' : '다음 달'}>
            ›
          </button>
        </div>
        <span className="grow" />
        <div className="seg sm">
          {(['주간', '월별'] as const).map((v) => (
            <button
              key={v}
              className={v === view ? 'on' : ''}
              onClick={() => {
                setView(v);
                // 월별에서 주간으로 돌아오면 오늘이 든 주를 보여요 (오늘이 다른 달이면 그 달 첫 주)
                if (v === '주간' && cursor.getMonth() !== TODAY.getMonth()) setCursor(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
                if (v === '주간' && cursor.getMonth() === TODAY.getMonth() && cursor.getFullYear() === TODAY.getFullYear()) setCursor(TODAY);
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <button className="pill-dark" onClick={() => addAt(todayIdx >= 0 ? days[todayIdx] : view === '월별' ? new Date(cursor.getFullYear(), cursor.getMonth(), 1) : days[0], 19 * 60)}>
          + 일정 넣기
        </button>
      </div>

      {view === '월별' ? (
        <MonthView
          cursor={cursor}
          onEvent={(e) => open(e)}
          onAdd={(d) => addAt(d)}
          onDay={(d) => {
            setCursor(d);
            setView('주간');
          }}
        />
      ) : (
      <>

      <div style={{ display: 'grid', gridTemplateColumns: `${GUT}px repeat(7, 1fr)`, marginBottom: -6 }}>
        <span />
        {days.map((d, i) => {
          const today = sameDay(d, TODAY);
          const color = i === 0 ? 'var(--sun)' : i === 6 ? 'var(--blue)' : undefined;
          return (
            <button key={i} className="col clickable" style={{ alignItems: 'center', gap: 2, padding: '0 0 4px' }} onClick={() => addAt(d)} title="누르면 이 날 종일 일정 넣기">
              <span style={{ fontSize: 10, color: color ?? 'var(--gray)' }}>{WEEK_SUN[i]}</span>
              <span
                className="num-font"
                style={{
                  fontSize: 16,
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: today ? 'var(--ink)' : undefined,
                  color: today ? '#fff' : color,
                }}
              >
                {d.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      {/* 종일 */}
      <div style={{ position: 'relative', height: 8 + laneCount * 20, borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
        <span style={{ position: 'absolute', left: 0, top: 6, fontSize: 9, color: 'var(--gray)' }}>종일</span>
        {lanes.map((l) => (
          <button
            key={l.e.id}
            className="row"
            onClick={() => open(l.e)}
            style={{
              position: 'absolute',
              top: 4 + l.lane * 20,
              height: 18,
              left: `calc(${GUT}px + (100% - ${GUT}px) * ${l.col / 7} + 3px)`,
              width: `calc((100% - ${GUT}px) * ${l.span / 7} - 6px)`,
              background: evFill(l.e),
              borderRadius: 4,
              gap: 6,
              padding: '0 6px',
              fontSize: 11,
              overflow: 'hidden',
            }}
          >
            <i style={{ width: 3, height: 12, borderRadius: 2, background: evAcc(l.e), flex: 'none' }} />
            <span className="ellipsis">{l.e.title}</span>
          </button>
        ))}
      </div>

      {/* 시간 칸 */}
      <div ref={grid} style={{ position: 'relative', height: (H1 - H0) * RH, flex: 'none', userSelect: 'none', touchAction: dragger.resizing ? 'none' : undefined }}>
        {todayIdx >= 0 && <div style={{ position: 'absolute', top: 0, bottom: 0, left: `calc(${GUT}px + (100% - ${GUT}px) * ${todayIdx / 7})`, width: `calc((100% - ${GUT}px) / 7)`, background: '#f7f7f5' }} />}
        {Array.from({ length: H1 - H0 + 1 }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: GUT, right: 0, top: i * RH, height: 1, background: 'var(--line)' }}>
            {i > 0 && i < H1 - H0 && <span style={{ position: 'absolute', left: -GUT, top: -6, width: GUT - 8, textAlign: 'right', fontSize: 9.5, color: 'var(--gray)' }}>{H0 + i}</span>}
          </div>
        ))}
        {days.map((d, i) => (
          <div
            key={i}
            className="clickable"
            title="빈칸을 누르면 그 시간에 일정 넣기"
            style={{ position: 'absolute', top: 0, bottom: 0, left: `calc(${GUT}px + (100% - ${GUT}px) * ${i / 7})`, width: `calc((100% - ${GUT}px) / 7)`, borderLeft: '1px solid #efefef' }}
            onClick={(ev) => {
              if (ev.target !== ev.currentTarget) return;
              const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top;
              addAt(d, Math.min(23 * 60 + 30, H0 * 60 + Math.floor(((y / RH) * 60) / SNAP) * SNAP));
            }}
          >
            {eventsOn(d)
              .filter((e) => e.start != null && e.end! > H0 * 60)
              .map((e) => {
                const pv = dragger.preview(e);
                const s = Math.max(pv.s, H0 * 60);
                const h = ((pv.e - s) / 60) * RH;
                const on = dragger.active(e);
                return (
                  <div
                    key={e.id}
                    role="button"
                    tabIndex={0}
                    {...dragger.handlers(e)}
                    className={cx('wk-ev', on && 'dragging')}
                    style={{
                      top: ((s - H0 * 60) / 60) * RH + 1,
                      height: Math.max(15, h - 2),
                      background: evFill(e),
                      borderColor: evAcc(e),
                      transform: on ? `translateX(${dragger.shiftX(e)}px)` : undefined,
                    }}
                  >
                    <span className="wk-edge top" data-edge="top" title="끌어서 시작 시간 바꾸기" />
                    <b>{e.title}</b>
                    {(h >= 34 || on) && (
                      <small>
                        {hhmm(pv.s)} ~ {hhmm(pv.e)}
                      </small>
                    )}
                    <span className="wk-edge bottom" data-edge="bottom" title="끌어서 끝 시간 바꾸기" />
                  </div>
                );
              })}
          </div>
        ))}
        {todayIdx >= 0 && NOW_MIN > H0 * 60 && (
          <div style={{ position: 'absolute', top: ((NOW_MIN - H0 * 60) / 60) * RH, left: `calc(${GUT}px + (100% - ${GUT}px) * ${todayIdx / 7})`, width: `calc((100% - ${GUT}px) / 7)`, height: 2, background: 'var(--sun)', pointerEvents: 'none' }}>
            <i style={{ position: 'absolute', left: -4, top: -3, width: 8, height: 8, borderRadius: 4, background: 'var(--sun)' }} />
          </div>
        )}
      </div>
      <span style={{ fontSize: 11, color: 'var(--gray)' }}>일정은 끌어서 옮기고, 빈칸을 누르면 새로 넣어요.</span>
      </>
      )}

      <EventModal event={picked} isNew={isNew} onClose={() => setPicked(null)} />
    </section>
  );
}

/** 월별 보기: 칸을 누르면 그 날 종일 일정 넣기, 날짜 숫자를 누르면 그 주 시간표로 */
function MonthView({ cursor, onEvent, onAdd, onDay }: { cursor: Date; onEvent: (e: CalEvent) => void; onAdd: (d: Date) => void; onDay: (d: Date) => void }) {
  const cells = monthGrid(cursor.getFullYear(), cursor.getMonth());
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', marginBottom: -12 }}>
        {WEEK_SUN.map((w, i) => (
          <span key={w} style={{ fontSize: 12, textAlign: 'center', color: i === 0 ? 'var(--sun)' : i === 6 ? 'var(--blue)' : 'var(--gray)', paddingBottom: 6 }}>
            {w}
          </span>
        ))}
      </div>
      <div className="mon-grid">
        {cells.map((d) => {
          const evs = eventsOn(d).sort((a, b) => Number(!a.allDay) - Number(!b.allDay) || (a.start ?? 0) - (b.start ?? 0));
          const out = d.getMonth() !== cursor.getMonth();
          const dow = d.getDay();
          return (
            <div key={ymd(d)} className={cx('mon-cell', out && 'out', sameDay(d, TODAY) && 'today')} onClick={() => onAdd(d)} title="빈 곳을 누르면 이 날 일정 넣기">
              <button
                className="mon-num"
                style={{ color: out || sameDay(d, TODAY) ? undefined : dow === 0 ? 'var(--sun)' : dow === 6 ? 'var(--blue)' : undefined }}
                onClick={(e) => {
                  e.stopPropagation();
                  onDay(d);
                }}
                title="이 주 시간표 보기"
              >
                {d.getDate()}
              </button>
              {evs.map((e) => (
                <button
                  key={e.id}
                  className="mon-chip"
                  style={{ background: evFill(e) }}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    onEvent(e);
                  }}
                  title={e.title}
                >
                  <i style={{ background: evAcc(e) }} />
                  {!e.allDay && e.start != null && <small style={{ color: '#666', flex: 'none' }}>{hhmm(e.start)}</small>}
                  <span>{e.title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <span style={{ fontSize: 11, color: 'var(--gray)' }}>날짜 숫자를 누르면 그 주 시간표로 가고, 빈 곳을 누르면 일정을 넣어요.</span>
    </>
  );
}
