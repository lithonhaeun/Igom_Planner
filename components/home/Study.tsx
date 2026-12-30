'use client';

import { useEffect, useState } from 'react';
import { TODAY } from '@/lib/data';
import { addDays, cx, sameDay, WEEK_SUN, ymd } from '@/lib/util';
import { SectionHead } from '../Kit';
import { setProfile, useStore } from '@/lib/store';

/* =================== 공부 시간 달력 =================== */
// 공부 기록(store.study)은 Claude와 대화하면 AI가 넣어요. 같은 날 기록은 더해서 보여요
const STEPS: [number, string, string][] = [
  [12 * 60, '#E65100', '#fff'],
  [10 * 60, '#F57C00', '#fff'],
  [7 * 60, '#FFA726', '#161616'],
  [4 * 60, '#FFCD85', '#161616'],
  [1, '#FFF1DC', '#161616'],
];
const shade = (m: number) => STEPS.find(([min]) => m >= min) ?? null;
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export function StudyMonth() {
  const { study } = useStore();
  const byDate = new Map<string, { min: number; subjects: string[] }>();
  for (const s of study) {
    const v = byDate.get(s.date) ?? { min: 0, subjects: [] };
    v.min += s.minutes;
    if (s.subject && !v.subjects.includes(s.subject)) v.subjects.push(s.subject);
    byDate.set(s.date, v);
  }
  const minutesOn = (d: Date) => byDate.get(ymd(d))?.min ?? 0;
  const [cur, setCur] = useState(new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
  const y = cur.getFullYear(), m = cur.getMonth();
  const first = new Date(y, m, 1);
  const start = addDays(first, -first.getDay());
  const total = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7) * 7;
  const cells = Array.from({ length: total }, (_, i) => addDays(start, i));
  const sum = cells.filter((d) => d.getMonth() === m).reduce((a, d) => a + minutesOn(d), 0);
  return (
    <div className="care-g">
      <SectionHead
        title={
          <span className="row" style={{ gap: 6 }}>
            <button className="sh-meta" onClick={() => setCur(new Date(y, m - 1, 1))} aria-label="지난달">
              ◀
            </button>
            {m + 1}월 공부
            <button className="sh-meta" onClick={() => setCur(new Date(y, m + 1, 1))} aria-label="다음 달">
              ▶
            </button>
          </span>
        }
        meta={`${Math.floor(sum / 60)}H ${sum % 60}M`}
      />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', marginTop: -4 }}>
        {WEEK_SUN.map((w, i) => (
          <span key={w} style={{ fontSize: 9.5, textAlign: 'center', color: i === 0 ? 'var(--sun)' : 'var(--gray)', paddingBottom: 3 }}>
            {w}
          </span>
        ))}
        {cells.map((d) => {
          const inM = d.getMonth() === m;
          const min = inM ? minutesOn(d) : 0;
          const s = shade(min);
          const today = sameDay(d, TODAY);
          return (
            <div
              key={ymd(d)}
              title={inM ? `${d.getMonth() + 1}월 ${d.getDate()}일 · ${min ? `${hm(min)} ${byDate.get(ymd(d))?.subjects.join(', ') ?? ''}` : '공부 안 함'}` : undefined}
              style={{ height: 30, background: s?.[1], color: s?.[2] ?? (inM ? '#666' : '#c4c4c4'), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, boxShadow: today ? 'inset 0 0 0 1.5px #161616' : undefined }}
            >
              <span style={{ fontSize: 9, opacity: inM ? 0.75 : 1 }}>{d.getDate()}</span>
              {min > 0 && <span style={{ fontSize: 8.5 }}>{hm(min)}</span>}
            </div>
          );
        })}
      </div>
      {sum === 0 && <span className="g" style={{ fontSize: 10 }}>Claude에게 &quot;오늘 알고리즘 2시간 했어&quot;처럼 말하면 채워져요 (준비 중)</span>}
      <div className="row" style={{ gap: 0, fontSize: 8.5 }}>
        {[...STEPS].reverse().map(([min, bg, fg]) => (
          <span key={min} style={{ background: bg, color: fg, padding: '1px 3px' }}>
            {min === 1 ? '0' : min / 60}+
          </span>
        ))}
      </div>
    </div>
  );
}

