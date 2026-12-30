'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ACC, ACTIONS, AREA_AVG, AREA_TODAY, CAT_NAME, FILL, LIFE_AREAS, type Block, type Cat } from '@/lib/data';
import { useStore, type BlockList } from '@/lib/store';
import BlockModal, { type BlockTarget } from './popups/BlockModal';
import { dur, hhmm } from '@/lib/util';
import { Check, Plus, SquarePlus, Star, X } from './Icons';

const TABS = ['타임라인', '타임박스', '레포트'] as const;
type Tab = (typeof TABS)[number];

/** 홈 가운데 칸 (Figma "Left / 타임라인" 400px) */
export default function TodayColumn({ initialTab = '타임라인' }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  return (
    <section className="mid">
      <div className="col" style={{ gap: 18, padding: '34px 20px 12px', borderBottom: tab === '타임라인' ? '1px solid var(--line)' : undefined }}>
        <div className="seg3">
          {TABS.map((t) => (
            <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="row nowrap" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div className="col">
            <span className="g" style={{ fontSize: 10 }}>
              시간 사용내역
            </span>
            <span style={{ fontSize: 20 }}>2026. 12. 21(월)</span>
          </div>
          <div className="col" style={{ alignItems: 'flex-end' }}>
            <span className="g" style={{ fontSize: 10 }}>
              총 기록
            </span>
            <span style={{ fontSize: 22 }}>21:00</span>
          </div>
        </div>
        {tab === '타임라인' && <span style={{ fontSize: 17 }}>오늘의 행동</span>}
      </div>
      <div className="scroll" style={{ flex: 1 }}>
        {tab === '타임라인' && <Timeline />}
        {tab === '타임박스' && <Timebox />}
        {tab === '레포트' && <Report />}
      </div>
      <div className="mid-bottom">
        <Link href="/todo" className="fab" aria-label="추가">
          <SquarePlus size={22} />
        </Link>
      </div>
    </section>
  );
}

/* ---------- 타임라인: 링 + 기록 + 오늘의 행동 ---------- */
function Timeline() {
  const { records } = useStore();
  const [edit, setEdit] = useState<BlockTarget | null>(null);
  const [items, setItems] = useState(ACTIONS.filter((a) => a.id !== 'a9'));
  const done = items.filter((a) => a.done).length;
  const total = 9;
  const R = 56;
  const C = 2 * Math.PI * R;
  return (
    <>
      <div className="col" style={{ alignItems: 'center', gap: 10, padding: '18px 0 16px' }}>
        <div style={{ position: 'relative', width: 130, height: 130 }}>
          <svg width="130" height="130" viewBox="0 0 130 130">
            <circle cx="65" cy="65" r={R} stroke="#e9e9e9" strokeWidth="16" fill="none" />
            <circle cx="65" cy="65" r={R} stroke="#161616" strokeWidth="16" fill="none" strokeDasharray={C} strokeDashoffset={C * (1 - done / total)} transform="rotate(-90 65 65)" />
          </svg>
          <div className="col" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 30, lineHeight: 1.1 }}>{done}</span>
            <span className="g" style={{ fontSize: 13 }}>
              / {total}
            </span>
          </div>
        </div>
        <span style={{ fontSize: 12, color: '#555' }}>
          {Math.round((done / total) * 100)}% · {total - done}개 남음
        </span>
      </div>
      {records.map(([s, e, label, c], idx) => (
        <button key={`${s}-${idx}`} className="sched" onClick={() => setEdit({ list: 'records', index: idx, block: records[idx] })} title="눌러서 고치기">
          <i style={{ background: ACC[c] }} />
          <div className="col grow" style={{ gap: 1 }}>
            <b>{label}</b>
            <small>
              {hhmm(s)} ~ {hhmm(e)}  {CAT_NAME[c]}
            </small>
          </div>
          <span className="d">{dur(e - s)}</span>
        </button>
      ))}
      <button
        className="sched"
        style={{ color: 'var(--gray)', fontSize: 14, gap: 8 }}
        onClick={() => {
          const last = records.length ? records[records.length - 1][1] : 0;
          setEdit({ list: 'records', index: -1, block: [last, Math.min(1440, last + 30), '', 'P'] });
        }}
      >
        <Plus size={16} />
        기록 추가
      </button>
      <BlockModal target={edit} onClose={() => setEdit(null)} />
      {items.map((a) => (
        <button key={a.id} className={`act ${a.done ? 'done' : ''}`} onClick={() => setItems(items.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)))}>
          {a.done ? <Check size={20} color="#7fbf8e" /> : <X size={20} color="#666" />}
          {a.title}
        </button>
      ))}
    </>
  );
}

/* ---------- 타임박스: 24시간 × 12칸(5분) ---------- */
const ROW_H = 26;

