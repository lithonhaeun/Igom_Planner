'use client';

// 화면끼리 같이 쓰는 데이터
// - Google로 로그인하면 일정·할일·가계부·일기 등이 계정별로 서버(DB)에 저장돼요. 로그인 전에는 예시 데이터예요.
// - Claude 커넥터로 넣은 것도 같은 곳에 저장돼서, 30초마다 다시 받아와요.

import { useSyncExternalStore } from 'react';
import { ACTIONS, ACTUAL, DAY_PLAN, DDAYS, DIARY, EVENTS, PLAN, RECORDS, RECURRING, STUDY, TODOS, type Action, type Recurring, type Block, type CalEvent, type DDay, type Diary, type Goal, type Ledger, type StudyLog, type Todo } from './data';
import { demoLedger } from './catDetail';

type State = { events: CalEvent[]; plan: Block[]; actual: Block[]; records: Block[]; dayplan: Block[]; todos: Todo[]; actions: Action[]; ledger: Ledger[]; diary: Diary[]; ddays: DDay[]; goals: Record<string, Goal[]>; study: StudyLog[]; profile: Profile; recurring: Recurring[]; auth: Auth; save: Save; booting?: boolean };
/** 사람마다 다른 설정 (GitHub 아이디 등) */
export type Profile = { github?: string };
/** Google 로그인 상태 (누구인지 알아보는 데만 써요) */
export type Auth = { checking?: boolean; loggedIn: boolean; email?: string; error?: string };
/** demo: 예시 데이터(저장 안 함) · loading · on: 저장 중 · nodb: 서버에 DB가 아직 없음 · error */
export type Save = { mode: 'demo' | 'loading' | 'on' | 'nodb' | 'error'; pending?: number; at?: number; error?: string };
export type BlockList = 'plan' | 'actual' | 'records' | 'dayplan';

const demo = () => ({ events: [...EVENTS], plan: [...PLAN], actual: [...ACTUAL], records: [...RECORDS],
  dayplan: DAY_PLAN.map(([s, e, l, c]) => [s, e, l, c] as Block),
  todos: [...TODOS],
  actions: [...ACTIONS],
  ledger: demoLedger(),
  recurring: [...RECURRING],
  // 예시 일기에는 영역마다 예시 점수를 붙여 둬요 (시간의 방향 예시)
  diary: DIARY.map((d) => (d.areas?.length ? { ...d, scores: Object.fromEntries(d.areas.map((a, i) => [a, 3 + ((d.date.charCodeAt(9) + i) % 4)])) } : d)),
  ddays: [...DDAYS],
  goals: {} as Record<string, Goal[]>,
  study: [...STUDY],
  profile: {} as Profile,
});
// 처음엔 '불러오는 중'(booting) — 로그인 확인과 내 데이터 받기가 끝날 때까지 예시가 잠깐 보이지 않게 화면을 가려요
let state: State = { ...demo(), auth: { loggedIn: false, checking: true }, save: { mode: 'demo' }, booting: true };
const subs = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  subs.forEach((f) => f());
  if (persistOn) scheduleSave();
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

export const getEvents = () => state.events;
export const getTodos = () => state.todos;
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => state);

let seq = 0;
export const newId = () => `n${Date.now().toString(36)}${seq++}`;

/* ---------- 일정 (계정에 저장해요) ---------- */
export function saveEvent(e: CalEvent) {
  const old = state.events.find((x) => x.id === e.id);
  set({ events: old ? state.events.map((x) => (x.id === e.id ? e : x)) : [...state.events, e] });
}
export function deleteEvent(id: string) {
  set({ events: state.events.filter((x) => x.id !== id) });
}

/* ---------- 로그인 ---------- */
/** 앱을 열 때 한 번: 로그인돼 있으면 계정 데이터를 받아와요 */
export async function startSession() {
  try {
    await startSessionOnce();
  } finally {
    if (state.booting) set({ booting: false });
  }
}
async function startSessionOnce() {
  const st = await fetch('/api/auth/status', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ loggedIn: false, reason: 'network' }));
  if (!st.loggedIn) {
    const why: Record<string, string | undefined> = {
      nocookie: undefined, // 처음부터 로그인 안 한 기기
      noenv: '아직 Vercel에 Google 로그인 설정(환경 변수)이 없어요.',
      badcookie: '로그인 정보를 풀 수 없어요. 다시 로그인해 주세요.',
      network: '서버에 닿지 못했어요. 인터넷을 확인해 주세요.',
    };
    return set({ auth: { loggedIn: false, error: why[st.reason] } });
  }
  set({ auth: { loggedIn: true, email: st.email } });
  await loadUserData();
}
export async function logout() {
  await flushSave();
  await fetch('/api/auth/google/logout', { method: 'POST' }).catch(() => null);
  persistOn = false;
  loaded = false;
  set({ ...demo(), auth: { loggedIn: false }, save: { mode: 'demo' } });
}

