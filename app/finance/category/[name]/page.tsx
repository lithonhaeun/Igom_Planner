'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { SectionHead } from '@/components/Kit';
import PageHeader from '@/components/PageHeader';
import { AddMoneyModal, LedgerModal } from '@/components/popups/MoneyModals';
import { EXPENSE_CATS, TODAY, type Ledger } from '@/lib/data';
import { daysIn, elapsedDays, expenseByCat, expIdx, isExpense, lastMonths, monthOf, sum } from '@/lib/finance';
import { addLedger, deleteLedger, useStore } from '@/lib/store';
import { koDay } from '@/lib/util';

const won = (n: number) => n.toLocaleString('ko-KR') + '원';
type CatItem = { id: string; day: number; name: string; amount: number };

/** 재무 → 카테고리를 누르면 열리는 상세 (Figma "재무 – 식비 상세") */
export default function CategoryPage() {
  const router = useRouter();
  const { name: raw } = useParams<{ name: string }>();
  const name = decodeURIComponent(raw);
  const idx = EXPENSE_CATS.findIndex((c) => c.name === name);
  const { ledger } = useStore();
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<Ledger | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [more, setMore] = useState(false);

  if (idx < 0) {
    return (
      <>
        <PageHeader title="재무" sub="없는 카테고리" noNav />
        <div style={{ padding: 24 }}>
          <button className="nav-btn" onClick={() => router.push('/finance')}>
            ‹ 재무로 돌아가기
          </button>
        </div>
      </>
    );
  }

  const cat = EXPENSE_CATS[idx];
  const mo = monthOf(TODAY.getFullYear(), TODAY.getMonth());
  const Y = mo.y, M = mo.m;
  const dayName = (d: number) => `${M + 1}월 ${d}일 (${koDay(new Date(Y, M, d))})`;
  // 저장된 가계부에서 이번 달 이 카테고리 기록
  const items: CatItem[] = ledger
    .filter((l) => l.date.startsWith(mo.key) && isExpense(l) && expIdx(l.cat) === idx)
    .map((l) => ({ id: l.id, day: Number(l.date.slice(8)), name: l.name, amount: -l.amount }));
  const total = sum(items.map((i) => i.amount));
  const recent = lastMonths(mo);
  const monthTotal = sum(expenseByCat(ledger, mo));
  const last = expenseByCat(ledger, recent[recent.length - 2])[idx];
  const elapsed = Math.max(1, elapsedDays(mo, TODAY));
  const nDays = daysIn(mo);
  const daily = Array.from({ length: nDays }, (_, i) => sum(items.filter((it) => it.day === i + 1).map((it) => it.amount)));
  const usedDays = daily.filter((v) => v > 0).length;
  const maxDay = daily.indexOf(Math.max(...daily)) + 1;
  // 어디에 썼나: 같은 이름끼리 묶어요
  const kinds = [...new Set(items.map((i) => i.name))].map((k) => ({ k, v: sum(items.filter((i) => i.name === k).map((i) => i.amount)) })).sort((a, b) => b.v - a.v).slice(0, 6);
  const months = recent.map((x) => ({ m: x.label, key: x.key, v: expenseByCat(ledger, x)[idx] }));
  const mMax = Math.max(1, ...months.map((x) => x.v));
  const dMax = Math.max(...daily, 1);
  const diff = total - last;

  const days = [...new Set(items.map((i) => i.day))].sort((a, b) => b - a);
  const shownDays = day ? [day] : more ? days : days.filter((d) => d > elapsed - 7);
  const hidden = days.filter((d) => d <= elapsed - 7);

  const open = (it: CatItem) => {
    const real = ledger.find((l) => l.id === it.id);
    if (real) setPicked(real);
  };

  return (
    <>
      <PageHeader
        title={
          <span className="row" style={{ gap: 14 }}>
            <button className="nav-btn" onClick={() => router.push('/finance')} style={{ fontSize: 12 }}>
              ‹ 재무
            </button>
            <i style={{ width: 18, height: 18, borderRadius: 9, background: cat.color, flex: 'none' }} />
            {name}
          </span>
        }
        sub={`${Y}년 ${M + 1}월`}
        noNav
        extras={
          <button className="pill-soft" style={{ background: cat.soft, color: 'var(--red)' }} onClick={() => setAdding(true)}>
            - {name} 추가
          </button>
        }
      />
      <div className="trio-wrap compact">
      <div className="cols trio">
        {/* 요약 */}
        <section className="c" style={{ width: 460 }}>
          <SectionHead title={`${M + 1}월 ${name}`} meta={`지출의 ${monthTotal ? Math.round((total / monthTotal) * 100) : 0}%`} />
          <div className="row" style={{ gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 30, color: 'var(--red)' }}>{won(total)}</span>
            <span style={{ fontSize: 13, color: 'var(--gray)' }}>
              지난달보다 {diff >= 0 ? '+' : '-'}
              {won(Math.abs(diff))}
            </span>
          </div>
          <div className="row" style={{ gap: 8, alignItems: 'stretch' }}>
            <div className="statbox">
              <small>쓴 날</small>
              <b>{usedDays}일</b>
            </div>
            <div className="statbox">
              <small>하루 평균</small>
              <b>{won(Math.round(total / elapsed / 100) * 100)}</b>
            </div>
            <button className="statbox" style={{ textAlign: 'left' }} onClick={() => setDay(maxDay)}>
              <small>가장 많이 쓴 날</small>
              <b>{usedDays ? `${M + 1}월 ${maxDay}일` : '-'}</b>
            </button>
          </div>
          <SectionHead title="어디에 썼나" meta={`${M + 1}월`} />
          <div className="col" style={{ gap: 12, marginTop: -4 }}>
            {kinds.map(({ k, v }) => (
              <div key={k} className="row" style={{ gap: 10 }}>
                <span className="ellipsis" style={{ width: 96, fontSize: 14, flex: 'none' }}>
                  {k}
                </span>
                <span className="hbar">
                  <i style={{ width: `${(v / kinds[0].v) * 100}%`, background: cat.color }} />
                </span>
                <span style={{ width: 80, textAlign: 'right', fontSize: 13, flex: 'none' }}>{won(v)}</span>
              </div>
            ))}
          </div>
          {usedDays > 0 ? (
            <div className="memo">
              {M + 1}월 {maxDay}일에 가장 많이 썼어요 ({won(daily[maxDay - 1])}). 이대로 가면 이번 달은 {won(Math.round(((total / elapsed) * nDays) / 1000) * 1000)} 정도 될 것 같아요.
            </div>
          ) : (
            <span className="g" style={{ fontSize: 12 }}>이번 달 {name} 기록이 아직 없어요</span>
          )}
        </section>

        {/* 그래프 */}
        <section className="c fill">
          <SectionHead title={`날짜별 ${name}`} meta={day ? '다시 누르면 전체 내역' : '막대를 누르면 그 날 내역이 열려요'} />
          <div className="row" style={{ alignItems: 'flex-end', height: 300, borderBottom: '1px solid var(--line)', flex: 'none' }}>
            {daily.map((v, i) => {
              const d = i + 1;
              const future = d > elapsed;
              const today = d === elapsed;
              const on = day === d;
              const showValue = v > 0 && (d === maxDay || today || on);
              return (
                <button
                  key={d}
                  className="col"
                  disabled={future || !v}
                  onClick={() => setDay(on ? null : d)}
                  title={v ? `${dayName(d)} ${won(v)}` : dayName(d)}
                  style={{ flex: 1, alignItems: 'center', gap: 4, minWidth: 0, cursor: future || !v ? 'default' : 'pointer' }}
                >
                  {showValue && <span style={{ fontSize: 10, color: today ? 'var(--ink)' : 'var(--red)', whiteSpace: 'nowrap' }}>{(v / 10000).toFixed(1)}만</span>}
                  <i
                    style={{
                      width: '60%',
                      maxWidth: 12,
                      height: Math.max(2, Math.round((v / dMax) * 220)),
                      borderRadius: '3px 3px 0 0',
                      background: future || !v ? '#ededed' : today || on ? 'var(--red)' : cat.color,
                      outline: on ? '2px solid var(--ink)' : undefined,
                    }}
                  />
                  <span style={{ fontSize: 10, color: today || on ? 'var(--ink)' : future ? '#c4c4c4' : 'var(--gray)' }}>{d}</span>
                </button>
              );
            })}
          </div>
          <SectionHead title={`월별 ${name}`} meta={`${months[0].m} ~ ${months[months.length - 1].m}`} />
          <div className="row" style={{ alignItems: 'flex-end', height: 240, borderBottom: '1px solid var(--line)', flex: 'none' }}>
            {months.map(({ m, key, v }) => (
              <div key={key} className="col" style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: '#666' }}>{Math.round(v / 1000) / 10}만</span>
                <i style={{ width: 40, height: Math.max(2, Math.round((v / mMax) * 170)), borderRadius: '4px 4px 0 0', background: key === mo.key ? cat.color : cat.soft }} />
                <span style={{ fontSize: 13, color: key === mo.key ? 'var(--ink)' : 'var(--gray)' }}>{m}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 내역 */}
        <section className="c" style={{ width: 520 }}>
          <SectionHead title={`${name} 내역`} meta={day ? '전체 보기' : `${items.length}건`} onMeta={day ? () => setDay(null) : undefined} />
          <div className="col" style={{ gap: 2, marginTop: -8 }}>
            {shownDays.map((d) => {
              const list = items.filter((i) => i.day === d);
              return (
                <div key={d} className="col">
                  <div className="row" style={{ paddingTop: 8, fontSize: 12, color: 'var(--gray)' }}>
                    {dayName(d)}
                    <span className="grow" />
                    {won(sum(list.map((i) => i.amount)))}
                  </div>
                  {list.map((it) => (
                    <button key={it.id} className="lrow" style={{ padding: '9px 0', gap: 10 }} onClick={() => open(it)}>
                      <span style={{ fontSize: 13 }}>{it.name}</span>
                      <span className="grow" />
                      <span className="amt" style={{ fontSize: 13, color: 'var(--red)' }}>-{won(it.amount)}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          {!day && !more && hidden.length > 0 && (
            <button className="nav-btn" style={{ height: 34, fontSize: 13, color: '#666', flex: 'none' }} onClick={() => setMore(true)}>
              {M + 1}월 {Math.min(...hidden)}일 ~ {Math.max(...hidden)}일 더 보기
            </button>
          )}
        </section>
      </div>
      </div>

      <AddMoneyModal kind={adding ? '지출' : null} defaultCat={name} onClose={() => setAdding(false)} onAdd={(l) => addLedger(l)} />
      <LedgerModal item={picked} onClose={() => setPicked(null)} onDelete={deleteLedger} />
    </>
  );
}
