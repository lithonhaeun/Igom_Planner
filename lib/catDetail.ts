// 연결 전(예시 모드)에 보여 줄 가계부 예시 만들기
// 12월은 카테고리마다 내역을 만들고, 7~11월은 카테고리별 합계 한 줄씩 넣어요.
// Google을 연결하면 내 계정 가계부(처음엔 비어 있음)로 바뀌어요.
import { EXPENSE_CATS, INCOME_CATS, LEDGER, MONTHLY_EXPENSE, MONTHLY_INCOME, MONTHS, type Ledger } from './data';

export type CatItem = { id: string; day: number; name: string; kind: string; amount: number };

// 식비는 Figma 시안에 그린 숫자 그대로 (합계 238,000원)
const FOOD_DAYS = [12000, 8400, 0, 21200, 22000, 9800, 7200, 24600, 14200, 16800, 0, 13500, 6900, 9200, 8800, 11300, 7600, 10400, 12800, 12800, 8500];
const FOOD_LAST: Record<number, [string, string, number][]> = {
  15: [['점심', '점심', 8800]],
  16: [['점심', '점심', 6500], ['카페 디저트', '카페·디저트', 4800]],
  17: [['점심', '점심', 7600]],
  18: [['편의점', '편의점·간식', 2400], ['저녁 배달', '저녁·배달', 8000]],
  19: [['아침 빵', '편의점·간식', 3800], ['점심', '점심', 9000]],
  20: [['브런치', '브런치·외식', 12800]],
  21: [['점심 김치찌개', '점심', 8500]],
};

// 다른 카테고리는 이름 목록과 한 번에 쓰는 돈으로 만들어요
const POOL: Record<string, { ticket: number; names: [string, string][] }> = {
  '매월 지출': { ticket: 15000, names: [['클라우드 저장공간', '구독'], ['음악 스트리밍', '구독'], ['앱 구독', '구독']] },
  패션: { ticket: 30000, names: [['니트', '옷'], ['양말', '잡화'], ['머리끈', '잡화'], ['겨울 장갑', '잡화']] },
  데이트: { ticket: 26000, names: [['저녁 데이트', '식사'], ['카페', '카페'], ['전시', '놀거리']] },
  교통비: { ticket: 3000, names: [['지하철', '대중교통'], ['버스', '대중교통'], ['택시', '택시']] },
  간식: { ticket: 4800, names: [['카페 라떼', '카페'], ['붕어빵', '길거리'], ['편의점 과자', '편의점']] },
  축의: { ticket: 50000, names: [['결혼식 축의금', '축의금']] },
  유흥: { ticket: 25000, names: [['노래방', '놀거리'], ['술자리', '술자리']] },
  생필품: { ticket: 12000, names: [['다이소', '생활용품'], ['세제', '생활용품'], ['휴지', '생활용품']] },
  'ㄱㅇㄴ 지출': { ticket: 10000, names: [['기타 지출', '기타']] },
};
const RECUR: Record<string, [number, string, number][]> = {
  '매월 지출': [[5, '유튜브 프리미엄', 14900], [10, '통신비', 55000]],
};

/** 이름에서 만든 씨앗으로 매번 같은 예시가 나오게 */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function catItems(cat: string): CatItem[] {
  const idx = EXPENSE_CATS.findIndex((c) => c.name === cat);
  if (idx < 0) return [];
  const total = MONTHLY_EXPENSE['12월'][idx];
  const days = 21; // 예시 기준일 12월 21일까지

  if (cat === '식비') {
    const out: CatItem[] = [];
    FOOD_DAYS.forEach((v, i) => {
      const day = i + 1;
      if (!v) return;
      const fixed = FOOD_LAST[day];
      if (fixed) fixed.forEach(([name, kind, amount], j) => out.push({ id: `f${day}-${j}`, day, name, kind, amount }));
      else if (v >= 20000) {
        const lunch = Math.round((v * 0.4) / 100) * 100;
        out.push({ id: `f${day}-0`, day, name: '점심', kind: '점심', amount: lunch });
        out.push({ id: `f${day}-1`, day, name: day === 8 ? '제주 흑돼지' : '저녁 외식', kind: '브런치·외식', amount: v - lunch });
      } else if (v >= 12000) {
        out.push({ id: `f${day}-0`, day, name: '점심', kind: '점심', amount: v - 4300 });
        out.push({ id: `f${day}-1`, day, name: '카페', kind: '카페·디저트', amount: 4300 });
      } else out.push({ id: `f${day}-0`, day, name: v > 8000 ? '저녁 배달' : '점심', kind: v > 8000 ? '저녁·배달' : '점심', amount: v });
    });
    return out;
  }

  const r = rng(cat);
  const out: CatItem[] = [];
  // 실제 가계부 기록 · 고정 지출
  LEDGER.filter((l) => l.cat === cat).forEach((l) => out.push({ id: l.id, day: Number(l.date.slice(8)), name: l.name, kind: l.name, amount: -l.amount }));
  (RECUR[cat] ?? []).forEach(([day, name, amount], i) => out.push({ id: `r${i}`, day, name, kind: '고정 지출', amount }));
  const pool = POOL[cat] ?? { ticket: 10000, names: [[cat, cat]] };
  let left = total - out.reduce((a, b) => a + b.amount, 0);
  let n = 0;
  while (left > 0) {
    const [name, kind] = pool.names[Math.floor(r() * pool.names.length)];
    let amount = Math.round((pool.ticket * (0.6 + r() * 0.8)) / 100) * 100;
    if (left - amount < pool.ticket * 0.3) amount = left;
    out.push({ id: `g${n++}`, day: 1 + Math.floor(r() * days), name, kind, amount });
    left -= amount;
  }
  return out;
}

/** 예시 가계부 전체 (12월 내역 + 7~11월 합계) */
export function demoLedger(): Ledger[] {
  const out: Ledger[] = [];
  const seen = new Set<string>();
  for (const c of EXPENSE_CATS) {
    for (const it of catItems(c.name)) {
      const id = it.id.startsWith('l') ? it.id : `x-${c.name}-${it.id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, date: `2026-12-${String(it.day).padStart(2, '0')}`, name: it.name, cat: c.name, amount: -it.amount });
    }
  }
  // 12월 수입·저축은 원래 예시 그대로
  for (const l of LEDGER) if (!seen.has(l.id) && (l.amount > 0 || l.cat === '저축')) out.push(l);
  out.push({ id: 'x-inc-etc', date: '2026-12-12', name: '중고 판매', cat: 'ㄱㅇㄴ 수입', amount: 150000 });
  MONTHS.slice(0, -1).forEach((m) => {
    const mm = String(parseInt(m)).padStart(2, '0');
    EXPENSE_CATS.forEach((c, i) => {
      const v = MONTHLY_EXPENSE[m][i];
      if (v) out.push({ id: `x-${mm}-${i}`, date: `2026-${mm}-15`, name: `${c.name} 합계`, cat: c.name, amount: -v });
    });
    INCOME_CATS.forEach((c, i) => out.push({ id: `x-${mm}-i${i}`, date: `2026-${mm}-10`, name: `${c.name} 합계`, cat: c.name, amount: MONTHLY_INCOME[m][i] }));
  });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
