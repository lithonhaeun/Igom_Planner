'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ACC, CAT_NAME, FILL, MONTH_EN, NOW_MIN, STATUS_STYLE, TODAY, type Block, type CalEvent, type Cat, evFill, evAcc } from '@/lib/data';
import { getEvents, getTodos, newId, toggleTodo, useStore } from '@/lib/store';
import { addDays, cx, dur, hhmm, monthGrid, sameDay, startOfWeek, WEEK_SUN, ymd } from '@/lib/util';
import { BackCircle, Check, ChevronLeft, ChevronRight, Plus } from './Icons';
import PageHeader from './PageHeader';
import BlockModal from './popups/BlockModal';
import EventModal from './popups/EventModal';
import { useEventDrag } from './useEventDrag';
import { BoxGrid, useBoxEdit } from './Today';

export const VIEWS = ['List', 'Month', 'Week', 'Day', 'Year'] as const;
export type View = (typeof VIEWS)[number];
const LABEL: Record<View, string> = { List: 'list', Month: 'Month', Week: 'Week', Day: 'Day', Year: 'Year' };
const DAY_KO = '일월화수목금토';

/** 그 날에 걸쳐 있는 일정 (여러 날 일정 포함) */
export function eventsOn(day: Date) {
  const key = ymd(day);
  return getEvents().filter((e) => {
    if (e.date === key) return true;
    if (!e.span) return false;
    const s = parseDate(e.date);
    return day >= s && day < addDays(s, e.span);
  });
}
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/**
 * 캘린더 패널
 * - 홈: 아래에 Month / Week / Day / Year 탭, 제목(DECEMBER)을 누르면 크게 보기(/calendar)
 * - 크게 보기: 아래에 ⓒ(홈) / list / Month / Week / Day / Year
 */
export default function CalendarPanel({ expanded = false, initialView = 'Month' }: { expanded?: boolean; initialView?: View }) {
  const router = useRouter();
  const [view, setView] = useState<View>(initialView);
  const [cursor, setCursor] = useState(TODAY);
  const [diary, setDiary] = useState(false);
  const [picked, setPicked] = useState<CalEvent | null>(null);
  const [isNew, setIsNew] = useState(false);
  useStore(); // 일정이 바뀌면 다시 그려요
  const pick = (e: CalEvent) => {
    setIsNew(false);
    setPicked(e);
  };
  /** 새 일정: 시간을 주면 1시간짜리, 안 주면 종일 */
  const addAt = (d: Date, start?: number) => {
    setIsNew(true);
    setPicked(
      start == null
        ? { id: newId(), date: ymd(d), title: '', cat: 'E', allDay: true, span: 1 }
        : { id: newId(), date: ymd(d), title: '', cat: 'E', start, end: Math.min(1440, start + 60) },
    );
  };
  const openDay = (d: Date) => {
    setCursor(d);
    setView('Day');
  };
  const views = expanded ? VIEWS : VIEWS.filter((v) => v !== 'List');

  const move = (dir: number) => {
    const c = new Date(cursor);
    if (view === 'Month') c.setMonth(c.getMonth() + dir);
    if (view === 'Week' || view === 'List') c.setDate(c.getDate() + 7 * dir);
    if (view === 'Day') c.setDate(c.getDate() + dir);
    if (view === 'Year') c.setFullYear(c.getFullYear() + dir);
    setCursor(c);
  };

  const listStart = startOfWeek(cursor); // 일요일 시작 (20일 ~ 26일)
  const nav = (
    <div className="nav" style={{ paddingBottom: 6 }}>
      <button className="nav-btn" onClick={() => move(-1)} aria-label="이전">
        <ChevronLeft size={18} />
      </button>
      <button className="nav-btn sm" onClick={() => setCursor(TODAY)}>
        {view === 'Year' ? cursor.getFullYear() : '오늘'}
      </button>
      <button className={cx('nav-btn sm', diary && 'on')} onClick={() => setDiary(!diary)}>
        {diary ? '일기 숨기기' : '일기 보기'}
      </button>
      <button className="nav-btn" onClick={() => move(1)} aria-label="다음">
        <ChevronRight size={18} />
      </button>
    </div>
  );

  const titleText = view === 'Day' ? `${cursor.getMonth() + 1}.${cursor.getDate()}` : view === 'Year' ? '' : MONTH_EN[cursor.getMonth()];
  const sub = view === 'Day' ? `(${DAY_KO[cursor.getDay()]})` : view === 'Year' ? '' : String(cursor.getFullYear());

  return (
    <section className="cal">
      {view === 'List' ? (
        <PageHeader
          title="일정"
          sub={`${listStart.getMonth() + 1}월 ${listStart.getDate()}일 ~ ${addDays(listStart, 6).getDate()}일`}
          onPrev={() => move(-1)}
          onNext={() => move(1)}
          onToday={() => setCursor(TODAY)}
        />
      ) : (
        <header className="cal-head">
          <div className="row nowrap" style={{ alignItems: 'flex-end' }}>
            {expanded || !titleText ? (
              <span className="cal-title">{titleText}</span>
            ) : (
              <Link href="/calendar" className="cal-title" title="캘린더 크게 보기">
                {titleText}
              </Link>
            )}
            {sub && <span className="cal-year">{sub}</span>}
          </div>
          {nav}
        </header>
      )}

      <div className="col" style={{ flex: 1, minHeight: 0 }}>
        {view === 'List' && <ListView start={listStart} onPick={pick} onPickDay={setCursor} />}
        {view === 'Month' && <MonthView cursor={cursor} diary={diary} onPick={pick} onDay={openDay} onAdd={addAt} />}
        {view === 'Week' && <WeekView cursor={cursor} onPick={pick} onDay={openDay} onAdd={addAt} />}
        {view === 'Day' && <DayView cursor={cursor} onPick={pick} onAdd={addAt} />}
        {view === 'Year' && <YearView year={cursor.getFullYear()} onPick={pick} onDay={openDay} />}
      </div>

      <nav className="tabbar">
        {expanded && (
          <div>
            <button onClick={() => router.push('/')} aria-label="홈으로">
              <BackCircle size={20} />
            </button>
          </div>
        )}
        {views.map((v) => (
          <div key={v}>
            <button className={cx('pill', v === view && 'on')} onClick={() => setView(v)}>
              {LABEL[v]}
            </button>
          </div>
        ))}
      </nav>
      <EventModal event={picked} isNew={isNew} onClose={() => setPicked(null)} />
    </section>
  );
}