/* ---------- 계정별 저장 (서버 DB) ---------- */
// 이름표마다 따로 저장해요: events, plan, todos, ledger … / 일기는 하루에 하나씩 diary/2026-12-05
const LISTS = ['events', 'plan', 'actual', 'records', 'dayplan', 'todos', 'actions', 'ledger', 'ddays', 'study', 'recurring'] as const;
const diaryKey = (d: Diary) => `diary/${d.date}`;
let persistOn = false;
let serverTs = 0; // 서버에서 마지막으로 받은 데이터 시각
let loaded = false;
let lastSaved: Record<string, unknown> = {};
let timer: ReturnType<typeof setTimeout> | null = null;

function snapshot(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of LISTS) out[k] = state[k];
  out.goals = state.goals;
  out.profile = state.profile;
  for (const d of state.diary) out[diaryKey(d)] = d;
  return out;
}
function scheduleSave(ms = 800) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flushSave(), ms);
}
let flushing: Promise<void> | null = null;
/** 바뀐 이름표만 서버에 보내요 */
async function flushSave(): Promise<void> {
  if (!persistOn) return;
  if (flushing) return flushing.then(() => flushSave());
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  const now = snapshot();
  const keys = new Set([...Object.keys(now), ...Object.keys(lastSaved)]);
  const changed = [...keys].filter((k) => now[k] !== lastSaved[k]);
  if (!changed.length) return;
  flushing = (async () => {
    state = { ...state, save: { ...state.save, pending: changed.length } };
    subs.forEach((f) => f());
    let failed: string | undefined;
    for (const k of changed) {
      const raw = now[k];
      const value = raw === undefined ? null : raw;
      const r = await fetch('/api/data', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: k, value }), keepalive: !k.startsWith('diary/') }).catch(() => null);
      if (r?.ok) {
        if (raw === undefined) delete lastSaved[k];
        else lastSaved[k] = raw;
      } else failed = r ? `저장 실패 (${r.status})` : '인터넷 연결을 확인해 주세요';
    }
    state = { ...state, save: failed ? { mode: 'error', error: failed, at: state.save.at } : { mode: 'on', at: Date.now() } };
    subs.forEach((f) => f());
    if (failed) scheduleSave(5000); // 잠시 뒤 다시 시도
  })();
  await flushing;
  flushing = null;
}

/** Claude가 커넥터로 넣은 것처럼, 다른 곳에서 바뀐 데이터를 다시 받아와요.
 *  이 기기에서 아직 저장 안 한 칸은 건드리지 않아요 */
export async function refreshUserData() {
  if (!persistOn || flushing) return;
  const r = await fetch(`/api/data?since=${serverTs}`, { cache: 'no-store' }).catch(() => null);
  if (!r?.ok) return;
  const j = (await r.json().catch(() => ({}))) as { data?: Record<string, unknown>; ts?: number };
  serverTs = Math.max(serverTs, Number(j.ts) || 0);
  const data = j.data ?? {};
  if (!Object.keys(data).length) return;
  const now = snapshot();
  const next: Partial<State> = {};
  let diary = state.diary;
  for (const [k, v] of Object.entries(data)) {
    if (now[k] !== lastSaved[k]) continue; // 여기서 고친 게 아직 저장 전
    if (k.startsWith('diary/')) {
      if (v === null) {
        diary = diary.filter((x) => diaryKey(x) !== k);
        delete lastSaved[k];
        continue;
      }
      const d = v as Diary;
      diary = [...diary.filter((x) => x.date !== d.date), d];
      lastSaved[k] = d;
    } else if ((LISTS as readonly string[]).includes(k) && Array.isArray(v)) {
      (next as Record<string, unknown>)[k] = v;
      lastSaved[k] = v;
    } else if (k === 'goals' || k === 'profile') {
      (next as Record<string, unknown>)[k] = v;
      lastSaved[k] = v;
    }
  }
  if (diary !== state.diary) next.diary = diary;
  if (!Object.keys(next).length) return;
  state = { ...state, ...next };
  subs.forEach((f) => f());
}

// 앱을 닫거나 다른 앱으로 갈 때 남은 것 바로 저장, 돌아오면 새 데이터 받기
if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushSave();
    else void refreshUserData();
  });
  window.addEventListener('focus', () => void refreshUserData());
  // 보고 있는 동안 30초마다 (Claude가 커넥터로 넣은 것을 받아요)
  setInterval(() => document.visibilityState === 'visible' && void refreshUserData(), 30_000);
}

