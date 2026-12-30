'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Pie } from '@/components/Charts';
import PageHeader from '@/components/PageHeader';
import { EXPENSE_CATS, INCOME_CATS, TODAY } from '@/lib/data';
import { dailyByCat, daysIn, elapsedDays, expenseByCat, expIdx, incomeByCat, isExpense, lastMonths, monthOf, sum } from '@/lib/finance';
import { useStore } from '@/lib/store';
import { won } from '@/lib/util';

const DAY_KO = '일월화수목금토';

export default function FinanceDetail() {
  const { ledger } = useStore();
  const cur = monthOf(TODAY.getFullYear(), TODAY.getMonth());
  const months = lastMonths(cur);
  const [monthKey, setMonthKey] = useState(cur.key);
  const [cat, setCat] = useState(0);
  const [incKey, setIncKey] = useState(cur.key);
  const [incCat, setIncCat] = useState(0);
  const mo = months.find((x) => x.key === monthKey) ?? cur;
  const incMo = months.find((x) => x.key === incKey) ?? cur;
  const byMonth = useMemo(() => Object.fromEntries(months.map((x) => [x.key, { exp: expenseByCat(ledger, x), inc: incomeByCat(ledger, x) }])), [ledger, months]);
  const incValues = byMonth[incMo.key].inc;
  const incTotal = sum(incValues);
  const values = byMonth[mo.key].exp;
  const total = sum(values);
  const series = useMemo(() => dailyByCat(ledger, mo), [ledger, mo]);
  const nDays = daysIn(mo);
  const elapsed = elapsedDays(mo, TODAY);
  const daily = series[cat];
  const max = Math.max(1, ...daily);
  const used = daily.filter((v) => v > 0).length;
  const topDay = daily.indexOf(Math.max(...daily)) + 1;
  const dayTotals = Array.from({ length: nDays }, (_, d) => sum(series.map((r) => r[d])));
  const dayMax = Math.max(1, ...dayTotals);
  const c = EXPENSE_CATS[cat];
  // 선택한 카테고리의 그 달 실제 기록 (날짜 최신순)
  const items = ledger.filter((l) => l.date.startsWith(mo.key) && isExpense(l) && expIdx(l.cat) === cat).sort((a, b) => b.date.localeCompare(a.date));
  const itemDays = [...new Set(items.map((l) => l.date))];
  const pct = (v: number, t: number) => (t ? Math.round((v / t) * 100) : 0);

  return (
    <>
      <PageHeader
        title={
          <span className="row" style={{ gap: 10 }}>
            <Link href="/finance" className="nav-btn" style={{ fontSize: 12 }}>
              ‹ 재무
            </Link>
            내역 상세
          </span>
        }
        sub={`${mo.y}년 ${mo.label}`}
        noNav
      />
      <div className="row stack" style={{ flex: 1, minHeight: 0, alignItems: 'stretch' }}>
        <div className="scroll col grow" style={{ gap: 16, padding: 22, borderRight: '1px solid var(--line)' }}>
          {/* 날짜별 카테고리 지출 */}
          <div className="card col" style={{ gap: 10, padding: '18px 20px' }}>
            <div className="row" style={{ gap: 12 }}>
              <span style={{ fontSize: 17 }}>날짜별 카테고리 지출</span>
              <span className="g" style={{ fontSize: 11 }}>
                막대를 누르면 그 날 내역을 볼 수 있어요
              </span>
            </div>
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              {EXPENSE_CATS.map((e) => (
                <span key={e.name} className="row" style={{ gap: 4, fontSize: 11, color: '#555' }}>
                  <i style={{ width: 9, height: 9, borderRadius: 2, background: e.color }} />
                  {e.name}
                </span>
              ))}
            </div>
            <div className="row" style={{ alignItems: 'flex-end', gap: 4, height: 260, paddingTop: 10, borderBottom: '1px solid var(--line)' }}>
              {dayTotals.map((t, d) => (
                <div key={d} className="col grow" style={{ alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 3 }}>
                  {t > 0 && <span style={{ fontSize: 8, color: 'var(--gray2)' }}>{(t / 10000).toFixed(1)}만</span>}
                  <div className="col" style={{ width: '70%', maxWidth: 22, height: `${(t / dayMax) * 82}%`, borderRadius: '3px 3px 0 0', overflow: 'hidden', flexDirection: 'column-reverse' }}>
                    {series.map((r, ci) => (r[d] > 0 ? <div key={ci} style={{ flex: r[d], background: EXPENSE_CATS[ci].color }} /> : null))}
                  </div>
                </div>
              ))}
            </div>
            <div className="row" style={{ gap: 4 }}>
              {dayTotals.map((_, d) => (
                <span key={d} className="grow" style={{ textAlign: 'center', fontSize: 9, color: d < elapsed ? '#555' : '#c4c4c4' }}>
                  {d + 1}
                </span>
              ))}
            </div>
          </div>

          {/* 월별 카테고리 지출 */}
          <div className="card col" style={{ gap: 12, padding: '18px 20px' }}>
            <div className="row" style={{ gap: 12 }}>
              <span style={{ fontSize: 17 }}>월별 카테고리 지출</span>
              <span className="g" style={{ fontSize: 11 }}>
                원형을 누르면 그 달 카테고리가 아래에 나와요
              </span>
            </div>
            <div className="row" style={{ gap: 8 }}>
              {months.map((x) => (
                <button key={x.key} onClick={() => setMonthKey(x.key)} className="col grow" style={{ alignItems: 'center', gap: 8, padding: '12px 0', borderRadius: 0, background: x.key === mo.key ? '#f3f3f3' : undefined }}>
                  <span style={{ fontSize: 11, color: '#555' }}>{Math.round(sum(byMonth[x.key].exp) / 10000)}만원</span>
                  <div style={{ borderRadius: '50%', boxShadow: x.key === mo.key ? '0 0 0 3px #fff, 0 0 0 5px #161616' : undefined }}>
                    <Pie values={sum(byMonth[x.key].exp) ? byMonth[x.key].exp : [1]} colors={sum(byMonth[x.key].exp) ? EXPENSE_CATS.map((e) => e.color) : ['#eee']} size={120} />
                  </div>
                  <span style={{ fontSize: 13 }}>{x.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 선택한 달의 카테고리 카드 */}
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 15 }}>{mo.label} 카테고리</span>
            <span className="g" style={{ fontSize: 11 }}>
              합계 {total.toLocaleString('ko-KR')}원
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
            {EXPENSE_CATS.map((e, i) => (
              <button
                key={e.name}
                onClick={() => setCat(i)}
                className="col"
                style={{ gap: 6, padding: '12px 14px', borderRadius: 0, border: `1px solid ${cat === i ? e.color : 'var(--line)'}`, background: cat === i ? e.soft : '#fff', boxShadow: cat === i ? `0 0 0 1px ${e.color}` : undefined }}
              >
                <span className="row" style={{ gap: 6, fontSize: 12, width: '100%' }}>
                  <i style={{ width: 8, height: 8, borderRadius: 4, background: e.color }} />
                  {e.name}
                  <span className="grow" />
                  <span className="g" style={{ fontSize: 10 }}>
                    {pct(values[i], total)}%
                  </span>
                </span>
                <span style={{ fontSize: 18 }}>{values[i].toLocaleString('ko-KR')}원</span>
                <div style={{ height: 5, borderRadius: 3, background: '#eee', overflow: 'hidden', width: '100%' }}>
                  <div style={{ width: `${pct(values[i], Math.max(...values))}%`, height: '100%', background: e.color }} />
                </div>
              </button>
            ))}
          </div>

          {/* 월별 카테고리 수입 */}
          <div className="card col" style={{ gap: 12, padding: '18px 20px' }}>
            <div className="row" style={{ gap: 12 }}>
              <span style={{ fontSize: 17 }}>월별 카테고리 수입</span>
              <span className="g" style={{ fontSize: 11 }}>
                원형을 누르면 그 달 수입이 아래에 나와요
              </span>
              <span className="grow" />
              {INCOME_CATS.map((e) => (
                <span key={e.name} className="row" style={{ gap: 4, fontSize: 11, color: '#555' }}>
                  <i style={{ width: 9, height: 9, borderRadius: 5, background: e.color }} />
                  {e.name}
                </span>
              ))}
            </div>
            <div className="row" style={{ gap: 8 }}>
              {months.map((x) => (
                <button key={x.key} onClick={() => setIncKey(x.key)} className="col grow" style={{ alignItems: 'center', gap: 8, padding: '12px 0', borderRadius: 0, background: x.key === incMo.key ? '#f3f3f3' : undefined }}>
                  <span style={{ fontSize: 11, color: '#555' }}>{Math.round(sum(byMonth[x.key].inc) / 10000)}만원</span>
                  <div style={{ borderRadius: '50%', boxShadow: x.key === incMo.key ? '0 0 0 3px #fff, 0 0 0 5px #161616' : undefined }}>
                    <Pie values={sum(byMonth[x.key].inc) ? byMonth[x.key].inc : [1]} colors={sum(byMonth[x.key].inc) ? INCOME_CATS.map((e) => e.color) : ['#eee']} size={110} />
                  </div>
                  <span style={{ fontSize: 13 }}>{x.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 선택한 달의 수입 카테고리 카드 (지출과 같은 모양) */}
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 15 }}>{incMo.label} 수입 카테고리</span>
            <span className="g" style={{ fontSize: 11 }}>
              합계 {incTotal.toLocaleString('ko-KR')}원
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
            {INCOME_CATS.map((e, i) => (
              <button
                key={e.name}
                onClick={() => setIncCat(i)}
                className="col"
                style={{ gap: 6, padding: '12px 14px', borderRadius: 0, border: `1px solid ${incCat === i ? e.color : 'var(--line)'}`, background: incCat === i ? e.soft : '#fff', boxShadow: incCat === i ? `0 0 0 1px ${e.color}` : undefined }}
              >
                <span className="row" style={{ gap: 6, fontSize: 12, width: '100%' }}>
                  <i style={{ width: 8, height: 8, borderRadius: 4, background: e.color }} />
                  {e.name}
                  <span className="grow" />
                  <span className="g" style={{ fontSize: 10 }}>
                    {pct(incValues[i], incTotal)}%
                  </span>
                </span>
                <span style={{ fontSize: 18, color: 'var(--blue)' }}>+{incValues[i].toLocaleString('ko-KR')}원</span>
                <div style={{ height: 5, borderRadius: 3, background: '#eee', overflow: 'hidden', width: '100%' }}>
                  <div style={{ width: `${pct(incValues[i], Math.max(...incValues))}%`, height: '100%', background: e.color }} />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 오른쪽: 선택한 카테고리 */}
        <div className="scroll col" style={{ width: 380, flex: 'none', gap: 14, padding: '22px 24px' }}>
          <div className="row" style={{ gap: 8 }}>
            <i style={{ width: 12, height: 12, borderRadius: 6, background: c.color }} />
            <span style={{ fontSize: 20 }}>{c.name}</span>
            <span className="grow" />
            <span className="g" style={{ fontSize: 10 }}>
              카테고리를 누르면 바뀌어요
            </span>
          </div>
          <span style={{ fontSize: 28, color: 'var(--red)' }}>{won(values[cat])}</span>
          <div className="row" style={{ gap: 6 }}>
            {[
              ['쓴 날', `${used}일`],
              ['하루 평균', `${(elapsed ? Math.round(values[cat] / elapsed / 100) * 100 : 0).toLocaleString('ko-KR')}원`],
              ['가장 많이 쓴 날', used ? `${mo.label} ${topDay}일` : '-'],
            ].map(([k, v]) => (
              <div key={k} className="col grow" style={{ background: '#f2f2f2', borderRadius: 0, padding: '8px 10px', gap: 2 }}>
                <span className="g" style={{ fontSize: 10 }}>
                  {k}
                </span>
                <span style={{ fontSize: 13 }}>{v}</span>
              </div>
            ))}
          </div>
          <div className="row" style={{ alignItems: 'flex-end', gap: 3, height: 70 }}>
            {daily.map((v, d) => (
              <div key={d} className="grow" style={{ height: d < elapsed ? Math.max(2, Math.round((v / max) * 70)) : 2, background: d === elapsed - 1 && mo.key === cur.key ? '#c9575e' : d < elapsed ? c.color : '#e6e6e6', borderRadius: 2 }} />
            ))}
          </div>
          <div className="row g" style={{ fontSize: 9 }}>
            <span>1일</span>
            <span className="grow" />
            <span>{nDays}일</span>
          </div>
          <div className="col">
            {!items.length && <span className="g" style={{ fontSize: 12, padding: '10px 0' }}>{mo.label}에는 {c.name} 기록이 없어요</span>}
            {itemDays.map((date) => {
              const list = items.filter((l) => l.date === date);
              const dd = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8)));
              return (
                <div key={date} className="col">
                  <div className="row g" style={{ fontSize: 12, padding: '10px 0 6px' }}>
                    {dd.getMonth() + 1}월 {dd.getDate()}일 ({DAY_KO[dd.getDay()]})
                    <span className="grow" />
                    {(-sum(list.map((l) => l.amount))).toLocaleString('ko-KR')}원
                  </div>
                  {list.map((l) => (
                    <div key={l.id} className="row" style={{ fontSize: 14, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                      {l.name}
                      <span className="grow" />
                      <span style={{ color: 'var(--red)' }}>{l.amount.toLocaleString('ko-KR')}원</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
