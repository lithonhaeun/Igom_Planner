'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AREAS, CAT_NAME, LIFE_AREAS, FILL, NOW_MIN, TODAY, goalYear, type Block, type Diary, type Status, type Todo } from '@/lib/data';
import { addDday, deleteDday, setGoal, toggleTodo, useStore } from '@/lib/store';
import { addDays, koDay, ymd } from '@/lib/util';
import { CheckItem, SectionHead } from '../Kit';
import { photosOf } from '../DiaryPhotos';
import { GithubGrass, NowCard, StudyMonth } from './Study';
import BlockModal, { type BlockTarget } from '../popups/BlockModal';
import TodoModal from '../popups/TodoModal';
import { Check, X } from '../Icons';

const todayKey = ymd(TODAY);
const DAY_MS = 864e5;
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY_MS);

export const todoMeta = (t: Todo) => (t.isEvent ? `${t.time ?? ''} 일정`.trim() : [t.time, t.tag].filter(Boolean).join(' '));

/* =================== 왼쪽: 날짜 · 생활계획표 · 할 일 =================== */
export function PlanColumn() {
  const { dayplan, todos } = useStore();
  const [edit, setEdit] = useState<BlockTarget | null>(null);
  const [picked, setPicked] = useState<Todo | null>(null);
  const open = todos.filter((t) => t.date === todayKey && !t.done);

  return (
    <section className="c h-plan">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <span style={{ fontSize: 44, lineHeight: 1 }}>{TODAY.getFullYear()}</span>
        <div className="col nowrap" style={{ alignItems: 'flex-end', gap: 2, paddingBottom: 4 }}>
          <span style={{ fontSize: 14 }}>
            {TODAY.getMonth() + 1}월 {TODAY.getDate()}일 {koDay(TODAY)}요일
          </span>
        </div>
      </div>

      <SectionHead title="생활계획표" meta="기본 하루 바꾸기" onMeta={() => setEdit({ list: 'dayplan', index: -1, block: [1080, 1110, '', 'U'] })} />
      <DayClock blocks={dayplan} onPick={setEdit} />

      <SectionHead title="할 일" meta={`${open.length}개 남음`} href="/todo" />
      <div className="col">
        {open.length === 0 && <span style={{ fontSize: 14, color: 'var(--gray)', padding: '10px 0' }}>오늘 할 일을 다 했어요!</span>}
        {open.map((t) => (
          <CheckItem key={t.id} title={t.title} meta={todoMeta(t)} onToggle={() => toggleTodo(t.id)} onOpen={() => setPicked(t)} />
        ))}
      </div>

      <BlockModal target={edit} onClose={() => setEdit(null)} />
      <TodoModal todo={picked} onClose={() => setPicked(null)} onToggle={(id) => { toggleTodo(id); setPicked(null); }} />
    </section>
  );
}