/* =================== GitHub 잔디 =================== */
type Day = { date: string; level: number; count: number };
const GREEN = ['#EBEDF0', '#9BE9A8', '#40C463', '#30A14E', '#216E39'];
export function GithubGrass() {
  const { profile } = useStore();
  const user = profile.github;
  const [days, setDays] = useState<Day[] | null>(null);
  const [fail, setFail] = useState(false);
  const [edit, setEdit] = useState<string | null>(null); // 아이디 고치는 중
  useEffect(() => {
    if (!user) return;
    let alive = true;
    setDays(null);
    setFail(false);
    fetch(`/api/github?user=${encodeURIComponent(user)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => alive && (j.days?.length ? setDays(j.days) : setFail(true)))
      .catch(() => alive && setFail(true));
    return () => {
      alive = false;
    };
  }, [user]);

  // 아이디가 없거나 고치는 중이면 넣는 칸
  if (!user || edit !== null) {
    const v = edit ?? '';
    return (
      <div className="care-g">
        <SectionHead title="GitHub 잔디" meta={user ? '취소' : undefined} onMeta={user ? () => setEdit(null) : undefined} />
        <form
          className="row"
          style={{ gap: 6, marginTop: -4 }}
          onSubmit={(e) => {
            e.preventDefault();
            const id = v.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//, '').replace(/\/.*$/, '');
            if (!/^[A-Za-z0-9-]{1,39}$/.test(id)) return;
            setProfile({ github: id });
            setEdit(null);
          }}
        >
          <input className="ci-input" placeholder="GitHub 아이디" value={v} onChange={(e) => setEdit(e.target.value)} style={{ border: '1px solid var(--line)', padding: '4px 8px', fontSize: 12 }} />
          <button type="submit" className="btn-o" style={{ fontSize: 12, padding: '3px 10px' }}>
            저장
          </button>
        </form>
        <span className="g" style={{ fontSize: 10 }}>공개 프로필이면 이번 주 잔디가 자동으로 채워져요</span>
      </div>
    );
  }
  if (!days) {
    return (
      <div className="care-g">
        <SectionHead title="GitHub 잔디" meta="바꾸기" onMeta={() => setEdit(user)} />
        <span className="g" style={{ fontSize: 11 }}>{fail ? `${user} 잔디를 읽지 못했어요. 아이디를 확인해 주세요.` : '불러오는 중…'}</span>
      </div>
    );
  }
  const list = days;
  // 이번 주 한 줄만: 마지막 날(오늘)이 든 주의 일요일 ~ 토요일
  const last = new Date(list[list.length - 1].date + 'T00:00:00');
  const sun = addDays(last, -last.getDay());
  const week = Array.from({ length: 7 }, (_, i) => addDays(sun, i));
  const byDate = new Map(list.map((d) => [d.date, d]));
  const total = week.reduce((a, d) => a + (byDate.get(ymd(d))?.count ?? 0), 0);
  return (
    <div className="care-g">
      <SectionHead title="GitHub 잔디" meta={`이번 주 ${total}개 · 바꾸기`} onMeta={() => setEdit(user)} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3, marginTop: -2 }}>
        {week.map((d, i) => {
          const info = byDate.get(ymd(d));
          const future = d > last;
          return (
            <div key={i} className="col" style={{ alignItems: 'center', gap: 3 }}>
              <span style={{ fontSize: 9, color: i === 0 ? 'var(--sun)' : 'var(--gray)' }}>{WEEK_SUN[i]}</span>
              <i
                title={future ? undefined : `${d.getMonth() + 1}월 ${d.getDate()}일 · ${info?.count ?? 0}개`}
                className={cx(sameDay(d, last) && 'grass-today')}
                style={{ width: '100%', aspectRatio: '1', borderRadius: 3, background: future ? '#F7F7F5' : GREEN[info?.level ?? 0] }}
              />
              <span style={{ fontSize: 9, color: future ? '#c4c4c4' : '#666' }}>{future ? '' : info?.count ?? 0}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =================== 지금 시각 · 오늘 남은 시간 =================== */
// 실제 시계로 1초마다 바뀌어요. 서버와 브라우저 시각이 달라 처음 그릴 땐 비워 두고, 화면에 붙은 뒤 채워요
export function NowCard() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const sec = now ? now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() : 0;
  const left = 86400 - sec;
  const p2 = (n: number) => String(n).padStart(2, '0');
  return (
    <div className="care-g" style={{ gap: 6 }}>
      <div className="row" style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div className="col" style={{ gap: 1 }}>
          <span style={{ fontSize: 10.5, color: 'var(--gray)' }}>지금</span>
          <span style={{ fontSize: 26, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{now ? `${p2(now.getHours())}:${p2(now.getMinutes())}` : '--:--'}</span>
        </div>
        <div className="col" style={{ gap: 1, alignItems: 'flex-end' }}>
          <span style={{ fontSize: 10.5, color: 'var(--gray)' }}>오늘 남은 시간</span>
          <span style={{ fontSize: 20, lineHeight: 1, color: 'var(--red)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
            {now ? `${Math.floor(left / 3600)}:${p2(Math.floor((left % 3600) / 60))}:${p2(left % 60)}` : '--:--:--'}
          </span>
        </div>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: '#F3F3F1', overflow: 'hidden' }} title={`오늘 ${Math.round((sec / 86400) * 100)}% 지났어요`}>
        <i style={{ display: 'block', height: '100%', width: `${(sec / 86400) * 100}%`, background: '#E8A9AC', borderRadius: 4 }} />
      </div>
      <div className="row" style={{ justifyContent: 'space-between', fontSize: 9, color: 'var(--gray)' }}>
        <span>0시</span>
        <span>{now ? `${Math.round((sec / 86400) * 100)}% 지남` : ''}</span>
        <span>24시</span>
      </div>
    </div>
  );
}
