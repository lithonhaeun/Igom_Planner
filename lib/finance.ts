// 재무 화면 계산: 저장된 가계부(ledger) 기록만으로 달별·카테고리별·날짜별 합계를 내요
import { EXPENSE_CATS, INCOME_CATS, type Ledger } from './data';

export type Month = { key: string; label: string; y: number; m: number }; // key: 2026-12, m: 0~11
export const monthOf = (y: number, m: number): Month => {
  const d = new Date(y, m, 1);
  return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: `${d.getMonth() + 1}월`, y: d.getFullYear(), m: d.getMonth() };
};
/** 기준 달까지 최근 n달 (오래된 달부터) */
export const lastMonths = (base: Month, n = 6) => Array.from({ length: n }, (_, i) => monthOf(base.y, base.m - (n - 1 - i)));
export const daysIn = (mo: Month) => new Date(mo.y, mo.m + 1, 0).getDate();

export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const isSaving = (l: Ledger) => l.cat === '저축';
export const isExpense = (l: Ledger) => l.amount < 0 && !isSaving(l);
export const isIncome = (l: Ledger) => l.amount > 0;
/** 모르는 분류는 마지막(ㄱㅇㄴ 지출 / ㄱㅇㄴ 수입)에 넣어요 */
export const expIdx = (cat: string) => {
  const i = EXPENSE_CATS.findIndex((c) => c.name === cat);
  return i < 0 ? EXPENSE_CATS.length - 1 : i;
};
export const incIdx = (cat: string) => {
  const i = INCOME_CATS.findIndex((c) => c.name === cat);
  return i < 0 ? INCOME_CATS.length - 1 : i;
};
export const inMonth = (ledger: Ledger[], mo: Month) => ledger.filter((l) => l.date.startsWith(mo.key));

/** 그 달 카테고리별 지출 (EXPENSE_CATS 순서, 양수) */
export function expenseByCat(ledger: Ledger[], mo: Month) {
  const out = EXPENSE_CATS.map(() => 0);
  for (const l of inMonth(ledger, mo)) if (isExpense(l)) out[expIdx(l.cat)] += -l.amount;
  return out;
}
/** 그 달 카테고리별 수입 (INCOME_CATS 순서) */
export function incomeByCat(ledger: Ledger[], mo: Month) {
  const out = INCOME_CATS.map(() => 0);
  for (const l of inMonth(ledger, mo)) if (isIncome(l)) out[incIdx(l.cat)] += l.amount;
  return out;
}
export const savingOf = (ledger: Ledger[], mo: Month) => -sum(inMonth(ledger, mo).filter(isSaving).map((l) => l.amount));
/** 그 달 날짜별 · 카테고리별 지출: [카테고리][날짜-1] */
export function dailyByCat(ledger: Ledger[], mo: Month) {
  const n = daysIn(mo);
  const out = EXPENSE_CATS.map(() => Array.from({ length: n }, () => 0));
  for (const l of inMonth(ledger, mo)) if (isExpense(l)) out[expIdx(l.cat)][Number(l.date.slice(8)) - 1] += -l.amount;
  return out;
}
/** 지금까지 지난 날 수 (이번 달이면 오늘까지, 지난달이면 그 달 전체) */
export const elapsedDays = (mo: Month, today: Date) => {
  const cur = monthOf(today.getFullYear(), today.getMonth());
  if (mo.key === cur.key) return today.getDate();
  return mo.key < cur.key ? daysIn(mo) : 0;
};