/* ---------------- Month (여러 날 일정은 한 줄로 이어서) ---------------- */
export type Lane = { e: CalEvent; col: number; span: number; lane: number };

export function weekLanes(days: Date[]): Lane[] {
  const start = days[0];
  const end = addDays(start, 7);
  const items = getEvents().filter((e) => {
    const s = parseDate(e.date);
    const eEnd = addDays(s, e.span ?? 1);
    return s < end && eEnd > start;
  })
    .map((e) => {
      const s = parseDate(e.date);
      const col = Math.max(0, Math.round((s.getTime() - start.getTime()) / 864e5));
      const last = Math.min(6, Math.round((addDays(s, e.span ?? 1).getTime() - start.getTime()) / 864e5) - 1);
      return { e, col, span: last - col + 1 };
    })
    .sort((a, b) => a.col - b.col || b.span - a.span || (a.e.start ?? -1) - (b.e.start ?? -1));
  const used: boolean[][] = [];
  return items.map((it) => {
    let lane = 0;
    while (used[lane]?.slice(it.col, it.col + it.span).some(Boolean)) lane++;
    used[lane] = used[lane] ?? Array(7).fill(false);
    for (let i = it.col; i < it.col + it.span; i++) used[lane][i] = true;
    return { ...it, lane };
  });
}

type Handlers = { onPick: (e: CalEvent) => void; onDay: (d: Date) => void; onAdd: (d: Date, start?: number) => void };

