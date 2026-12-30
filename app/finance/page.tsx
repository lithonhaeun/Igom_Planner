'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SectionHead } from '@/components/Kit';
import PageHeader from '@/components/PageHeader';
import { AddMoneyModal, LedgerModal, recurringLabel, RecurringModal } from '@/components/popups/MoneyModals';
import { EXPENSE_CATS, INCOME_CATS, TODAY, type Ledger, type Recurring } from '@/lib/data';
import { expenseByCat, incomeByCat, lastMonths, monthOf, savingOf } from '@/lib/finance';
import { addLedger, deleteLedger, deleteRecurring, saveRecurring, useStore } from '@/lib/store';
import { koDay, won } from '@/lib/util';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const softOf = (n: string) => (n === '저축' ? '#E8F1E4' : [...EXPENSE_CATS, ...INCOME_CATS].find((c) => c.name === n)?.soft ?? '#EDEDED');

/** 재무: 이번 달 돈 · 매달 나가는 금액 / 월별 막대 · 카테고리 / 최근 내역 — 전부 저장된 가계부로 계산해요 */
export default function FinancePage() {
  const { ledger, recurring } = useStore();
  const [addKind, setAddKind] = useState<'지출' | '수입' | null>(null);
  const [picked, setPicked] = useState<Ledger | null>(null);
  const [editing, setEditing] = useState<{ r: Recurring; isNew: boolean } | null>(null);

  // 예시 모드에서는 예시 기준일(12월 21일)이 든 달, 내 계정이면 이번 달
  const cur = monthOf(TODAY.getFullYear(), TODAY.getMonth());
  const months = lastMonths(cur);
  const prev = months[months.length - 2];
  const income = sum(incomeByCat(ledger, cur));
  const cats = EXPENSE_CATS.map((c, i) => ({ ...c, v: expenseByCat(ledger, cur)[i] })).sort((a, b) => b.v - a.v);
  const expense = sum(cats.map((c) => c.v));
  const saving = savingOf(ledger, cur);
  const lastExpense = sum(expenseByCat(ledger, prev));
  const monthly = months.map((mo) => ({ m: mo.label, key: mo.key, inc: sum(incomeByCat(ledger, mo)), exp: sum(expenseByCat(ledger, mo)) }));
  const mMax = Math.max(1, ...monthly.flatMap((x) => [x.inc, x.exp]));
  const groups = [...new Set(ledger.map((l) => l.date))].sort().reverse().slice(0, 30);
  const shownCats = cats.filter((c) => c.v > 0);
  const monthlyTotal = sum(recurring.filter((r) => r.on).map((r) => r.amount));

  return (
    <>
      <PageHeader
        title="재무"
        sub={`${TODAY.getFullYear()}년 ${TODAY.getMonth() + 1}월`}
        noNav
        extras={
          <>
            <button className="pill-soft red" onClick={() => setAddKind('지출')}>
              - 지출 추가
            </button>
            <button className="pill-soft blue" onClick={() => setAddKind('수입')}>
              + 수입 추가
            </button>
          </>
        }
      />
      <div className="trio-wrap compact">
      <div className="cols trio">
        <section className="c" style={{ width: 520 }}>
          <SectionHead title={`${cur.label} 돈`} meta="이번 달" />
          <div className="col" style={{ marginTop: -8 }}>
            {[
              ['이번 달 수입', '근로, 용돈, ㄱㅇㄴ 수입', income, 'var(--blue)'],
              ['이번 달 지출', `지난달(${prev.label})보다 ${expense >= lastExpense ? '+' : '-'}${Math.abs(expense - lastExpense).toLocaleString('ko-KR')}원`, expense, 'var(--red)'],
              ['저축', '분류가 "저축"인 기록', saving, 'var(--green)'],
              ['남은 돈', '수입 - 지출 - 저축', income - expense - saving, 'var(--ink)'],
            ].map(([k, s, v, c]) => (
              <div key={k as string} className="lrow">
                <div className="col" style={{ gap: 2 }}>
                  <span className="lrow-name">{k}</span>
                  <span className="lrow-sub">{s}</span>
                </div>
                <span className="grow" />
                <span className="amt" style={{ fontSize: 18, color: c as string }}>{won(v as number)}</span>
              </div>
            ))}
          </div>

          <SectionHead title="매달 나가는 금액" meta={`매달 합계 -${monthlyTotal.toLocaleString('ko-KR')}원`} />
          <div className="col" style={{ marginTop: -8 }}>
            {!recurring.length && <span className="g" style={{ fontSize: 12, padding: '8px 0' }}>통신비, 구독처럼 매달 나가는 돈을 넣어 두세요</span>}
            {recurring.map((r) => (
              <button key={r.id} className="lrow" onClick={() => setEditing({ r, isNew: false })} title="누르면 금액과 날짜를 고쳐요">
                <span style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid var(--btn-line)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, flex: 'none', color: r.on ? undefined : 'var(--gray)' }}>
                  {r.repeat === '매달' ? (r.day === 32 ? '말일' : `${r.day}일`) : r.repeat === '매주' ? '매주' : '매년'}
                </span>
                <div className="col" style={{ gap: 2, minWidth: 0 }}>
                  <span className="lrow-name" style={{ color: r.on ? undefined : 'var(--gray)' }}>
                    {r.name}
                  </span>
                  <span className="lrow-sub">{r.on ? `${r.cat} · ${recurringLabel(r)}` : '일시정지'}</span>
                </div>
                <span className="grow" />
                <span className="amt" style={{ fontSize: 13, color: !r.on ? 'var(--gray)' : r.cat === '저축' ? 'var(--green)' : 'var(--red)' }}>-{won(r.amount)}</span>
              </button>
            ))}
            <button
              className="lrow"
              style={{ color: 'var(--gray)', fontSize: 14, justifyContent: 'center', borderBottom: 'none' }}
              onClick={() => setEditing({ r: { id: 'r' + Date.now(), name: '', amount: 0, repeat: '매달', day: 1, cat: '매월 지출', on: true }, isNew: true })}
            >
              + 고정 지출 넣기
            </button>
          </div>
        </section>

        <section className="c fill">
          <SectionHead title="월별 수입 · 지출" meta="누르면 내역 상세로 가요" href="/finance/detail" />
          <Link href="/finance/detail" className="row" style={{ alignItems: 'flex-end', height: 300, borderBottom: '1px solid var(--line)', flex: 'none' }}>
            {monthly.map(({ m, key, inc, exp }) => (
              <div key={key} className="col" style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                <div className="row" style={{ alignItems: 'flex-end', gap: 6 }}>
                  {[
                    [inc, '#9CC3DA'],
                    [exp, '#E8A9AC'],
                  ].map(([v, c], i) => (
                    <div key={i} className="col" style={{ alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11, color: '#666' }}>{Math.round((v as number) / 10000)}만</span>
                      <i style={{ width: 30, height: Math.round(((v as number) / mMax) * 190), background: c as string, borderRadius: '4px 4px 0 0' }} />
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 13, color: key === cur.key ? 'var(--ink)' : 'var(--gray)', paddingBottom: 8 }}>{m}</span>
              </div>
            ))}
          </Link>
          <div className="row" style={{ gap: 14, fontSize: 12, color: '#666', marginTop: -6 }}>
            {[
              ['#9CC3DA', '수입'],
              ['#E8A9AC', '지출'],
            ].map(([c, l]) => (
              <span key={l} className="row" style={{ gap: 5 }}>
                <i style={{ width: 12, height: 12, borderRadius: 3, background: c }} />
                {l}
              </span>
            ))}
          </div>

          <SectionHead title={`${cur.label} 카테고리별 지출`} meta={won(expense)} />
          <div className="col" style={{ gap: 4, marginTop: -6 }}>
            {!shownCats.length && <span className="g" style={{ fontSize: 12 }}>이번 달 지출 기록이 아직 없어요</span>}
            {shownCats.map((c) => (
              <Link key={c.name} href={`/finance/category/${encodeURIComponent(c.name)}`} className="row cat-row" title={`${c.name} 상세 보기`}>
                <span style={{ width: 86, fontSize: 14, flex: 'none' }}>{c.name}</span>
                <span className="hbar">
                  <i style={{ width: `${(c.v / shownCats[0].v) * 100}%`, background: c.color }} />
                </span>
                <span style={{ width: 84, textAlign: 'right', fontSize: 14, flex: 'none' }}>{won(c.v)}</span>
                <span style={{ width: 36, textAlign: 'right', fontSize: 12, color: 'var(--gray)', flex: 'none' }}>{Math.round((c.v / expense) * 100)}%</span>
                <span style={{ color: '#c4c4c4', fontSize: 14 }}>›</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="c" style={{ width: 520 }}>
          <SectionHead title="최근 내역" meta="최근 30일치" />
          <div className="col" style={{ gap: 4, marginTop: -8 }}>
            {!groups.length && <span className="g" style={{ fontSize: 12, padding: '8px 0' }}>위의 지출·수입 추가로 기록해 보세요. Claude에게 말해도 돼요</span>}
            {groups.map((date) => {
              const [y, m, d] = date.split('-').map(Number);
              return (
                <div key={date} className="col">
                  <span style={{ fontSize: 12, color: 'var(--gray)', paddingTop: 8 }}>
                    {m}월 {d}일 ({koDay(new Date(y, m - 1, d))})
                  </span>
                  {ledger
                    .filter((l) => l.date === date)
                    .map((l) => (
                      <button key={l.id} className="lrow" style={{ padding: '9px 0' }} onClick={() => setPicked(l)}>
                        <span style={{ fontSize: 13 }}>{l.name}</span>
                        <span className="tag" style={{ background: softOf(l.cat) }}>
                          {l.cat}
                        </span>
                        <span className="grow" />
                        <span className="amt" style={{ fontSize: 13, color: l.amount > 0 ? 'var(--blue)' : l.cat === '저축' ? 'var(--green)' : 'var(--red)' }}>{won(l.amount, true)}</span>
                      </button>
                    ))}
                </div>
              );
            })}
          </div>
        </section>
      </div>
      </div>

      <AddMoneyModal kind={addKind} onClose={() => setAddKind(null)} onAdd={(l) => addLedger(l)} />
      <LedgerModal item={picked} onClose={() => setPicked(null)} onDelete={(id) => deleteLedger(id)} />
      <RecurringModal
        item={editing?.r ?? null}
        isNew={editing?.isNew}
        onClose={() => setEditing(null)}
        onSave={saveRecurring}
        onDelete={deleteRecurring}
      />
    </>
  );
}
