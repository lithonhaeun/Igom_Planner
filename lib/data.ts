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
  calName?: string; // Google에서 온 일정이면 어느 캘린더인지
  color?: string; // Google 일정 색 (#hex). 있으면 카테고리 색 대신 이 색으로 그려요
  calColor?: boolean; // 색이 일정 자체 색이 아니라 캘린더 색에서 왔는지
  readOnly?: boolean; // 구독 캘린더처럼 고칠 수 없는 일정
};

const d = (day: number, m = 12, y = 2026) =>
  `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

export const EVENTS: CalEvent[] = [
  { id: 'e1', date: d(1), start: 600, end: 660, title: '팀 회의', cat: 'W' },
  { id: 'e2', date: d(3), start: 840, end: 900, title: '병원', cat: 'P' },
  { id: 'e3', date: d(5), title: '친구 생일', cat: 'E', allDay: true },
  { id: 'e4', date: d(8), span: 3, title: '제주 출장', cat: 'W', allDay: true },
  { id: 'e5', date: d(12), title: '코딩 스터디', cat: 'P', allDay: true },
  { id: 'e6', date: d(15), title: '월세 납부', cat: 'U', allDay: true },
  { id: 'e7', date: d(17), start: 1140, end: 1200, title: '치과', cat: 'P' },
  { id: 'e8', date: d(19), start: 1110, end: 1260, title: '송년회', cat: 'E' },
  { id: 'e11', date: d(20), start: 660, end: 780, title: '브런치 약속', cat: 'E' },
  { id: 'e12', date: d(20), start: 900, end: 1080, title: '바이브 코딩 스터디', cat: 'P' },
  { id: 'e13', date: d(20), start: 1260, end: 1320, title: '주간 회고', cat: 'P' },
  // 이번 주
  { id: 'w1', date: d(21), start: 420, end: 450, title: '모닝 루틴', cat: 'P' },
  { id: 'w2', date: d(21), start: 540, end: 720, title: '근무', cat: 'W' },
  { id: 'w3', date: d(21), start: 780, end: 1080, title: '근무', cat: 'W' },
  { id: 'w4', date: d(21), start: 1110, end: 1170, title: '운동', cat: 'P' },
  { id: 'w5', date: d(21), start: 1200, end: 1350, title: '바이브 코딩', cat: 'P' },
  { id: 'w6', date: d(22), start: 540, end: 720, title: '근무', cat: 'W' },
  { id: 'w7', date: d(22), start: 840, end: 900, title: '디자인 리뷰', cat: 'E' },
  { id: 'w8', date: d(22), start: 900, end: 1080, title: '근무', cat: 'W' },
  { id: 'w9', date: d(22), start: 1260, end: 1350, title: '독서', cat: 'P' },
  { id: 'w10', date: d(23), start: 540, end: 1080, title: '근무', cat: 'W' },
  { id: 'w11', date: d(23), start: 1140, end: 1200, title: '운동', cat: 'P' },
  { id: 'w12', date: d(23), start: 1260, end: 1350, title: '바이브 코딩', cat: 'P' },
  { id: 'w13', date: d(24), span: 3, title: '크리스마스 연휴', cat: 'E', allDay: true },
  { id: 'w14', date: d(24), start: 540, end: 840, title: '근무 (반차)', cat: 'W' },
  { id: 'w15', date: d(24), start: 1080, end: 1260, title: '이브 디너', cat: 'E' },
  { id: 'w16', date: d(25), start: 360, end: 600, title: '늦잠', cat: 'Z' },
  { id: 'w17', date: d(25), start: 720, end: 960, title: '가족 모임', cat: 'E' },
  { id: 'w18', date: d(25), start: 1200, end: 1320, title: '영화', cat: 'U' },
  { id: 'w19', date: d(26), start: 600, end: 780, title: '바이브 코딩', cat: 'P' },
  { id: 'w20', date: d(26), start: 900, end: 1050, title: '카페', cat: 'E' },
  { id: 'w21', date: d(27), start: 600, end: 720, title: '대청소', cat: 'U' },
  { id: 'w22', date: d(27), start: 780, end: 900, title: '장보기', cat: 'U' },
  { id: 'w23', date: d(27), start: 1200, end: 1260, title: '주간 회고', cat: 'P' },
  { id: 'e9', date: d(29), title: '연말 정산', cat: 'U', allDay: true },
  { id: 'e10', date: d(31), title: '송구영신', cat: 'E', allDay: true },
];

export type Block = [number, number, string, Cat];

// 오늘 계획 (타임박스 예상)
export const PLAN: Block[] = [
  [0, 420, '수면하기', 'Z'],
  [420, 450, '모닝 루틴', 'P'],
  [450, 460, '보충제 섭취', 'F'],
  [460, 540, '출근 이동', 'U'],
  [540, 720, '근무하기', 'W'],
  [720, 780, '건강한 섭취', 'F'],
  [780, 1080, '근무하기', 'W'],
  [1080, 1110, '퇴근 이동', 'U'],
  [1110, 1170, '운동', 'P'],
  [1170, 1200, '저녁 섭취', 'F'],
  [1200, 1350, '바이브 코딩', 'E'],
  [1350, 1380, '취침 루틴', 'P'],
  [1380, 1440, '수면하기', 'Z'],
];

// 오늘 실제 기록 (타임박스 실제 / 타임라인)
export const ACTUAL: Block[] = [
  [0, 445, '수면하기', 'Z'],
  [445, 465, '모닝 루틴', 'P'],
  [465, 475, '보충제 섭취', 'F'],
  [475, 550, '출근 이동', 'U'],
  [550, 725, '근무하기', 'W'],
  [725, 740, '잡무 처리', 'U'],
  [740, 790, '건강한 섭취', 'F'],
  [790, 1085, '근무하기', 'W'],
  [1085, 1120, '퇴근 이동', 'U'],
  [1120, 1165, '운동', 'P'],
  [1165, 1200, '저녁 섭취', 'F'],
  [1200, 1260, '바이브 코딩', 'E'],
];

// 타임라인 목록 (요약 버전)
export const RECORDS: Block[] = [
  [0, 420, '수면', 'Z'],
  [420, 450, '모닝 루틴', 'P'],
  [450, 540, '외출 준비, 이동', 'U'],
  [540, 720, '근무', 'W'],
  [720, 780, '점심', 'U'],
  [780, 1080, '근무', 'W'],
  [1080, 1110, '퇴근 이동', 'U'],
  [1110, 1170, '운동', 'P'],
  [1170, 1200, '저녁', 'U'],
  [1200, 1260, '바이브 코딩', 'P'],
];

export type Action = { id: string; title: string; done: boolean; at?: string };
export const ACTIONS: Action[] = [
  { id: 'a1', at: '7:10', title: '보충제 섭취', done: true },
  { id: 'a2', at: '7:30', title: '모닝 루틴', done: true },
  { id: 'a3', at: '8:40', title: '이동 루틴', done: true },
  { id: 'a4', title: '정리 루틴', done: false },
  { id: 'a5', at: '8:20', title: '외출 준비 루틴', done: true },
  { id: 'a6', at: '18:30', title: '외출 후 루틴', done: true },
  { id: 'a7', title: '취침 루틴', done: false },
  { id: 'a8', at: '19:40', title: '잡무 처리하기', done: true },
  { id: 'a9', title: '물 2리터 마시기', done: false },
];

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
  /** 마지막으로 바뀐 시각(ms) — 미리 알림과 맞출 때 어느 쪽이 새건지 봐요 */
  u?: number;
  /** 짝지은 아이폰 미리 알림 id */
  rid?: string;
  /** 미리 알림에 날짜가 없는 할일 (date는 처음 들어온 날) */
  undated?: boolean;
};

export const TODOS: Todo[] = [
  { id: 't1', title: '딸기 스크럽', date: d(4), tag: '할 일' },
  { id: 't2', title: '블로그 글 쓰기', date: d(5), tag: '공부' },
  { id: 't3', title: '팩', date: d(9), tag: '할 일' },
  { id: 't4', title: '모델링팩', date: d(10), tag: '할 일' },
  { id: 'e-today', title: '바이브 코딩', date: d(21), time: '오후 8:00', tag: '일정, 생산적', isEvent: true, cat: 'P' },
  {
    id: 't5',
    title: '내일 준비물 챙기기',
    date: d(21),
    time: '오후 10:20',
    tag: '할 일',
    subtasks: [
      { title: '충전기', done: true },
      { title: '노트북', done: false },
      { title: '학생증', done: false },
    ],
  },
  { id: 't6', title: '정리 루틴', date: d(21), time: '오후 10:30', tag: '오늘의 행동' },
  { id: 't7', title: '취침 루틴', date: d(21), time: '오후 10:30', tag: '오늘의 행동' },
  { id: 't11', title: '블로그 글 쓰기', date: d(20), time: '오후 10:00', tag: '공부' },
  { id: 't12', title: '장보기', date: d(26), time: '오후 6:00', tag: '할 일' },
  { id: 't8', title: '토익 LC 파트2 복습', date: d(21), tag: '토익' },
  { id: 'e-22', title: '디자인 리뷰', date: d(22), time: '오후 2:00', tag: '일정, 근무', isEvent: true, cat: 'W' },
  { id: 't9', title: '블로그 회고 쓰기', date: d(22), time: '오후 11:00', tag: '공부' },
  { id: 'e-24', title: '이브 디너', date: d(24), time: '오후 6:00', tag: '일정', isEvent: true, cat: 'E' },
  { id: 't10', title: '선물 포장하기', date: d(24), time: '오후 5:00', tag: '할 일' },
  { id: 'c1', title: '보충제 섭취', date: d(21), tag: '오늘의 행동', done: true },
  { id: 'c2', title: '모닝 루틴', date: d(21), tag: '오늘의 행동', done: true },
  { id: 'c3', title: '이동 루틴', date: d(21), tag: '오늘의 행동', done: true },
  { id: 'c4', title: '외출 준비 루틴', date: d(21), tag: '오늘의 행동', done: true },
  { id: 'c5', title: '외출 후 루틴', date: d(21), tag: '오늘의 행동', done: true },
  { id: 'c6', title: '잡무 처리하기', date: d(21), tag: '오늘의 행동', done: true },
];

// ---------------- 재무 (Notion 가계부 구조) ----------------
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

export const MONTHS = ['7월', '8월', '9월', '10월', '11월', '12월'];
export const MONTHLY_EXPENSE: Record<string, number[]> = {
  '7월': [228000, 106000, 61000, 72000, 64000, 49000, 30000, 55000, 47000, 48000],
  '8월': [245000, 108000, 92000, 81000, 60000, 58000, 50000, 40000, 38000, 38000],
  '9월': [210000, 109000, 52000, 66000, 62000, 51000, 0, 40000, 52000, 48000],
  '10월': [256000, 110000, 120000, 95000, 63000, 66000, 50000, 60000, 35000, 25000],
  '11월': [231000, 110000, 70000, 84000, 61000, 52000, 0, 55000, 42000, 35000],
  '12월': [238000, 110000, 89000, 76000, 62000, 54000, 50000, 45000, 41000, 30000],
};
export const MONTHLY_INCOME: Record<string, number[]> = {
  '7월': [560000, 300000, 120000],
  '8월': [600000, 300000, 120000],
  '9월': [620000, 300000, 130000],
  '10월': [580000, 300000, 110000],
  '11월': [650000, 300000, 150000],
  '12월': [620000, 300000, 150000],
};

export type Ledger = { id: string; date: string; name: string; cat: string; amount: number };
export const LEDGER: Ledger[] = [
  { id: 'l1', date: d(21), name: '점심 김치찌개', cat: '식비', amount: -8500 },
  { id: 'l2', date: d(21), name: '버스', cat: '교통비', amount: -1500 },
  { id: 'l3', date: d(21), name: '카페 라떼', cat: '간식', amount: -4800 },
  { id: 'l4', date: d(20), name: '12월 근로 급여', cat: '근로', amount: 620000 },
  { id: 'l5', date: d(20), name: '영화', cat: '데이트', amount: -24000 },
  { id: 'l6', date: d(19), name: '송년회', cat: '유흥', amount: -35000 },
  { id: 'l7', date: d(18), name: '다이소', cat: '생필품', amount: -12000 },
  { id: 'l8', date: d(18), name: '넷플릭스', cat: '매월 지출', amount: -13500 },
  { id: 'l9', date: d(17), name: '적금 이체', cat: '저축', amount: -200000 },
  { id: 'l10', date: d(16), name: '친구 결혼식', cat: '축의', amount: -50000 },
  { id: 'l11', date: d(15), name: '12월 용돈', cat: '용돈', amount: 300000 },
];

export type Recurring = {
  id: string;
  name: string;
  amount: number;
  repeat: '매주' | '매달' | '매년';
  day: number; // 매달: 일, 매주: 0~6 (월~일), 매년: 월*100+일
  cat: string;
  on: boolean;
};
export const RECURRING: Recurring[] = [
  { id: 'r1', name: '통신비', amount: 55000, repeat: '매달', day: 10, cat: '매월 지출', on: true },
  { id: 'r2', name: '유튜브 프리미엄', amount: 14900, repeat: '매달', day: 5, cat: '매월 지출', on: true },
  { id: 'r3', name: '넷플릭스', amount: 13500, repeat: '매달', day: 18, cat: '매월 지출', on: true },
  { id: 'r4', name: '적금', amount: 200000, repeat: '매달', day: 17, cat: '저축', on: true },
  { id: 'r5', name: '헬스장', amount: 30000, repeat: '매달', day: 1, cat: '매월 지출', on: false },
];

// ---------------- 일기 (Notion 일기 구조) ----------------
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
  { date: '2026-12-01', status: '노력했다', title: '기말 과제 시작' },
  { date: '2026-12-02', status: '갓생!', title: '아침 6시 기상 성공' },
  { date: '2026-12-03', status: '놀았다', title: '하루 종일 넷플릭스' },
  { date: '2026-12-04', status: '노력했다', title: '병원 다녀온 날' },
  { date: '2026-12-05', status: '갓생!', title: '친구 생일 파티' },
  { date: '2026-12-06', status: '놀았다', title: '늦잠 자고 산책' },
  { date: '2026-12-07', status: '노력했다', title: '피지컬 AI 발표 준비' },
  { date: '2026-12-08', status: '갓생!', title: '제주 출장 첫날' },
  { date: '2026-12-09', status: '노력했다', title: '출장 둘째 날' },
  { date: '2026-12-10', status: '놀았다', title: '출장 마지막, 바다' },
  { date: '2026-12-12', status: '갓생!', title: '코딩 스터디 완주' },
  { date: '2026-12-13', status: '놀았다', title: '집콕' },
  { date: '2026-12-14', status: '노력했다', title: '시험 공부 몰입' },
  { date: '2026-12-15', status: '노력했다', title: '가계부 정리한 날' },
  { date: '2026-12-16', status: '갓생!', title: '타임박스 첫 사용' },
  { date: '2026-12-17', status: '놀았다', title: '치과, 쉬는 날' },
  { date: '2026-12-18', status: '노력했다', title: '블로그 2편 완성' },
  { date: '2026-12-19', status: '갓생!', title: '송년회' },
  {
    date: '2026-12-20',
    status: '갓생!',
    title: '브런치하고 스터디한 일요일',
    weather: '맑음, 영하 2도',
    areas: ['지적 성장', '가족 및 친구', '여가·오락·취미'],
    thanks: '브런치 같이 먹어준 친구, 스터디에서 질문에 답해준 사람들',
    body:
      '아침에 친구랑 브런치를 먹었다. 오랜만에 수다를 떨어서 기분이 좋았다.\n\n오후에는 바이브 코딩 스터디. 플래너 앱 디자인을 피그마로 정리했는데 생각보다 오래 걸렸다. 그래도 화면이 하나씩 생기니까 재밌다.\n\n밤에는 이번 주 회고를 했다. 다음 주에는 운동을 세 번 하기로.',
  },
];

export const LIFE_AREAS = ['신체 건강', '정서적 건강', '지적 성장', '비즈니스/직업', '재정', '가족/친구', '로맨스', '여가/취미'];
export const AREA_TODAY = [0.9, 0.4, 0.5, 1.0, 0.1, 0.15, 0.1, 0.3];
export const AREA_AVG = [0.8, 0.55, 0.6, 0.85, 0.2, 0.45, 0.35, 0.5];

export const MONTH_EN = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

// 하루 예상 일정 (Day 보기): [시작, 끝, 이름, 카테고리, 설명]
export const DAY_PLAN: [number, number, string, Cat, string][] = [
  [0, 420, '수면', 'Z', '수면'],
  [420, 450, '모닝 루틴', 'P', '생산적'],
  [450, 540, '외출 준비, 이동', 'U', '비생산'],
  [540, 720, '근무', 'W', '근무'],
  [720, 780, '점심', 'U', '비생산'],
  [780, 1080, '근무', 'W', '근무'],
  [1110, 1170, '운동', 'P', '생산적'],
  [1200, 1350, '바이브 코딩', 'P', '생산적'],
  [1350, 1380, '취침 루틴', 'P', '생산적'],
  [1380, 1440, '수면', 'Z', '수면'],
];

/* ---------- D-day · 올해 꼭 할 일 · 공부 기록 (계정별로 저장돼요) ---------- */
export type DDay = { id: string; name: string; date: string };
export const DDAYS: DDay[] = [
  { id: 'd1', name: '크리스마스', date: '2026-12-25' },
  { id: 'd2', name: '송구영신', date: '2026-12-31' },
  { id: 'd3', name: '2027 새해', date: '2027-01-01' },
];
export type Goal = { text: string; done: boolean };
/** 12월에는 내년 목표, 그 밖에는 올해 목표를 보여요 */
export const goalYear = (d: Date) => (d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());
/** 공부 기록 한 줄. Claude와 대화하면 AI가 넣어요 */
export type StudyLog = { id: string; date: string; minutes: number; subject?: string; note?: string };
const STUDY_DEC: Record<number, number> = { 2: 176, 3: 217, 4: 162, 5: 201, 6: 200, 7: 266, 8: 234, 9: 164, 10: 92, 11: 76, 13: 198, 14: 41, 15: 140, 17: 155, 18: 63, 19: 210, 20: 245, 21: 130 };
export const STUDY: StudyLog[] = Object.entries(STUDY_DEC).map(([d, m]) => ({ id: 's' + d, date: `2026-12-${d.padStart(2, '0')}`, minutes: m, subject: '공부' }));
/** 사이트 대화칸: 내가 보낸 말(me)과 Claude가 커넥터로 적어 둔 답장(claude) */
export type ChatMsg = { id: string; who: 'me' | 'claude'; text: string; at: number };