/** 로그인한 계정의 데이터를 받아와요. 처음 쓰는 계정이면 빈 플래너로 시작해요 */
async function loadUserData() {
  if (loaded) return;
  set({ save: { mode: 'loading' } });
  const r = await fetch('/api/data', { cache: 'no-store' }).catch(() => null);
  const j = r ? await r.json().catch(() => ({})) : {};
  if (r?.status === 503) return set({ save: { mode: 'nodb' } });
  if (!r?.ok) return set({ save: { mode: 'error', error: `불러오지 못했어요 (${j.error ?? r?.status ?? '연결 없음'})` } });
  const data = (j.data ?? {}) as Record<string, unknown>;
  const arr = <T,>(k: string) => (Array.isArray(data[k]) ? (data[k] as T[]) : []);
  const diary = Object.entries(data)
    .filter(([k, v]) => k.startsWith('diary/') && v)
    .map(([, v]) => v as Diary);
  loaded = true;
  const goals = data.goals && typeof data.goals === 'object' && !Array.isArray(data.goals) ? (data.goals as Record<string, Goal[]>) : {};
  state = { ...state, events: arr('events'), plan: arr('plan'), actual: arr('actual'), records: arr('records'), dayplan: arr('dayplan'), todos: arr('todos'), actions: arr('actions'), ledger: arr('ledger'), ddays: arr('ddays'), study: arr('study'), recurring: arr('recurring'), goals, profile: (data.profile as Profile) ?? {}, diary, save: { mode: 'on' } };
  serverTs = Number(j.ts) || 0;
  lastSaved = snapshot();
  persistOn = true;
  subs.forEach((f) => f());
}

const sortBlocks = (b: Block[]) => [...b].sort((a, c) => a[0] - c[0]);
/** index가 -1이면 새로 추가 */
export function saveBlock(list: BlockList, index: number, b: Block) {
  const arr = [...state[list]];
  if (index < 0) arr.push(b);
  else arr[index] = b;
  set({ [list]: sortBlocks(arr) } as Partial<State>);
}
export function deleteBlock(list: BlockList, index: number) {
  set({ [list]: state[list].filter((_, i) => i !== index) } as Partial<State>);
}

/* ---------- 할일 · 오늘의 행동 (홈과 할일 페이지가 같이 써요) ---------- */
export function toggleTodo(id: string) {
  set({ todos: state.todos.map((t) => (t.id === id ? { ...t, done: !t.done, u: Date.now() } : t)) });
}
export function addTodo(t: Todo) {
  set({ todos: [{ ...t, u: Date.now() }, ...state.todos] });
}
export function toggleAction(id: string) {
  // 지금은 기준 시각(밤 9시)을 완료 시각으로 적어요. 연동 후에는 실제 시각
  set({ actions: state.actions.map((a) => (a.id === id ? { ...a, done: !a.done, at: a.done ? undefined : '21:00' } : a)) });
}
export function setActions(actions: Action[]) {
  set({ actions });
}

/* ---------- 가계부 (재무와 카테고리 상세가 같이 써요) ---------- */
export function addLedger(l: Omit<Ledger, 'id'>) {
  set({ ledger: [{ ...l, id: newId() }, ...state.ledger] });
}
export function deleteLedger(id: string) {
  set({ ledger: state.ledger.filter((l) => l.id !== id) });
}
/** 매달 나가는 금액(고정 지출) 넣기·고치기 */
export function saveRecurring(r: Recurring) {
  set({ recurring: state.recurring.some((x) => x.id === r.id) ? state.recurring.map((x) => (x.id === r.id ? r : x)) : [...state.recurring, r] });
}
export function deleteRecurring(id: string) {
  set({ recurring: state.recurring.filter((x) => x.id !== id) });
}

/* ---------- 일기 (일기 페이지와 홈의 이번 달 썸네일이 같이 써요) ---------- */
export function setDiary(diary: Diary[]) {
  set({ diary });
}

/* ---------- D-day · 꼭 할 일 · 공부 기록 ---------- */
export function addDday(d: Omit<DDay, 'id'>) {
  set({ ddays: [...state.ddays, { ...d, id: newId() }].sort((a, b) => a.date.localeCompare(b.date)) });
}
export function deleteDday(id: string) {
  set({ ddays: state.ddays.filter((d) => d.id !== id) });
}
/** year년 목표 i번째(0~9)를 바꿔요 */
export function setGoal(year: number, i: number, patch: Partial<Goal>) {
  const cur = state.goals[year] ?? [];
  const list = Array.from({ length: 10 }, (_, j) => cur[j] ?? { text: '', done: false });
  list[i] = { ...list[i], ...patch };
  set({ goals: { ...state.goals, [year]: list } });
}
export function setProfile(patch: Partial<Profile>) {
  set({ profile: { ...state.profile, ...patch } });
}
/** 공부 기록 넣기 (Claude가 대화로 넣어요) */
export function addStudy(log: Omit<StudyLog, 'id'>) {
  set({ study: [...state.study, { ...log, id: newId() }] });
}
export function deleteStudy(id: string) {
  set({ study: state.study.filter((s) => s.id !== id) });
}
