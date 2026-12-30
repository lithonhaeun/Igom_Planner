export const won = (n: number, sign = false) => {
  const s = Math.abs(n).toLocaleString('ko-KR') + '원';
  if (n < 0) return '-' + s;
  return (sign && n > 0 ? '+' : '') + s;
};

export const hhmm = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export const dur = (m: number) => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return [h ? `${h}시간` : '', r ? `${r}분` : ''].filter(Boolean).join(' ');
};

export const ymd = (dt: Date) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

export const WEEK_MON = ['월', '화', '수', '목', '금', '토', '일'];
export const WEEK_SUN = ['일', '월', '화', '수', '목', '금', '토'];

export const koDay = (dt: Date) => WEEK_SUN[dt.getDay()];

export const addDays = (dt: Date, n: number) => {
  const x = new Date(dt);
  x.setDate(x.getDate() + n);
  return x;
};

export const sameDay = (a: Date, b: Date) => ymd(a) === ymd(b);

/** 일요일 시작 달력 칸 (앞뒤 달 포함, 5~6주) */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const offset = first.getDay(); // 일=0
  const start = addDays(first, -offset);
  const last = new Date(year, month + 1, 0);
  const total = Math.ceil((offset + last.getDate()) / 7) * 7;
  return Array.from({ length: total }, (_, i) => addDays(start, i));
}

/** 그 주의 일요일 */
export const startOfWeek = (dt: Date) => addDays(dt, -dt.getDay());

export const ampm = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const tag = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${tag} ${h12}${mm ? ':' + String(mm).padStart(2, '0') : '시'}`;
};

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');
