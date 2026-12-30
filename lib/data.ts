// 예시 데이터. 로그인 전에 보여 주는 화면이에요.

export type Cat = 'P' | 'U' | 'W' | 'Z' | 'E' | 'F';

export const CAT_NAME: Record<Cat, string> = {
  P: '생산적',
  U: '비생산',
  W: '근무',
  Z: '수면',
  E: '일정',
  F: '섭취',
};

// 파스텔 칠하기 색 / 진한 강조 색
export const FILL: Record<Cat, string> = {
  Z: '#CFE3EE',
  W: '#EEF6DA',
  P: '#F6DADB',
  U: '#E3E0F4',
  F: '#CFE6B4',
  E: '#F3E7A6',
};
export const ACC: Record<Cat, string> = {
  Z: '#9CC3DA',
  W: '#C5DB98',
  P: '#E8A9AC',
  U: '#B9B1E3',
  F: '#9CCB74',
  E: '#E3CC5C',
};

// 일정 블록 색: Google 색이 있으면 그 색(진하게) + 흰색을 섞은 연한 색(바탕), 없으면 카테고리 색
const mixWhite = (hex: string, t: number) => {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  const ch = (v: number) => Math.round(v + (255 - v) * t).toString(16).padStart(2, '0');
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
};
export const evFill = (e: { cat: Cat; color?: string }) => (e.color ? mixWhite(e.color, 0.62) : FILL[e.cat]);
export const evAcc = (e: { cat: Cat; color?: string }) => (e.color ? mixWhite(e.color, 0.15) : ACC[e.cat]);

// "오늘" (예시 기준일)
// 오늘 = 실제 한국 날짜와 시각 (서버가 다른 시간대여도 같게 나오게 Asia/Seoul로 계산해요)
const kstNow = Object.fromEntries(
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date())
    .map((p) => [p.type, p.value]),
);
export const TODAY = new Date(Number(kstNow.year), Number(kstNow.month) - 1, Number(kstNow.day));
export const NOW_MIN = Number(kstNow.hour) * 60 + Number(kstNow.minute);

export type CalEvent = {
  id: string;
  date: string; // YYYY-MM-DD
  span?: number; // 여러 날
  start?: number; // 분
  end?: number;
  title: string;
  cat: Cat;
  allDay?: boolean;
  calName?: string;
  color?: string; // 일정 색 (#hex). 있으면 카테고리 색 대신 이 색으로 그려요
  calColor?: boolean;
  readOnly?: boolean; // 고칠 수 없는 일정
};

/** 예시 날짜: 오늘에서 k일 뒤 (YYYY-MM-DD) — 예시가 언제 봐도 이번 주에 보이게 */
const rel = (k = 0) => {
  const x = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + k);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

// ---------------- 로그인 전에 보여 주는 예시 (종류마다 하나씩) ----------------
export const EVENTS: CalEvent[] = [{ id: 'e1', date: rel(0), start: 1140, end: 1200, title: '동아리 회의', cat: 'P' }];

export type Block = [number, number, string, Cat];

// 오늘 계획 (타임박스 예상)
export const PLAN: Block[] = [[1200, 1320, '과제하기', 'P']];

// 오늘 실제 기록 (타임박스 실제 / 타임라인)
export const ACTUAL: Block[] = [[1200, 1290, '과제하기', 'P']];

// 타임라인 목록 (요약 버전)
export const RECORDS: Block[] = [[540, 720, '수업', 'W']];

export type Action = { id: string; title: string; done: boolean; at?: string };
export const ACTIONS: Action[] = [{ id: 'a1', at: '8:00', title: '아침 루틴', done: true }];

export type Todo = {
  id: string;
  title: string;
  date: string;
  time?: string;
  tag: string;
  done?: boolean;
  isEvent?: boolean;
  cat?: Cat;
  subtasks?: { title: string; done: boolean }[];
  /** 마지막으로 바뀐 시각(ms) */
  u?: number;
};

export const TODOS: Todo[] = [{ id: 't1', title: '과제 제출하기', date: rel(0), time: '오후 11:00', tag: '할 일' }];