/** 24시간 원 (위가 0시). 칸을 누르면 고치고, 빈 시간을 누르면 새로 넣어요 */
function DayClock({ blocks, onPick }: { blocks: Block[]; onPick: (t: BlockTarget) => void }) {
  const W = 340, H = 346, cx = 170, cy = 173, R = 124;
  const pt = (min: number, r: number) => {
    const a = (min / 1440) * Math.PI * 2 - Math.PI / 2;
    // 서버와 브라우저의 소수 끝자리가 달라지지 않게 반올림
    return [Math.round((cx + r * Math.cos(a)) * 100) / 100, Math.round((cy + r * Math.sin(a)) * 100) / 100];
  };
  const arc = (s: number, e: number) => {
    const [x1, y1] = pt(s, R);
    const [x2, y2] = pt(e, R);
    return `M${cx},${cy} L${x1},${y1} A${R},${R} 0 ${e - s > 720 ? 1 : 0} 1 ${x2},${y2} Z`;
  };
  // 빈 시간
  const gaps: [number, number][] = [];
  let at = 0;
  [...blocks].sort((a, b) => a[0] - b[0]).forEach((b) => {
    if (b[0] > at) gaps.push([at, b[0]]);
    at = Math.max(at, b[1]);
  });
  if (at < 1440) gaps.push([at, 1440]);
  const label = (s: number, e: number, text: string, key: string) => {
    const len = e - s;
    if (len < 50) return null;
    const [x, y] = pt((s + e) / 2, len >= 300 ? R * 0.5 : R * 0.68);
    const size = len >= 360 ? 24 : len >= 240 ? 21 : len >= 120 ? 17 : 15;
    const lines = len < 180 && text.length > 3 && text.includes(' ') ? text.split(' ') : [text];
    return (
      <text key={key} x={x} y={y - ((lines.length - 1) * size) / 2} fontSize={size} textAnchor="middle" dominantBaseline="middle" fill="#161616" style={{ pointerEvents: 'none' }}>
        {lines.map((l, i) => (
          <tspan key={i} x={x} dy={i ? size : 0}>
            {l}
          </tspan>
        ))}
      </text>
    );
  };
  const [hx, hy] = pt(NOW_MIN, R - 8);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: 215, alignSelf: 'center', flex: 'none' }} role="img" aria-label="24시간 생활계획표">
      <circle cx={cx} cy={cy} r={R} fill="#fff" />
      {blocks.map((b, i) => (
        <path key={i} d={arc(b[0], b[1])} fill={FILL[b[3]]} stroke="#161616" strokeWidth={1} className="clickable" onClick={() => onPick({ list: 'dayplan', index: i, block: b })}>
          <title>{`${b[2] || CAT_NAME[b[3]]} · 누르면 고쳐요`}</title>
        </path>
      ))}
      {gaps.map(([s, e], i) => (
        <path key={'g' + i} d={arc(s, e)} fill="#fff" stroke="#161616" strokeWidth={1} className="clickable" onClick={() => onPick({ list: 'dayplan', index: -1, block: [s, e, '', 'U'] })}>
          <title>빈 시간 · 누르면 일정을 넣어요</title>
        </path>
      ))}
      {blocks.map((b, i) => label(b[0], b[1], b[2] || CAT_NAME[b[3]], 'l' + i))}
      {gaps.map(([s, e], i) => label(s, e, '자유 시간', 'gl' + i))}
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#161616" strokeWidth={1.2} />
      {Array.from({ length: 24 }, (_, h) => {
        const major = h % 6 === 0;
        const [x1, y1] = pt(h * 60, R);
        const [x2, y2] = pt(h * 60, R - (major ? 10 : 6));
        const [tx, ty] = pt(h * 60, R + (major ? 20 : 15));
        return (
          <g key={h}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#161616" strokeWidth={1} />
            <text x={tx} y={ty} fontSize={major ? 24 : 15} fill={major ? '#161616' : '#666'} textAnchor="middle" dominantBaseline="middle">
              {h === 0 ? 24 : h}
            </text>
          </g>
        );
      })}
      <line x1={cx} y1={cy} x2={hx} y2={hy} stroke="#d9534f" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={3.5} fill="#161616" />
    </svg>
  );
}

/* =================== 오른쪽: 오늘 챙기기 =================== */
const toDate = (k: string) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10)));