function MonthView({ cursor, diary, onPick, onDay, onAdd }: { cursor: Date; diary: boolean } & Handlers) {
  const days = monthGrid(cursor.getFullYear(), cursor.getMonth());
  const weeks = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { diary: diaries } = useStore();
  return (
    <div className="col" style={{ flex: 1, minHeight: 0 }}>
      <div className="wk-labels">
        {WEEK_SUN.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="col scroll" style={{ flex: 1 }}>
        {weeks.map((week, wi) => (
          <div key={wi} className="mweek">
            {week.map((d, i) => {
              const inM = d.getMonth() === cursor.getMonth();
              const today = sameDay(d, TODAY);
              const dia = diary && inM ? diaries.find((x) => x.date === ymd(d)) : undefined;
              return (
                <div
                  key={i}
                  className="mday clickable"
                  title="누르면 Day 보기, 두 번 누르면 일정 추가"
                  onClick={() => {
                    if (clickTimer.current) clearTimeout(clickTimer.current);
                    clickTimer.current = setTimeout(() => onDay(d), 230);
                  }}
                  onDoubleClick={() => {
                    if (clickTimer.current) clearTimeout(clickTimer.current);
                    onAdd(d);
                  }}
                >
                  <button
                    className="mday-add"
                    aria-label="이 날 일정 추가"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onAdd(d);
                    }}
                  >
                    <Plus size={14} />
                  </button>
                  <span className={cx('mday-num', !inM && 'muted', today && 'today')}>{d.getDate()}</span>
                  {dia && (
                    <span className="chip" style={{ marginTop: 'auto', marginBottom: 6, alignSelf: 'flex-start', marginLeft: 6, fontSize: 11, background: STATUS_STYLE[dia.status][0], color: STATUS_STYLE[dia.status][1] }}>
                      {dia.status} · {dia.title}
                    </span>
                  )}
                </div>
              );
            })}
            {weekLanes(week)
              .filter((l) => l.lane < (diary ? 2 : 4))
              .map((l) => (
                <button
                  key={l.e.id + wi}
                  className="echip"
                  onClick={() => onPick(l.e)}
                  style={{
                    top: 46 + l.lane * 23,
                    left: `calc(${(l.col * 100) / 7}% + 5px)`,
                    width: `calc(${(l.span * 100) / 7}% - 10px)`,
                    background: evFill(l.e),
                  }}
                >
                  <i style={{ background: evAcc(l.e) }} />
                  <span>
                    {l.e.start != null ? hhmm(l.e.start) + ' ' : ''}
                    {l.e.title}
                  </span>
                </button>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Week ---------------- */

function WeekView({ cursor, onPick, onDay, onAdd }: { cursor: Date } & Handlers) {
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  // 6시~24시를 스크롤 없이 한 화면에: 남은 높이를 재서 한 시간 높이를 정해요
  const H0 = 6, H1 = 24, GUT = 30;
  const box = useRef<HTMLDivElement>(null);
  const [rh, setRh] = useState(28);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setRh(Math.max(18, (el.clientHeight - 2) / (H1 - H0)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const lanes = weekLanes(days).filter((l) => l.e.allDay);
  const laneCount = Math.max(1, ...lanes.map((l) => l.lane + 1));
  const col = (i: number) => `calc(${GUT}px + (100% - ${GUT}px) * ${i / 7})`;
  const colW = `calc((100% - ${GUT}px) / 7)`;
  const todayIdx = days.findIndex((d) => sameDay(d, TODAY));
  // 끌어서 옮기기 · 위아래 모서리로 시간 조정
  const dragger = useEventDrag({ rh, colW: () => ((box.current?.clientWidth ?? 700) - GUT) / 7, onOpen: onPick });
  return (
    <div className="col" style={{ flex: 1, minHeight: 0, padding: '0 12px 8px' }}>
      {/* 요일 + 날짜 (누르면 Day 보기) */}
      <div style={{ display: 'grid', gridTemplateColumns: `${GUT}px repeat(7, 1fr)`, flex: 'none' }}>
        <span />
        {days.map((d, i) => {
          const today = sameDay(d, TODAY);
          const c = i === 0 ? 'var(--sun)' : i === 6 ? 'var(--blue)' : undefined;
          return (
            <button key={i} className="col clickable" style={{ alignItems: 'center', gap: 2, padding: '6px 0 4px' }} onClick={() => onDay(d)} title="Day 보기">
              <span style={{ fontSize: 10, color: c ?? 'var(--gray)' }}>{WEEK_SUN[i]}</span>
              <span className="num-font" style={{ fontSize: 16, width: 24, height: 24, borderRadius: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: today ? 'var(--ink)' : undefined, color: today ? '#fff' : c }}>{d.getDate()}</span>
            </button>
          );
        })}
      </div>
      {/* 종일 */}
      <div style={{ position: 'relative', height: 8 + laneCount * 20, flex: 'none', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
        <span style={{ position: 'absolute', left: 0, top: 6, fontSize: 9, color: 'var(--gray)' }}>종일</span>
        {lanes.map((l) => (
          <button key={l.e.id} className="row" onClick={() => onPick(l.e)} style={{ position: 'absolute', top: 4 + l.lane * 20, height: 18, left: `calc(${col(l.col)} + 3px)`, width: `calc(${colW} * ${l.span} - 6px)`, background: evFill(l.e), borderRadius: 4, gap: 6, padding: '0 6px', fontSize: 11, overflow: 'hidden' }}>
            <i style={{ width: 3, height: 11, borderRadius: 2, background: evAcc(l.e), flex: 'none' }} />
            <span className="ellipsis">{l.e.title}</span>
          </button>
        ))}
      </div>
      {/* 시간 칸 */}
      <div ref={box} style={{ flex: 1, minHeight: 0, position: 'relative', marginTop: 6 }}>
        {todayIdx >= 0 && <div style={{ position: 'absolute', top: 0, height: (H1 - H0) * rh, left: col(todayIdx), width: colW, background: '#f7f7f5' }} />}
        {Array.from({ length: H1 - H0 + 1 }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: GUT, right: 0, top: i * rh, height: 1, background: 'var(--line)' }}>
            {i > 0 && i < H1 - H0 && <span style={{ position: 'absolute', left: -GUT, top: -6, width: GUT - 8, textAlign: 'right', fontSize: 9.5, color: 'var(--gray)' }}>{H0 + i}</span>}
          </div>
        ))}
        {days.map((d, i) => (
          <div
            key={i}
            className="clickable"
            title="빈 곳을 누르면 그 시간에 일정 추가"
            style={{ position: 'absolute', top: 0, height: (H1 - H0) * rh, left: col(i), width: colW, borderLeft: '1px solid #efefef' }}
            onClick={(ev) => {
              if (ev.target !== ev.currentTarget) return;
              const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top;
              onAdd(d, Math.min(23 * 60 + 30, H0 * 60 + Math.floor(((y / rh) * 60) / 30) * 30));
            }}
          >
            {eventsOn(d)
              .filter((e) => e.start != null && e.end! > H0 * 60)
              .map((e) => {
                const pv = dragger.preview(e);
                const s0 = Math.max(pv.s, H0 * 60);
                const h = ((pv.e - s0) / 60) * rh;
                const on = dragger.active(e);
                return (
                  <div
                    key={e.id}
                    role="button"
                    tabIndex={0}
                    {...dragger.handlers(e)}
                    className={cx('wk-ev', on && 'dragging')}
                    style={{ top: ((s0 - H0 * 60) / 60) * rh + 1, height: Math.max(15, h - 2), background: evFill(e), borderColor: evAcc(e), padding: '1px 3px 0 5px', transform: on ? `translateX(${dragger.shiftX(e)}px)` : undefined }}
                  >
                    <span className="wk-edge top" data-edge="top" title="끌어서 시작 시간 바꾸기" />
                    <b style={{ fontSize: 10.5 }}>{e.title}</b>
                    {(h >= 34 || on) && (
                      <small style={{ fontSize: 9 }}>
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
          <div style={{ position: 'absolute', top: ((NOW_MIN - H0 * 60) / 60) * rh, left: col(todayIdx), width: colW, height: 2, background: 'var(--sun)', pointerEvents: 'none' }}>
            <i style={{ position: 'absolute', left: -4, top: -3, width: 8, height: 8, borderRadius: 4, background: 'var(--sun)' }} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- Day: 남은 시간 + 예상 일정 + 타임박스 ---------------- */
function DayView({ cursor, onPick, onAdd }: { cursor: Date; onPick: (e: CalEvent) => void; onAdd: (d: Date, start?: number) => void }) {
  const isToday = sameDay(cursor, TODAY);
  const left = isToday ? 24 * 60 - NOW_MIN - 1 : 24 * 60;
  const [actionsOnly, setActionsOnly] = useState(false);
  const { onCell, modal, store } = useBoxEdit();
  // 오늘은 예상 일정, 다른 날은 그 날의 캘린더 일정
  const dayEvents = eventsOn(cursor).filter((e) => e.start != null);
  const rows: { b: Block; idx: number; ev?: CalEvent }[] = isToday
    ? store.dayplan.map((b, idx) => ({ b, idx }))
    : dayEvents.map((ev, idx) => ({ b: [ev.start!, ev.end!, ev.title, ev.cat] as Block, idx, ev }));
  const plan = actionsOnly ? rows.filter((r) => r.b[3] === 'P') : rows;
  const boxBlocks: Block[] = isToday ? store.plan : dayEvents.map((e) => [e.start!, e.end!, e.title, e.cat]);
  const [editRow, setEditRow] = useState<number | null>(null);
  return (
    <div className="col" style={{ flex: 1, minHeight: 0 }}>
      <div className="row" style={{ height: 40, flex: 'none', padding: '0 14px', borderBottom: '1px solid var(--line)', fontSize: 14 }}>
        남은 시간: {Math.floor(left / 60)}h {left % 60}m
        <span className="grow" />
        <button className="btn-o" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} onClick={() => onAdd(cursor, isToday ? Math.ceil(NOW_MIN / 30) * 30 : 540)}>
          <Plus size={14} /> 일정 추가
        </button>
      </div>
      <div className="row stack" style={{ flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        <div className="col" style={{ flex: 1, minWidth: 0, borderRight: '1px solid var(--line)' }}>
          <div className="g" style={{ fontSize: 10, textAlign: 'center', padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            예상 일정
          </div>
          <div className="scroll" style={{ flex: 1 }}>
            {plan.length === 0 && (
              <button className="sched" style={{ color: 'var(--gray)', fontSize: 14, justifyContent: 'center' }} onClick={() => onAdd(cursor, 540)}>
                이 날은 시간 일정이 없어요. 눌러서 추가
              </button>
            )}
            {plan.map(({ b: [s, e, label, c], idx, ev }) => {
              const now = isToday && NOW_MIN >= s && NOW_MIN < e;
              const sub = CAT_NAME[c];
              return (
                <button key={`${s}-${idx}`} className="sched" onClick={() => (ev ? onPick(ev) : setEditRow(idx))} style={{ background: now ? '#f6dadb' : undefined }}>
                  <i style={{ background: ACC[c] }} />
                  <div className="col grow">
                    <b>{label}</b>
                    <small>
                      {hhmm(s)} ~ {hhmm(e)}  {sub}
                    </small>
                  </div>
                  <span className="d">{dur(e - s)}</span>
                </button>
              );
            })}
          </div>
          <div className="row" style={{ gap: 6, padding: 6 }}>
            <button className="btn-o grow" style={{ borderStyle: 'dashed', color: '#777' }} onClick={() => setActionsOnly(true)}>
              행동만 보기
            </button>
            <button className="btn-o grow" onClick={() => setActionsOnly(false)}>
              모두 보기
            </button>
          </div>
        </div>
        <div className="col" style={{ flex: 1, minWidth: 0 }}>
          <div className="g" style={{ fontSize: 10, textAlign: 'center', padding: '6px 0' }}>
            타임박스
          </div>
          <div className="scroll" style={{ flex: 1, padding: '0 6px 6px' }}>
            <BoxGrid blocks={boxBlocks} hours onCell={isToday ? onCell('plan') : (min, i) => (i >= 0 ? onPick(dayEvents[i]) : onAdd(cursor, min))} />
          </div>
        </div>
      </div>
      {modal}
      <DayPlanModal index={editRow} onClose={() => setEditRow(null)} />
    </div>
  );
}

function DayPlanModal({ index, onClose }: { index: number | null; onClose: () => void }) {
  const { dayplan } = useStore();
  const target = useMemo(() => (index == null ? null : { list: 'dayplan' as const, index, block: dayplan[index] }), [index]); // eslint-disable-line react-hooks/exhaustive-deps
  return <BlockModal target={target} onClose={onClose} />;
}

/* ---------------- Year (큰 칸을 가로로 넘겨요) ---------------- */
const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const YC = 150;

function YearView({ year, onPick, onDay }: { year: number; onPick: (e: CalEvent) => void; onDay: (d: Date) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && year === TODAY.getFullYear()) ref.current.scrollLeft = (TODAY.getDate() - 5) * YC;
  }, [year]);
  return (
    <div ref={ref} style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `62px repeat(31, ${YC}px)`, gridAutoRows: 'minmax(46px, 1fr)', minHeight: '100%', width: 'max-content' }}>
        {Array.from({ length: 12 }, (_, m) => {
          const last = new Date(year, m + 1, 0).getDate();
          return (
            <Fragment key={m}>
              <div style={{ position: 'sticky', left: 0, zIndex: 1, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, borderRight: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
                {MONTH_SHORT[m]}
              </div>
              {Array.from({ length: 31 }, (_, i) => {
                const day = new Date(year, m, i + 1);
                const valid = i < last;
                const wk = valid && (day.getDay() === 0 || day.getDay() === 6);
                const today = valid && sameDay(day, TODAY);
                return (
                  <div key={i} className={cx('col', valid && 'clickable')} onClick={() => valid && onDay(day)} style={{ borderRight: '1px solid var(--line)', borderBottom: '1px solid var(--line)', background: !valid ? '#f7f7f7' : wk ? '#efefef' : '#fff', padding: 4, gap: 2, minWidth: 0 }}>
                    {valid && (
                      <span className={today ? 'today-badge' : ''} style={today ? { width: 18, height: 18, fontSize: 10, alignSelf: 'flex-end' } : { alignSelf: 'flex-end', fontSize: 10, color: wk ? '#aaa' : '#444' }}>
                        {i + 1}
                      </span>
                    )}
                    {valid &&
                      eventsOn(day)
                        .slice(0, 2)
                        .map((e) => (
                          <span
                            key={e.id}
                            className="row ellipsis"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onPick(e);
                            }}
                            style={{ cursor: 'pointer', gap: 4, height: 14, padding: '0 4px', borderRadius: 3, background: evFill(e), fontSize: 9, color: '#333' }}>
                            <i style={{ width: 2, height: 9, background: evAcc(e), flex: 'none' }} />
                            {e.start != null ? hhmm(e.start) + ' ' : ''}
                            {e.title}
                          </span>
                        ))}
                  </div>
                );
              })}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- List (일정): 작은 달력 + 7일 ---------------- */
type Item = { key: string; time: number; label: string; title: string; cat?: Cat; todo?: boolean; done?: boolean; ev?: CalEvent };

const parseTime = (t?: string) => {
  const m = t && /(오전|오후) (\d+)(?::(\d+))?/.exec(t);
  if (!m) return 9999;
  return ((Number(m[2]) % 12) + (m[1] === '오후' ? 12 : 0)) * 60 + Number(m[3] || 0);
};
const koTime = (min: number) => {
  const h = Math.floor(min / 60);
  const mm = min % 60;
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}${mm ? ':' + String(mm).padStart(2, '0') : '시'}`;
};

function itemsOn(day: Date): Item[] {
  const evs: Item[] = eventsOn(day)
    .filter((e) => !(e.allDay && e.span == null && e.title === '종일'))
    .map((e) => ({ key: e.id, time: e.allDay ? -1 : e.start!, label: e.allDay ? '종일' : koTime(e.start!), title: e.title, cat: e.cat, ev: e }));
  // 오늘 끝낸 할일도 잠깐 흐리게 보여요 (store 할일과 같아요)
  const todos: Item[] = getTodos().filter((t) => t.date === ymd(day) && !t.isEvent).map((t) => {
    const min = parseTime(t.time);
    return { key: t.id, time: min, label: min < 9999 ? koTime(min) : '', title: t.title, todo: true, done: t.done };
  });
  return [...evs.sort((a, b) => a.time - b.time), ...todos.sort((a, b) => a.time - b.time)];
}

function ListView({ start, onPick, onPickDay }: { start: Date; onPick: (e: CalEvent) => void; onPickDay: (d: Date) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  useStore(); // 할일을 체크하면 다시 그려요
  return (
    <div className="list-grid scroll">
      <div className="list-cell" style={{ alignItems: 'stretch', justifyContent: 'center', gap: 10, padding: '10px 12px' }}>
        <div className="row nowrap" style={{ alignItems: 'flex-end', gap: 8, justifyContent: 'center' }}>
          <span style={{ fontSize: 24, lineHeight: 1, color: 'var(--ink2)' }}>{MONTH_EN[start.getMonth()]}</span>
          <span className="g" style={{ fontSize: 14 }}>
            {start.getFullYear()}
          </span>
        </div>
        <SundayMiniMonth year={start.getFullYear()} month={start.getMonth()} weekStart={start} onPick={onPickDay} />
      </div>
      {days.map((d) => {
        const items = itemsOn(d);
        const today = sameDay(d, TODAY);
        const sun = d.getDay() === 0;
        return (
          <div key={ymd(d)} className="list-cell">
            <div className="row nowrap" style={{ gap: 8, paddingBottom: 6 }}>
              {today ? (
                <span className="today-badge" style={{ width: 24, height: 24, fontSize: 14 }}>
                  {d.getDate()}
                </span>
              ) : (
                <span style={{ fontSize: 15, color: sun ? 'var(--sun)' : undefined }}>{d.getDate()}</span>
              )}
              <span style={{ fontSize: 14, color: sun ? 'var(--sun)' : undefined }}>{DAY_KO[d.getDay()]}</span>
              <span className="g" style={{ fontSize: 11 }}>
                {items.length}개
              </span>
            </div>
            {items.map((it) =>
              it.todo ? (
                <button key={it.key} className="agenda todo" onClick={() => toggleTodo(it.key)} style={{ opacity: it.done ? 0.45 : 1 }}>
                  <span className="ring16">{it.done && <Check size={10} />}</span>
                  <span className="t">{it.label}</span>
                  <span className="n" style={{ textDecoration: it.done ? 'line-through' : undefined }}>
                    {it.title}
                  </span>
                </button>
              ) : (
                <button key={it.key} className="agenda" onClick={() => it.ev && onPick(it.ev)} style={{ background: it.ev ? evFill(it.ev) : FILL[it.cat!] }}>
                  <i style={{ background: it.ev ? evAcc(it.ev) : ACC[it.cat!] }} />
                  <span className="t">{it.label}</span>
                  <span className="n">{it.title}</span>
                </button>
              ),
            )}
          </div>
        );
      })}
    </div>
  );
}

function SundayMiniMonth({ year, month, weekStart, onPick }: { year: number; month: number; weekStart: Date; onPick: (d: Date) => void }) {
  const first = new Date(year, month, 1);
  const start = addDays(first, -first.getDay());
  const total = Math.ceil((first.getDay() + new Date(year, month + 1, 0).getDate()) / 7) * 7;
  const days = useMemo(() => Array.from({ length: total }, (_, i) => addDays(start, i)), [total, start.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="col" style={{ gap: 2 }}>
      <div className="row">
        {DAY_KO.split('').map((w, i) => (
          <span key={w} style={{ flex: 1, height: 20, textAlign: 'center', fontSize: 11, color: i === 0 ? 'var(--sun)' : '#555' }}>
            {w}
          </span>
        ))}
      </div>
      {Array.from({ length: total / 7 }, (_, r) => {
        const row = days.slice(r * 7, r * 7 + 7);
        return (
          <div key={r} className="row" style={{ borderRadius: 6, background: ymd(row[0]) === ymd(weekStart) ? '#f0f0f0' : undefined }}>
            {row.map((d, i) => {
              const inM = d.getMonth() === month;
              const today = sameDay(d, TODAY);
              return (
                <button key={i} onClick={() => onPick(d)} style={{ flex: 1, minWidth: 0, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: !inM ? '#c4c4c4' : i === 0 ? 'var(--sun)' : '#333' }}>
                  {today ? (
                    <span className="today-badge" style={{ width: 22, height: 22, fontSize: 12 }}>
                      {d.getDate()}
                    </span>
                  ) : (
                    d.getDate()
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
