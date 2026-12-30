'use client';

import { useEffect, useState } from 'react';
import { blocksToText, DiaryBodyEditor, DiaryBodyView, toBlocks } from '@/components/DiaryBody';
import { PhotoThumb, photosOf } from '@/components/DiaryPhotos';
import PageHeader from '@/components/PageHeader';
import { AREAS, STATUS_STYLE, TODAY, type Diary, type DiaryBlock, type Status } from '@/lib/data';
import { monthGrid, sameDay, WEEK_SUN, ymd } from '@/lib/util';
import { setDiary, useStore } from '@/lib/store';

const STATUSES = Object.keys(STATUS_STYLE) as Status[];
const DAY_KO = '일월화수목금토';
/** '2026-12-08' → Date */
const toDate = (k: string) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10)));
/** 12월 8일 (화) */
const label = (k: string) => {
  const d = toDate(k);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_KO[d.getDay()]})`;
};

export default function DiaryPage() {
  // 일기 목록은 store에 둬서 홈(일기 365칸 → 이번 달)에서도 같은 사진을 보여요
  const { diary: list } = useStore();
  const setList = setDiary;
  const [mode, setMode] = useState<'캘린더' | '갤러리'>('캘린더');
  const todayKey = ymd(TODAY);
  const [sel, setSel] = useState(todayKey); // 고른 날짜
  const [month, setMonth] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1)); // 보고 있는 달
  const [writing, setWriting] = useState(false);
  // 홈의 일기 칸에서 누르고 들어오면 그 날을 열어요 (/diary?date=2026-12-08)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const k = q.get('date') ?? (q.get('day') ? `${todayKey.slice(0, 8)}${String(q.get('day')).padStart(2, '0')}` : null);
    if (k && /^\d{4}-\d{2}-\d{2}$/.test(k)) {
      setSel(k);
      const d = toDate(k);
      setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    }
  }, []);
  const pick = (k: string) => {
    setSel(k);
    setWriting(false);
  };
  const go = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const entry = list.find((d) => d.date === sel);
  const mKey = ymd(month).slice(0, 7); // 2026-12
  const inMonth = list.filter((d) => d.date.startsWith(mKey));
  const count = (s: Status) => inMonth.filter((d) => d.status === s).length;
  const areaCount = Object.keys(AREAS)
    .map((a) => [a, inMonth.filter((d) => d.areas?.includes(a)).length] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const startWrite = (k = sel) => {
    setSel(k);
    const d = toDate(k);
    setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setWriting(true);
    setMode('캘린더');
  };

  return (
    <>
      <PageHeader
        title="일기"
        sub={`${month.getFullYear()}년 ${month.getMonth() + 1}월`}
        extras={
          <>
            <div className="seg sm">
              {(['캘린더', '갤러리'] as const).map((m) => (
                <button key={m} className={m === mode ? 'on' : ''} onClick={() => setMode(m)}>
                  {m}
                </button>
              ))}
            </div>
            {!list.some((d) => d.date === todayKey) && (
              <button className="btn-pill" style={{ background: 'var(--ink)', color: '#fff' }} onClick={() => startWrite(todayKey)}>
                + 오늘 일기 쓰기
              </button>
            )}
          </>
        }
        onPrev={() => go(-1)}
        onNext={() => go(1)}
        onToday={() => {
          pick(todayKey);
          setMonth(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
        }}
      />
      <div className="row stack" style={{ flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        {/* 달력 : 일기 = 1 : 1 */}
        <div className="col" style={{ flex: '1 1 0', minWidth: 0, borderRight: '1px solid var(--line)' }}>
          {mode === '캘린더' ? (
            <DiaryCalendar month={month} list={list} sel={sel} onSel={pick} onWrite={() => startWrite(todayKey)} />
          ) : (
            <Gallery list={inMonth} onSel={(k) => { pick(k); setMode('캘린더'); }} />
          )}
          <div className="row" style={{ gap: 24, padding: '14px 18px', background: '#fcfcfb', borderTop: '1px solid var(--line)', flexWrap: 'wrap' }}>
            <span className="row nowrap" style={{ gap: 8 }}>
              <span style={{ fontSize: 13 }}>{month.getMonth() + 1}월 상태</span>
              {STATUSES.map((s) => (
                <span key={s} className="chip" style={{ background: STATUS_STYLE[s][0], color: STATUS_STYLE[s][1] }}>
                  {s} {count(s)}일
                </span>
              ))}
            </span>
            {areaCount.length > 0 && (
              <span className="row grow" style={{ gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13 }}>영역</span>
                {areaCount.map(([a, n]) => (
                  <span key={a} className="chip" style={{ background: AREAS[a], color: 'var(--gray3)' }}>
                    {a} {n}
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
        <div className="scroll col" style={{ flex: '1 1 0', minWidth: 0, gap: 14, padding: '24px 26px' }}>
          {writing ? (
            <WriteForm key={sel} date={sel} onCancel={() => setWriting(false)} onSave={(d) => { setList([...list.filter((x) => x.date !== d.date), d]); setWriting(false); }} />
          ) : entry ? (
            <Detail key={entry.date} entry={entry} onBlocks={(blocks) => setList(list.map((x) => (x.date === entry.date ? { ...x, blocks, body: blocksToText(blocks) } : x)))} onPatch={(p) => setList(list.map((x) => (x.date === entry.date ? { ...x, ...p } : x)))} onDelete={() => setList(list.filter((x) => x.date !== entry.date))} />
          ) : (
            <div className="col" style={{ gap: 12, alignItems: 'flex-start' }}>
              <span className="g" style={{ fontSize: 14 }}>
                {label(sel)}
              </span>
              <span style={{ fontSize: 15, color: '#777' }}>이 날은 일기가 없어요.</span>
              {sel <= todayKey && (
                <button className="btn-pill" style={{ background: 'var(--ink)', color: '#fff' }} onClick={() => startWrite(sel)}>
                  + {sel === todayKey ? '오늘' : '이 날'} 일기 쓰기
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function DiaryCalendar({ month, list, sel, onSel, onWrite }: { month: Date; list: Diary[]; sel: string; onSel: (k: string) => void; onWrite: () => void }) {
  const days = monthGrid(month.getFullYear(), month.getMonth());
  const weeks = Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const byDate = new Map(list.map((d) => [d.date, d]));
  return (
    <>
      <div className="row" style={{ borderBottom: '1px solid var(--line)' }}>
        {WEEK_SUN.map((w, i) => (
          <span key={w} className="grow" style={{ textAlign: 'center', padding: '10px 0', fontSize: 13, color: i === 0 ? 'var(--sun)' : 'var(--gray2)' }}>
            {w}
          </span>
        ))}
      </div>
      <div className="col scroll" style={{ flex: 1 }}>
        {weeks.map((week, wi) => (
          <div key={wi} className="row" style={{ flex: '1 0 0', minHeight: 96, alignItems: 'stretch', borderBottom: wi < weeks.length - 1 ? '1px solid var(--line)' : undefined }}>
            {week.map((d, i) => {
              const inM = d.getMonth() === month.getMonth();
              const k = ymd(d);
              const e = inM ? byDate.get(k) : undefined;
              const today = sameDay(d, TODAY);
              const picked = inM && k === sel;
              return (
                <div
                  key={i}
                  onClick={() => inM && onSel(k)}
                  className="col grow diary-cell"
                  style={{
                    gap: 6,
                    minWidth: 0,
                    padding: '10px 10px 0',
                    cursor: inM ? 'pointer' : undefined,
                    borderRight: i < 6 ? '1px solid var(--line)' : undefined,
                    background: !inM ? '#fafafa' : picked ? '#fffbea' : undefined,
                    boxShadow: picked ? 'inset 0 0 0 2px #e3cc5c' : undefined,
                    overflow: 'hidden',
                  }}
                >
                  {today ? (
                    <span className="today-badge" style={{ width: 28, height: 28, fontSize: 14 }}>
                      {d.getDate()}
                    </span>
                  ) : (
                    <span style={{ fontSize: 15, color: !inM ? '#c4c4c4' : i === 0 ? 'var(--sun)' : '#222' }}>{d.getDate()}</span>
                  )}
                  {e && (
                    <>
                      <span className="chip" style={{ alignSelf: 'flex-start', fontSize: 11, background: STATUS_STYLE[e.status][0], color: STATUS_STYLE[e.status][1] }}>
                        {e.status}
                      </span>
                      <span className="ellipsis" style={{ fontSize: 13, color: '#333' }}>
                        {e.title}
                      </span>
                      <PhotoThumb photos={photosOf(e)} />
                    </>
                  )}
                  {today && inM && !e && (
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onWrite();
                      }}
                      style={{ border: '1px dashed #cfcfcf', borderRadius: 8, padding: '6px 0', textAlign: 'center', fontSize: 12, color: '#777' }}
                    >
                      + 오늘 일기
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}

function Gallery({ list, onSel }: { list: Diary[]; onSel: (k: string) => void }) {
  return (
    <div className="scroll" style={{ flex: 1, padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, alignContent: 'start' }}>
      {list.length === 0 && <span className="g" style={{ fontSize: 14 }}>이 달은 아직 일기가 없어요.</span>}
      {[...list].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
        <button key={e.date} onClick={() => onSel(e.date)} className="card col" style={{ gap: 8, padding: 14 }}>
          <PhotoThumb photos={photosOf(e)} className="gallery-cover" />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="g" style={{ fontSize: 12 }}>
              {label(e.date)}
            </span>
            <span className="chip" style={{ fontSize: 11, background: STATUS_STYLE[e.status][0], color: STATUS_STYLE[e.status][1] }}>
              {e.status}
            </span>
          </div>
          <span style={{ fontSize: 16 }}>{e.title}</span>
          <span style={{ fontFamily: 'var(--f-hand)', fontSize: 14, color: '#666', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
            {e.body ?? ''}
          </span>
        </button>
      ))}
    </div>
  );
}

function Prop({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
      <span className="g" style={{ width: 84, fontSize: 14, flex: 'none' }}>
        {k}
      </span>
      <div className="grow" style={{ fontSize: 15 }}>
        {children}
      </div>
    </div>
  );
}
const Empty = ({ t = '비어 있음' }: { t?: string }) => <span style={{ color: '#bbb' }}>{t}</span>;
const Hint = () => <div style={{ background: '#fbf3db', borderRadius: 0, padding: '10px 14px', fontSize: 13, color: '#6b5a1e' }}>영역 태그는 레포트의 &quot;시간의 방향&quot; 8가지 영역과 같아요.</div>;

function Detail({ entry, onBlocks, onPatch, onDelete }: { entry: Diary; onBlocks: (b: DiaryBlock[]) => void; onPatch: (p: Partial<Diary>) => void; onDelete: () => void }) {
  const [edit, setEdit] = useState<DiaryBlock[] | null>(null);
  return (
    <>
      <div className="row">
        <span className="g" style={{ fontSize: 14 }}>
          {label(entry.date)}
        </span>
        <span className="grow" />
        <button className="btn-o red" style={{ fontSize: 12, padding: '3px 10px' }} onClick={() => confirm('이 날 일기를 지울까요? 되돌릴 수 없어요.') && onDelete()}>
          지우기
        </button>
      </div>
      <span style={{ fontSize: 28 }}>{entry.title}</span>
      <div className="col" style={{ gap: 10, padding: '4px 0 14px', borderBottom: '1px solid var(--line)' }}>
        <Prop k="날짜">{entry.date.slice(0, 4)}년 {label(entry.date)}</Prop>
        <Prop k="상태">
          <span className="chip" style={{ fontSize: 13, background: STATUS_STYLE[entry.status][0], color: STATUS_STYLE[entry.status][1] }}>
            {entry.status}
          </span>
        </Prop>
        <Prop k="날씨">{entry.weather || <Empty />}</Prop>
        <Prop k="몸무게">{entry.weight ? `${entry.weight}kg` : <Empty />}</Prop>
        <Prop k="영역">
          {entry.areas?.length ? (
            <span className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              {entry.areas.map((a) => (
                <span key={a} className="chip" style={{ fontSize: 13, background: AREAS[a], color: 'var(--gray3)' }}>
                  {a}
                </span>
              ))}
            </span>
          ) : (
            <Empty />
          )}
        </Prop>
        <Prop k="감사한 일">{entry.thanks || <Empty />}</Prop>
      </div>
      <Scores entry={entry} onPatch={onPatch} />
      {edit ? (
        <>
          <DiaryBodyEditor blocks={edit} onChange={setEdit} />
          <div className="actions" style={{ maxWidth: 360 }}>
            <button className="btn" onClick={() => setEdit(null)}>
              취소
            </button>
            <button
              className="btn primary"
              onClick={() => {
                onBlocks(edit);
                setEdit(null);
              }}
            >
              저장
            </button>
          </div>
        </>
      ) : (
        <>
          <DiaryBodyView blocks={toBlocks(entry.body, entry.blocks)} />
          <div>
            <button className="btn-o" onClick={() => setEdit(toBlocks(entry.body, entry.blocks))}>
              글·사진 고치기
            </button>
          </div>
        </>
      )}
      <Hint />
    </>
  );
}

function WriteForm({ date, onCancel, onSave }: { date: string; onCancel: () => void; onSave: (d: Diary) => void }) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<Status | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [weather, setWeather] = useState('');
  const [weight, setWeight] = useState('');
  const [thanks, setThanks] = useState('');
  const [blocks, setBlocks] = useState<DiaryBlock[]>(() => toBlocks(''));
  const inp = { border: 'none', outline: 'none', fontSize: 15, width: '100%', padding: 0, background: 'transparent' } as const;
  return (
    <>
      <div className="row">
        <span className="g" style={{ fontSize: 14 }}>
          {label(date)}
        </span>
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="무제" style={{ ...inp, fontSize: 28 }} autoFocus />
      <div className="col" style={{ gap: 10, padding: '4px 0 14px', borderBottom: '1px solid var(--line)' }}>
        <Prop k="날짜">{date.slice(0, 4)}년 {label(date)}</Prop>
        <Prop k="상태">
          <span className="row" style={{ gap: 6 }}>
            {STATUSES.map((s) => (
              <button key={s} className="chip" onClick={() => setStatus(status === s ? null : s)} style={{ fontSize: 13, ...(status === s ? { background: STATUS_STYLE[s][0], color: STATUS_STYLE[s][1] } : { background: '#f1f1ef', color: '#aaa' }) }}>
                {s}
              </button>
            ))}
          </span>
        </Prop>
        <Prop k="날씨">
          <input style={inp} value={weather} onChange={(e) => setWeather(e.target.value)} placeholder="비어 있음" />
        </Prop>
        <Prop k="몸무게">
          <input style={inp} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="비어 있음" inputMode="decimal" />
        </Prop>
        <Prop k="영역">
          <span className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {Object.entries(AREAS).map(([a, c]) => {
              const on = areas.includes(a);
              return (
                <button key={a} className="chip" onClick={() => setAreas(on ? areas.filter((x) => x !== a) : [...areas, a])} style={{ fontSize: 13, background: on ? c : '#f1f1ef', color: on ? 'var(--gray3)' : '#aaa' }}>
                  {a}
                </button>
              );
            })}
          </span>
        </Prop>
        <Prop k="감사한 일">
          <input style={inp} value={thanks} onChange={(e) => setThanks(e.target.value)} placeholder="비어 있음" />
        </Prop>
      </div>
      <DiaryBodyEditor blocks={blocks} onChange={setBlocks} />
      <Hint />
      <div className="actions" style={{ maxWidth: 360 }}>
        <button className="btn" onClick={onCancel}>
          취소
        </button>
        <button className="btn primary" onClick={() => onSave({ date, status: status ?? '노력했다', title: title || '무제', weather, weight, areas, thanks, body: blocksToText(blocks), blocks })}>
          저장
        </button>
      </div>
    </>
  );
}

/** 시간의 방향 점수: 영역마다 1~7점 (근거 있는 영역만). 누르면 매기고, 같은 점수를 다시 누르면 지워요 */
function Scores({ entry, onPatch }: { entry: Diary; onPatch: (p: Partial<Diary>) => void }) {
  const [whyEdit, setWhyEdit] = useState<string | null>(null);
  const sc = entry.scores ?? {};
  const set = (a: string, n: number) => {
    const next = { ...sc };
    if (next[a] === n) delete next[a];
    else next[a] = n;
    onPatch({ scores: next });
  };
  const filled = Object.keys(sc).length;
  return (
    <div className="col" style={{ gap: 6, padding: '4px 0 14px', borderBottom: '1px solid var(--line)' }}>
      <div className="row" style={{ gap: 8 }}>
        <span style={{ fontSize: 14 }}>시간의 방향 점수</span>
        <span className="g" style={{ fontSize: 11 }}>
          7점 만점 · 근거 있는 영역만 · {filled}개 매김
        </span>
      </div>
      {Object.keys(AREAS).map((a) => (
        <div key={a} className="row" style={{ gap: 8 }}>
          <span style={{ width: 104, fontSize: 13, flex: 'none' }}>{a}</span>
          <span className="row" style={{ gap: 3 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button
                key={n}
                onClick={() => set(a, n)}
                aria-label={`${a} ${n}점`}
                style={{ width: 22, height: 22, fontSize: 11, border: '1px solid var(--line)', background: sc[a] !== undefined && n <= sc[a] ? AREAS[a] : '#fff', color: sc[a] === n ? 'var(--ink)' : '#aaa', fontWeight: sc[a] === n ? 600 : 400 }}
              >
                {n}
              </button>
            ))}
          </span>
          <span style={{ fontSize: 13, width: 34, textAlign: 'right', color: sc[a] !== undefined ? 'var(--ink)' : '#c4c4c4' }}>{sc[a] !== undefined ? `${sc[a]}/7` : '-'}</span>
        </div>
      ))}
      {whyEdit !== null ? (
        <div className="col" style={{ gap: 6 }}>
          <textarea value={whyEdit} onChange={(e) => setWhyEdit(e.target.value)} rows={4} placeholder={'신체 건강 4: 산책은 했지만 잠이 부족했다'} style={{ border: '1px solid var(--line)', padding: 8, fontSize: 13, fontFamily: 'inherit', resize: 'vertical' }} />
          <div className="row" style={{ gap: 6 }}>
            <button className="btn-o" style={{ fontSize: 12 }} onClick={() => setWhyEdit(null)}>
              취소
            </button>
            <button
              className="btn-o"
              style={{ fontSize: 12, background: 'var(--ink)', color: '#fff', borderColor: 'var(--ink)' }}
              onClick={() => {
                onPatch({ why: whyEdit.trim() });
                setWhyEdit(null);
              }}
            >
              저장
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setWhyEdit(entry.why ?? '')} style={{ textAlign: 'left', fontSize: 12, color: entry.why ? '#555' : '#aaa', whiteSpace: 'pre-wrap', lineHeight: 1.5, padding: '4px 0' }}>
          {entry.why || '+ 점수 이유 쓰기'}
        </button>
      )}
    </div>
  );
}