export function CareColumn() {
  const { ddays } = useStore();
  const [adding, setAdding] = useState<{ name: string; date: string } | null>(null);

  return (
    <section className="c h-care">
      <SectionHead title="오늘 챙기기" meta={`${TODAY.getMonth() + 1}월 ${TODAY.getDate()}일 ${koDay(TODAY)}요일`} />

      <NowCard />

      <div className="care-g">
      <SectionHead title="디데이" meta="+ 넣기" onMeta={() => setAdding({ name: '', date: ymd(addDays(TODAY, 7)) })} />
      <div className="col" style={{ marginTop: -8 }}>
        {adding && (
          <form
            className="lrow"
            style={{ gap: 8 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!adding.name.trim() || !adding.date) return;
              addDday({ name: adding.name.trim(), date: adding.date });
              setAdding(null);
            }}
          >
            <input className="ci-input" autoFocus placeholder="이름" value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} />
            <input type="date" value={adding.date} onChange={(e) => setAdding({ ...adding, date: e.target.value })} style={{ border: '1px solid var(--line)', borderRadius: 6, fontSize: 12, padding: '3px 6px' }} />
            <button type="submit" aria-label="넣기">
              <Check size={18} />
            </button>
          </form>
        )}
        {!ddays.length && !adding && <span className="g" style={{ fontSize: 11, padding: '6px 0' }}>+ 넣기로 기다리는 날을 넣어 보세요</span>}
        {ddays.map((dd) => {
          const d = { ...dd, date: toDate(dd.date) };
          const n = daysBetween(TODAY, d.date);
          return (
            <div key={d.id} className="lrow" style={{ padding: '6px 0', gap: 8 }}>
              <div className="col" style={{ gap: 1 }}>
                <span style={{ fontSize: 12 }}>{d.name}</span>
                <span style={{ fontSize: 10, color: 'var(--gray)' }}>
                  {d.date.getMonth() + 1}월 {d.date.getDate()}일 ({koDay(d.date)})
                </span>
              </div>
              <span className="grow" />
              <span className={`dday-num${n <= 7 ? ' near' : ''}`}>{n === 0 ? 'D-DAY' : n > 0 ? `D-${n}` : `D+${-n}`}</span>
              <button aria-label="지우기" style={{ color: '#c4c4c4' }} onClick={() => deleteDday(d.id)}>
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
      </div>

      <StudyMonth />
      <GithubGrass />
    </section>
  );
}

/* =================== 아래: 꼭 할 일 10 · 성적표 · 일기 365칸 =================== */
export function GoalsColumn() {
  const { goals: all } = useStore();
  const year = goalYear(TODAY);
  const goals = Array.from({ length: 10 }, (_, i) => all[year]?.[i] ?? { text: '', done: false });
  const done = goals.filter((g) => g.done).length;
  return (
    <section className="c h-goals">
      <SectionHead title={`${year} 꼭 할 일 10`} meta={`${done} / 10`} />
      <div className="col" style={{ marginTop: -8 }}>
        {goals.map((g, i) => (
          <div key={i} className={`ci${g.done ? ' done' : ''}`} style={{ gap: 12 }}>
            <span style={{ fontSize: 12, color: '#666', width: 14 }}>{i + 1}</span>
            <input
              className="ci-input"
              value={g.text}
              placeholder={i === 0 ? '올해 이것만은 꼭' : ''}
              onChange={(e) => setGoal(year, i, { text: e.target.value })}
              style={{ textDecoration: g.done ? 'line-through' : undefined, color: g.done ? 'var(--gray)' : undefined }}
            />
            <button className="ci-ring" aria-label="이뤘어요" onClick={() => setGoal(year, i, { done: !g.done })}>
              {g.done && <Check size={18} />}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 시간의 방향: 일기에 매긴 영역 점수(1~7)의 이번 달 평균 (지난달은 점선) */
export function AreaRadarColumn() {
  const { diary } = useStore();
  const keys = Object.keys(AREAS);
  const mk = (y: number, m: number) => { const d = new Date(y, m, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const thisKey = mk(TODAY.getFullYear(), TODAY.getMonth());
  const prevKey = mk(TODAY.getFullYear(), TODAY.getMonth() - 1);
  // 그 달 일기에 매긴 점수(1~7)의 영역별 평균. 점수가 없는 영역은 0
  const avg = (key: string) =>
    keys.map((a) => {
      const v = diary.filter((d) => d.date.startsWith(key) && typeof d.scores?.[a] === 'number').map((d) => d.scores![a]);
      return v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0;
    });
  const now = avg(thisKey);
  const prev = avg(prevKey);
  const AREA_TODAY = now.map((v) => v / 7);
  const AREA_AVG = prev.map((v) => v / 7);
  const empty = !now.some(Boolean) && !prev.some(Boolean);
  const scoredDays = diary.filter((d) => d.date.startsWith(thisKey) && Object.keys(d.scores ?? {}).length).length;
  const n = LIFE_AREAS.length, cx = 180, cy = 118, R = 92;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [Math.round((cx + Math.cos(a) * R * v) * 10) / 10, Math.round((cy + Math.sin(a) * R * v) * 10) / 10];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(',')).join(' ');
  return (
    <section className="c h-grade">
      <SectionHead title="시간의 방향" meta={`일기 점수 평균 · 7점 만점 · ${scoredDays}일`} />
      <svg viewBox="0 0 360 236" width="100%" style={{ maxHeight: 236, flex: 'none' }} role="img" aria-label="시간의 방향 레이더 차트">
        {[0.25, 0.5, 0.75, 1].map((s) => (
          <polygon key={s} points={poly(Array(n).fill(s))} fill="none" stroke="#D6D3C8" strokeWidth={1} />
        ))}
        {LIFE_AREAS.map((_, i) => {
          const [x, y] = pt(i, 1);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#D6D3C8" strokeWidth={1} />;
        })}
        {!empty && <polygon points={poly(AREA_AVG)} fill="#B9B1E3" fillOpacity={0.25} stroke="#8E86CF" strokeWidth={1.6} strokeDasharray="4 3" />}
        {!empty && <polygon points={poly(AREA_TODAY)} fill="#E8A9AC" fillOpacity={0.45} stroke="#C9727A" strokeWidth={1.8} />}
        {empty && (
          <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fill="#999">
            일기에 영역 점수를 매기면 채워져요
          </text>
        )}
        {LIFE_AREAS.map((l, i) => {
          const [x, y] = pt(i, 1.17);
          const label = now[i] ? `${l} ${now[i].toFixed(1)}` : l;
          return (
            <text key={l} x={x} y={y + 4} textAnchor={x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle'} fontSize={11} fill="#555">
              {label}
            </text>
          );
        })}
      </svg>
      <div className="row" style={{ gap: 14, fontSize: 10.5, color: '#666' }}>
        <span className="row" style={{ gap: 5 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: '#C9727A' }} />
          이번 달
        </span>
        <span className="row" style={{ gap: 5 }}>
          <i style={{ width: 12, height: 12, borderRadius: 3, background: '#8E86CF' }} />
          지난달
        </span>
      </div>
    </section>
  );
}

const GRADES = ['수', '우', '미', '양', '가'];
const START_GRADES = [1, 2, 0, 0, 3, 1, 2, 1];
export function GradeColumn() {
  const [grades, setGrades] = useState(START_GRADES);
  const areas = Object.keys(AREAS);
  return (
    <section className="c h-grade">
      <SectionHead title={`${TODAY.getMonth() + 1}월 시간의 방향 성적표`} meta="8가지 영역" />
      <div className="col" style={{ marginTop: -8 }}>
        {areas.map((a, i) => (
          <div key={a} className="row" style={{ padding: '4px 0', borderBottom: '1px solid var(--line)', gap: 2 }}>
            <span style={{ fontSize: 12 }} className="grow ellipsis">
              {a}
            </span>
            {GRADES.map((g, j) => (
              <button key={g} className={`grade${grades[i] === j ? ' on' : ''}`} onClick={() => setGrades(grades.map((x, k) => (k === i ? j : x)))}>
                {g}
              </button>
            ))}
          </div>
        ))}
      </div>
      <span style={{ fontSize: 10.5, color: 'var(--gray)' }}>이번 달 나한테 점수를 매겨 보세요. 레포트의 &quot;시간의 방향&quot;과 같은 영역이에요.</span>
    </section>
  );
}

const CELL: Record<Status, string> = { '갓생!': '#9CC3DA', 노력했다: '#C5DB98', 놀았다: '#D4D4D0' };
export function DiaryYearColumn() {
  const router = useRouter();
  const { diary } = useStore();
  const [view, setView] = useState<'365칸' | '이번 달'>('365칸');
  const y = TODAY.getFullYear();
  const status = new Map<string, Status>();
  diary.forEach((d) => d.date.startsWith(String(y)) && status.set(d.date, d.status));
  const written = status.size;
  const total = (new Date(y, 11, 31).getTime() - new Date(y, 0, 1).getTime()) / DAY_MS + 1;
  const toggle = (
    <span className="seg sm" style={{ display: 'inline-flex' }}>
      {(['365칸', '이번 달'] as const).map((v) => (
        <button key={v} className={v === view ? 'on' : ''} onClick={() => setView(v)} style={{ fontSize: 10.5, padding: '2px 8px' }}>
          {v}
        </button>
      ))}
    </span>
  );

  if (view === '이번 달') return (
    <section className="c h-diary">
      <div className="sh">
        <div className="sh-row">
          <span className="sh-title">{TODAY.getMonth() + 1}월 일기</span>
          {toggle}
        </div>
        <div className="sh-rule" />
      </div>
      <DiaryMonthThumbs diary={diary} onOpen={(k) => router.push(`/diary?date=${k}`)} />
    </section>
  );

  return (
    <section className="c h-diary">
      <div className="sh">
        <div className="sh-row">
          <span className="sh-title">일기 365칸</span>
          <span className="row" style={{ gap: 8 }}>
            <span className="sh-meta">
              {written} / {total}칸
            </span>
            {toggle}
          </span>
        </div>
        <div className="sh-rule" />
      </div>
      <div className="col" style={{ gap: 3 }}>
        {Array.from({ length: 12 }, (_, m) => {
          const n = new Date(y, m + 1, 0).getDate();
          return (
            <div key={m} className="row" style={{ gap: 2.2 }}>
              <span style={{ width: 20, fontSize: 11, color: 'var(--gray)', flex: 'none' }}>{m + 1}</span>
              {Array.from({ length: n }, (_, i) => {
                const d = i + 1;
                const k = ymd(new Date(y, m, d));
                const s = status.get(k);
                const isToday = m === TODAY.getMonth() && d === TODAY.getDate();
                const canOpen = !!s;
                return (
                  <button
                    key={d}
                    className="cell365"
                    title={`${m + 1}월 ${d}일${s ? ' · ' + s : ''}`}
                    onClick={() => canOpen && router.push(`/diary?date=${k}`)}
                    style={{ background: s ? CELL[s] : '#F3F3F1', boxShadow: isToday ? 'inset 0 0 0 1.5px #161616' : undefined, cursor: canOpen ? 'pointer' : 'default' }}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="row" style={{ gap: 10, fontSize: 10.5, color: '#666' }}>
        {[...Object.entries(CELL), ['안 씀', '#F3F3F1']].map(([k, c]) => (
          <span key={k} className="row" style={{ gap: 5 }}>
            <i style={{ width: 12, height: 12, borderRadius: 3, background: c }} />
            {k}
          </span>
        ))}
      </div>
      <span style={{ fontSize: 10.5, color: 'var(--gray)' }}>칸을 누르면 그 날 일기가 열려요. 색은 일기의 &quot;상태&quot;예요.</span>
    </section>
  );
}

/** 이번 달 일기: 달력 칸마다 일기 사진 썸네일. 사진이 없는 날은 상태 색과 제목 */
function DiaryMonthThumbs({ diary, onOpen }: { diary: Diary[]; onOpen: (date: string) => void }) {
  const y = TODAY.getFullYear(), m = TODAY.getMonth();
  const first = new Date(y, m, 1);
  const total = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => addDays(first, i - first.getDay()));
  const byDate = new Map(diary.map((d) => [d.date, d]));
  return (
    <div className="col" style={{ gap: 3, flex: 1, minHeight: 0 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3, flex: 1, minHeight: 0, gridAutoRows: '1fr' }}>
      {cells.map((d) => {
        const inM = d.getMonth() === m;
        const e = inM ? byDate.get(ymd(d)) : undefined;
        const photo = e ? photosOf(e)[0] : undefined;
        const today = inM && d.getDate() === TODAY.getDate();
        return (
          <button
            key={ymd(d)}
            className="thumb-cell"
            disabled={!e}
            onClick={() => e && onOpen(e.date)}
            title={e ? `${d.getDate()}일 · ${e.title}` : undefined}
            style={{
              background: photo ? `center / cover no-repeat url("${photo}")` : e ? CELL[e.status] : inM ? '#F7F7F5' : 'transparent',
              boxShadow: today ? 'inset 0 0 0 1.5px #161616' : undefined,
            }}
          >
            {e && !photo && (
              <span className="thumb-title" style={{ fontSize: 9.5, lineHeight: 1.2, color: '#333', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                {e.title}
              </span>
            )}
          </button>
        );
      })}
      </div>
    </div>
  );
}