// ---------------- 재무 ----------------
export type ExpenseCat = { name: string; color: string; soft: string };
export const EXPENSE_CATS: ExpenseCat[] = [
  { name: '식비', color: '#E8A9AC', soft: '#F6DADB' },
  { name: '매월 지출', color: '#B9B1E3', soft: '#E3E0F4' },
  { name: '패션', color: '#EBB2CF', soft: '#F9E2EF' },
  { name: '데이트', color: '#CDAE9F', soft: '#EEE0DA' },
  { name: '교통비', color: '#9CC3DA', soft: '#CFE3EE' },
  { name: '간식', color: '#E9D27A', soft: '#FBF3DB' },
  { name: '축의', color: '#EDB98A', soft: '#FAEBDD' },
  { name: '유흥', color: '#9ECDBE', soft: '#DDEDEA' },
  { name: '생필품', color: '#C5DB98', soft: '#EEF6DA' },
  { name: 'ㄱㅇㄴ 지출', color: '#C8C8C8', soft: '#EDEDED' },
];
export const INCOME_CATS: ExpenseCat[] = [
  { name: '근로', color: '#9CC3DA', soft: '#DDEBF7' },
  { name: '용돈', color: '#A8D5C2', soft: '#DDEDEA' },
  { name: 'ㄱㅇㄴ 수입', color: '#E9D27A', soft: '#FBF3DB' },
];

export type Ledger = { id: string; date: string; name: string; cat: string; amount: number };
export const LEDGER: Ledger[] = [{ id: 'l1', date: rel(0), name: '점심 김치찌개', cat: '식비', amount: -8500 }];

export type Recurring = {
  id: string;
  name: string;
  amount: number;
  repeat: '매주' | '매달' | '매년';
  day: number; // 매달: 일, 매주: 0~6 (월~일), 매년: 월*100+일
  cat: string;
  on: boolean;
};
export const RECURRING: Recurring[] = [{ id: 'r1', name: '통신비', amount: 55000, repeat: '매달', day: 10, cat: '매월 지출', on: true }];

// ---------------- 일기 ----------------
export type Status = '갓생!' | '노력했다' | '놀았다';
export const STATUS_STYLE: Record<Status, [string, string]> = {
  '갓생!': ['#D9E8F6', '#2A5C8F'],
  노력했다: ['#DCEFD9', '#2F6B3A'],
  놀았다: ['#EDEDEB', '#5A5A5A'],
};
export const AREAS: Record<string, string> = {
  '신체 건강': '#FBE4E4',
  '정서적 건강': '#F9E2EF',
  '지적 성장': '#DDEBF7',
  '비즈니스와 직업': '#EAE4F2',
  재정: '#FBF3DB',
  '가족 및 친구': '#FAEBDD',
  '로맨스·파트너십': '#EEE0DA',
  '여가·오락·취미': '#DDEDEA',
};
export type Diary = {
  /** 그 날짜 YYYY-MM-DD (하루에 일기 하나) */
  date: string;
  status: Status;
  title: string;
  weather?: string;
  weight?: string;
  areas?: string[];
  thanks?: string;
  /** 시간의 방향 점수: 영역 → 1~7 (근거 있는 영역만) */
  scores?: Record<string, number>;
  /** 점수를 이렇게 매긴 이유 (한 줄에 한 영역) */
  why?: string;
  body?: string;
  /** 블로그처럼 글과 사진을 순서대로 담아요. 사진은 줄인 JPEG 글자 주소(data URL) */
  blocks?: DiaryBlock[];
};
export type DiaryBlock = { id: string; kind: 'text'; text: string } | { id: string; kind: 'photo'; src: string };
export const DIARY: Diary[] = [
  {
    date: rel(0),
    status: '갓생!',
    title: '과제 끝내고 산책한 날',
    weather: '맑음',
    areas: ['지적 성장', '여가·오락·취미'],
    thanks: '같이 과제해 준 친구',
    body: '오전에 과제를 끝냈다. 생각보다 빨리 끝나서 오후에는 산책을 다녀왔다.\n\n내일은 운동도 해 보기로.',
  },
];

export const LIFE_AREAS = ['신체 건강', '정서적 건강', '지적 성장', '비즈니스/직업', '재정', '가족/친구', '로맨스', '여가/취미'];
export const MONTH_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

// 하루 예상 일정 (Day 보기): [시작, 끝, 이름, 카테고리, 설명]
export const DAY_PLAN: [number, number, string, Cat, string][] = [[540, 720, '수업', 'W', '근무']];

/* ---------- D-day · 올해 꼭 할 일 · 공부 기록 (계정별로 저장돼요) ---------- */
export type DDay = { id: string; name: string; date: string };
export const DDAYS: DDay[] = [{ id: 'd1', name: '새해', date: `${TODAY.getFullYear() + 1}-01-01` }];
export type Goal = { text: string; done: boolean };
/** 12월에는 내년 목표, 그 밖에는 올해 목표를 보여요 */
export const goalYear = (d: Date) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());
/** 공부 기록 한 줄. Claude와 대화하면 AI가 넣어요 */
export type StudyLog = { id: string; date: string; minutes: number; subject?: string; note?: string };
export const STUDY: StudyLog[] = [{ id: 's1', date: rel(0), minutes: 90, subject: '공부' }];