/** onCell(분, 그 칸을 덮는 블록 번호 또는 -1) */
export function BoxGrid({ blocks, hours = false, onCell }: { blocks: Block[]; hours?: boolean; onCell?: (min: number, index: number) => void }) {
  const click = (rs: number) => (ev: React.MouseEvent<HTMLDivElement>) => {
    if (!onCell) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const min = rs + Math.min(11, Math.max(0, Math.floor(((ev.clientX - r.left) / r.width) * 12))) * 5;
    onCell(min, blocks.findIndex(([s, e]) => s <= min && e > min));
  };
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 4 }}>
      {hours && (
        <div className="col" style={{ width: 16, paddingTop: 14 }}>
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="g" style={{ height: ROW_H, fontSize: 9, lineHeight: `${ROW_H}px` }}>
              {String(h).padStart(2, '0')}
            </span>
          ))}
        </div>
      )}
      <div className="col grow">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', height: 14 }}>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="g" style={{ fontSize: 7, textAlign: 'center' }}>
              {(i + 1) * 5}
            </span>
          ))}
        </div>
        {Array.from({ length: 24 }, (_, h) => {
          const rs = h * 60;
          const segs = blocks.filter(([s, e]) => s < rs + 60 && e > rs).map(([s, e, l, c]) => ({ s: Math.max(s, rs), e: Math.min(e, rs + 60), l, c, first: s >= rs }));
          return (
            <div key={h} onClick={click(rs)} style={{ position: 'relative', height: ROW_H, borderTop: '1px solid #fff', cursor: onCell ? 'pointer' : undefined }}>
              <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 1 }}>
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} style={{ border: '1px dashed #e2e2e2', borderRadius: 2 }} />
                ))}
              </div>
              {segs.map((g, i) => (
                <div
                  key={i}
                  title={`${g.l} ${hhmm(g.s)}–${hhmm(g.e)}`}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${((g.s - rs) / 60) * 100}%`,
                    width: `${((g.e - g.s) / 60) * 100}%`,
                    background: FILL[g.c],
                    borderRight: '1px solid #fff',
                    fontSize: 7,
                    padding: '2px 3px',
                    color: '#444',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {g.first && g.e - g.s >= 10 ? g.l : ''}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 타임박스 칸을 누르면: 칠해진 칸은 고치기, 빈 칸은 그 시간부터 30분 추가 */
export function useBoxEdit() {
  const [edit, setEdit] = useState<BlockTarget | null>(null);
  const store = useStore();
  const onCell = (list: BlockList) => (min: number, index: number) =>
    setEdit(index >= 0 ? { list, index, block: store[list][index] } : { list, index: -1, block: [min, Math.min(1440, min + 30), '', 'P'] });
  const modal = <BlockModal target={edit} onClose={() => setEdit(null)} />;
  return { onCell, modal, store };
}

function Timebox() {
  const { onCell, modal, store } = useBoxEdit();
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 6, padding: '0 6px 10px' }}>
      <div className="col grow">
        <span className="g" style={{ fontSize: 10, textAlign: 'center', padding: '6px 0', borderBottom: '1px solid var(--line)', marginBottom: 4 }}>
          예상
        </span>
        <BoxGrid blocks={store.plan} hours onCell={onCell('plan')} />
      </div>
      <div className="col grow" style={{ borderLeft: '1px solid var(--line)', paddingLeft: 6 }}>
        <span className="g" style={{ fontSize: 10, textAlign: 'center', padding: '6px 0', borderBottom: '1px solid var(--line)', marginBottom: 4 }}>
          실제
        </span>
        <BoxGrid blocks={store.actual} hours onCell={onCell('actual')} />
      </div>
      {modal}
    </div>
  );
}

/* ---------- 레포트 ---------- */
const REPORT: { c: Cat | 'none'; name: string; min: number; color: string }[] = [
  { c: 'P', name: '생산적', min: 150, color: '#E8A9AC' },
  { c: 'U', name: '비생산', min: 210, color: '#B9B1E3' },
  { c: 'W', name: '근무', min: 480, color: '#C5DB98' },
  { c: 'Z', name: '수면', min: 420, color: '#9CC3DA' },
  { c: 'none', name: '기록 안함', min: 179, color: '#E9E9EC' },
];

function Report() {
  const total = REPORT.reduce((s, r) => s + r.min, 0);
  const R = 56;
  const C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="col" style={{ gap: 10, padding: '0 10px 16px' }}>
      <div className="rcard col" style={{ gap: 12 }}>
        <span style={{ fontSize: 11, color: '#555' }}>2026. 12. 21(월)</span>
        <span style={{ fontSize: 11, textAlign: 'center' }}>하루 구성</span>
        <div style={{ position: 'relative', width: 150, height: 150, alignSelf: 'center' }}>
          <svg width="150" height="150" viewBox="0 0 150 150">
            {REPORT.map((r) => {
              const len = (r.min / total) * C;
              const el = <circle key={r.name} cx="75" cy="75" r={R} fill="none" stroke={r.color} strokeWidth="30" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 75 75)" />;
              acc += len;
              return el;
            })}
          </svg>
          <div className="col" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 12 }}>21시간</span>
            <span className="g" style={{ fontSize: 8 }}>
              기록 21시간
            </span>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          {REPORT.map((r) => (
            <div key={r.name} className="col" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 10, padding: '8px 10px', gap: 4 }}>
              <span className="row" style={{ gap: 6, fontSize: 11 }}>
                <i style={{ width: 9, height: 9, borderRadius: 5, background: r.color }} />
                {r.name}
              </span>
              <span style={{ fontSize: 12 }}>
                {dur(r.min)} · {Math.round((r.min / total) * 100)}%
              </span>
            </div>
          ))}
        </div>
        <div className="col" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 10, padding: '10px 12px', gap: 6, fontSize: 11 }}>
          <span style={{ color: '#555' }}>2026. 12. 21(월)</span>
          <span className="row">
            생산적 가치<span className="grow" />
            <span style={{ color: 'var(--red)', fontSize: 13 }}>+37,500원</span>
          </span>
          <span className="row">
            비생산 가치<span className="grow" />
            <span style={{ color: 'var(--blue)', fontSize: 13 }}>−52,500원</span>
          </span>
        </div>
      </div>

      <div className="rcard col" style={{ gap: 6 }}>
        <span style={{ fontSize: 16 }}>시간의 방향</span>
        <span className="g" style={{ fontSize: 10 }}>
          오늘 8가지 삶의 영역에 쓴 시간
        </span>
        <Radar />
        <span className="row" style={{ gap: 12, fontSize: 10 }}>
          <span className="row" style={{ gap: 4 }}>
            <i style={{ width: 8, height: 8, background: '#E8A9AC', borderRadius: 2 }} />
            오늘
          </span>
          <span className="row" style={{ gap: 4 }}>
            <i style={{ width: 8, height: 8, background: '#B9B1E3', borderRadius: 2 }} />
            이번 주 평균
          </span>
        </span>
        <p style={{ fontSize: 11, lineHeight: 1.5, color: '#444' }}>오늘은 비즈니스/직업과 신체 건강에 시간을 가장 많이 썼어요. 가족/친구, 로맨스 시간은 이번 주 평균보다 적어요.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {[
          ['재무 점수', 72, '어제보다 +4'],
          ['건강 점수', 64, '운동 1시간'],
          ['행복 점수', 58, '어제보다 −5'],
        ].map(([k, v, s]) => (
          <div key={k as string} className="col" style={{ background: '#f2f2f2', borderRadius: 10, padding: '10px 10px', gap: 2 }}>
            <span className="g" style={{ fontSize: 10 }}>
              {k}
            </span>
            <span style={{ fontSize: 22 }}>{v}점</span>
            <span className="g" style={{ fontSize: 9 }}>
              {s}
            </span>
          </div>
        ))}
      </div>

      <div className="rcard col" style={{ gap: 8 }}>
        <span style={{ fontSize: 12 }}>이달의 별점</span>
        <span className="row" style={{ gap: 4 }}>
          {[1, 2, 3, 4].map((i) => (
            <Star key={i} size={20} />
          ))}
          <Star size={20} fill="none" />
          <span style={{ fontSize: 12, marginLeft: 6 }}>3.8</span>
        </span>
        <p style={{ fontSize: 10, lineHeight: 1.5, color: '#555' }}>12월 평균 3.8점이에요. 이번 주는 4.1점으로 지난주보다 좋아졌어요. 오늘은 아직 별점을 남기지 않았어요.</p>
        <div className="row" style={{ gap: 4 }}>
          {[
            ['일', '–'],
            ['월', 4],
            ['화', 5],
            ['수', 4],
            ['목', 3],
            ['금', 5],
            ['토', 4],
          ].map(([d, v], i) => (
            <div key={i} className="col grow" style={{ alignItems: 'center', background: i === 0 ? '#ededed' : '#fbf3db', borderRadius: 6, padding: '4px 0', gap: 2 }}>
              <span className="g" style={{ fontSize: 8 }}>
                {d}
              </span>
              <span style={{ fontSize: 12 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Radar() {
  const n = LIFE_AREAS.length;
  const cx = 150;
  const cy = 120;
  const R = 82;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(',')).join(' ');
  return (
    <svg viewBox="0 0 300 240" width="100%">
      {[0.33, 0.66, 1].map((s) => (
        <polygon key={s} points={poly(Array(n).fill(s))} fill="none" stroke="#dcdcdc" />
      ))}
      {LIFE_AREAS.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#e4e4e4" />;
      })}
      <polygon points={poly(AREA_AVG)} fill="#B9B1E3" fillOpacity="0.15" stroke="#7d6fd0" strokeWidth="1.2" strokeDasharray="3 3" />
      <polygon points={poly(AREA_TODAY)} fill="#E8A9AC" fillOpacity="0.5" stroke="#c9727a" strokeWidth="1.5" />
      {LIFE_AREAS.map((l, i) => {
        const [x, y] = pt(i, 1.2);
        return (
          <text key={l} x={x} y={y + 3} textAnchor="middle" fontSize="9" fill="#555">
            {l}
          </text>
        );
      })}
    </svg>
  );
}
