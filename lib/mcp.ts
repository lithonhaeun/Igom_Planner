// 이곰플래너 Claude 커넥터의 도구들
// Claude 앱에서 "오늘 알고리즘 2시간 반 했어"라고 하면 add_study가 불려서 그 사람 계정 데이터에 들어가요.
import { randomBytes } from 'node:crypto';
import { readKey, readPrefix, writeKey } from './db';
import { AREAS as AREA_COLORS, CAT_NAME, type CalEvent, type Cat, type DDay, type Diary, type Goal, type Ledger, type Status, type StudyLog, type Todo } from './data';

const STATUSES: Status[] = ['갓생!', '노력했다', '놀았다'];
const EXPENSE = ['식비', '매월 지출', '패션', '데이트', '교통비', '간식', '축의', '유흥', '생필품', 'ㄱㅇㄴ 지출', '저축'];
const INCOME = ['근로', '용돈', 'ㄱㅇㄴ 수입'];
const AREAS = Object.keys(AREA_COLORS); // 일기 "영역" 이름 그대로

const id = () => 'c' + randomBytes(5).toString('hex');
/** 한국 시간 기준 오늘 YYYY-MM-DD */
export function todayKST() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const dateArg = (v: unknown) => {
  if (v === undefined || v === null || v === '') return todayKST();
  if (typeof v !== 'string' || !DATE.test(v)) throw new Error('date는 YYYY-MM-DD 형식이어야 해요');
  return v;
};
const hm = (m: number) => (m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`);
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; title?: string };
  run: (email: string, a: Record<string, unknown>) => Promise<string>;
};
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: 'object', properties, required, additionalProperties: false });
const s = (description: string, extra: Record<string, unknown> = {}) => ({ type: 'string', description, ...extra });
const n = (description: string, extra: Record<string, unknown> = {}) => ({ type: 'number', description, ...extra });


/* 일정 도우미 */
const minOf = (v: unknown) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v));
  if (!m || +m[1] > 24 || +m[2] > 59) throw new Error('시간은 HH:MM 형식이어야 해요');
  return Math.min(+m[1] * 60 + +m[2], 1440);
};
const addDays = (d: string, k: number) => new Date(Date.parse(d + 'T00:00:00Z') + k * 864e5).toISOString().slice(0, 10);
const endDate = (e: CalEvent) => addDays(e.date, (e.span ?? 1) - 1);
const onDay = (e: CalEvent, d: string) => e.date <= d && endDate(e) >= d;
const byTime = (x: CalEvent, y: CalEvent) => (x.date + String(x.start ?? -1).padStart(4, '0')).localeCompare(y.date + String(y.start ?? -1).padStart(4, '0'));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const evLine = (e: CalEvent) =>
  `${e.date}${(e.span ?? 1) > 1 ? `~${endDate(e)}` : ''} ${e.start !== undefined ? `${clock(e.start)}-${clock(e.end ?? e.start + 60)}` : '하루 종일'} ${e.title} (${CAT_NAME[e.cat] ?? e.cat})`;

async function list<T>(email: string, key: string) {
  const v = await readKey<T[]>(email, key);
  return Array.isArray(v) ? v : [];
}

export const TOOLS: Tool[] = [
  /* ---------- 공부 시간 ---------- */
  {
    name: 'add_study',
    description: '공부한 시간을 이곰플래너 공부 기록에 넣어요. "2시간 반"은 150분처럼 분으로 바꿔서 넣어요. 날짜를 말하지 않으면 오늘(한국 시간)이에요.',
    inputSchema: obj({ minutes: n('공부한 시간(분)', { minimum: 1, maximum: 1440 }), subject: s('과목이나 공부한 것 (예: 알고리즘, 토익)'), date: s('YYYY-MM-DD, 생략하면 오늘'), note: s('짧은 메모') }, ['minutes']),
    run: async (email, a) => {
      const minutes = Math.round(Number(a.minutes));
      if (!(minutes > 0 && minutes <= 1440)) throw new Error('minutes는 1~1440 사이여야 해요');
      const date = dateArg(a.date);
      const all = await list<StudyLog>(email, 'study');
      const log: StudyLog = { id: id(), date, minutes, ...(a.subject ? { subject: String(a.subject).slice(0, 40) } : {}), ...(a.note ? { note: String(a.note).slice(0, 200) } : {}) };
      await writeKey(email, 'study', [...all, log]);
      const dayTotal = [...all, log].filter((x) => x.date === date).reduce((t, x) => t + x.minutes, 0);
      return `${date} ${log.subject ?? '공부'} ${hm(minutes)} 넣었어요. 그날 합계: ${hm(dayTotal)} (id: ${log.id})`;
    },
  },
  {
    name: 'list_study',
    description: '공부 기록을 기간으로 보여 줘요. 날짜별 합계와 기록 id도 같이 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ from: s('YYYY-MM-DD, 생략하면 이번 달 1일'), to: s('YYYY-MM-DD, 생략하면 오늘') }),
    run: async (email, a) => {
      const to = dateArg(a.to);
      const from = a.from ? dateArg(a.from) : to.slice(0, 8) + '01';
      const rows = (await list<StudyLog>(email, 'study')).filter((x) => x.date >= from && x.date <= to).sort((x, y) => x.date.localeCompare(y.date));
      if (!rows.length) return `${from} ~ ${to} 공부 기록이 없어요.`;
      const total = rows.reduce((t, x) => t + x.minutes, 0);
      return `${from} ~ ${to} 합계 ${hm(total)}\n` + rows.map((x) => `- ${x.date} ${x.subject ?? '공부'} ${hm(x.minutes)}${x.note ? ` (${x.note})` : ''} [id: ${x.id}]`).join('\n');
    },
  },
  {
    name: 'delete_study',
    description: '공부 기록 하나를 지워요. id는 list_study로 찾아요.',
    annotations: { destructiveHint: true },
    inputSchema: obj({ id: s('지울 기록 id') }, ['id']),
    run: async (email, a) => {
      const all = await list<StudyLog>(email, 'study');
      const hit = all.find((x) => x.id === a.id);
      if (!hit) throw new Error('그 id의 공부 기록이 없어요');
      await writeKey(email, 'study', all.filter((x) => x.id !== a.id));
      return `${hit.date} ${hit.subject ?? '공부'} ${hm(hit.minutes)} 기록을 지웠어요.`;
    },
  },

  /* ---------- 할일 ---------- */
  {
    name: 'add_todo',
    description: '할일을 넣어요. 날짜를 말하지 않으면 오늘이에요.',
    inputSchema: obj({ title: s('할일 내용'), date: s('YYYY-MM-DD, 생략하면 오늘'), time: s('HH:MM (24시간), 있으면'), tag: s('분류 (기본 "할 일", 예: 공부, 토익)') }, ['title']),
    run: async (email, a) => {
      const title = String(a.title ?? '').trim().slice(0, 120);
      if (!title) throw new Error('title이 비어 있어요');
      const time = a.time ? String(a.time) : undefined;
      if (time && !/^\d{1,2}:\d{2}$/.test(time)) throw new Error('time은 HH:MM 형식이어야 해요');
      const t: Todo = { id: id(), title, date: dateArg(a.date), ...(time ? { time } : {}), tag: a.tag ? String(a.tag).slice(0, 20) : '할 일', u: Date.now() };
      await writeKey(email, 'todos', [t, ...(await list<Todo>(email, 'todos'))]);
      return `${t.date}${time ? ' ' + time : ''} 할일 넣었어요: ${title} (id: ${t.id})`;
    },
  },
  {
    name: 'list_todos',
    description: '할일 목록을 보여 줘요. 날짜를 주면 그날 것만, 안 주면 오늘과 밀린 할일을 보여 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ date: s('YYYY-MM-DD'), include_done: { type: 'boolean', description: '끝낸 할일도 보여 줄지 (기본 false)' } }),
    run: async (email, a) => {
      const all = (await list<Todo>(email, 'todos')).filter((t) => !t.isEvent);
      const today = todayKST();
      const rows = all
        .filter((t) => (a.date ? t.date === a.date : t.date <= today))
        .filter((t) => a.include_done || !t.done)
        .sort((x, y) => (x.date + (x.time ?? '99')).localeCompare(y.date + (y.time ?? '99')));
      if (!rows.length) return a.date ? `${a.date} 할일이 없어요.` : '남은 할일이 없어요.';
      return rows.map((t) => `- [${t.done ? 'x' : ' '}] ${t.date}${t.time ? ' ' + t.time : ''} ${t.title} (${t.tag}) [id: ${t.id}]`).join('\n');
    },
  },
  {
    name: 'complete_todo',
    description: '할일을 끝냄(또는 다시 안 끝냄)으로 바꿔요. id는 list_todos로 찾아요.',
    inputSchema: obj({ id: s('할일 id'), done: { type: 'boolean', description: '끝냈으면 true (기본), 되돌리려면 false' } }, ['id']),
    run: async (email, a) => {
      const all = await list<Todo>(email, 'todos');
      const hit = all.find((t) => t.id === a.id);
      if (!hit) throw new Error('그 id의 할일이 없어요');
      const done = a.done !== false;
      await writeKey(email, 'todos', all.map((t) => (t.id === a.id ? { ...t, done, u: Date.now() } : t)));
      return `${done ? '끝냄' : '안 끝냄'}으로 바꿨어요: ${hit.title}`;
    },
  },

  /* ---------- 가계부 ---------- */
  {
    name: 'add_ledger',
    description: `가계부에 지출이나 수입을 넣어요. amount는 양수로 주고 type으로 지출/수입을 정해요. 지출 분류: ${EXPENSE.join(', ')} / 수입 분류: ${INCOME.join(', ')}. 맞는 분류가 없으면 가장 가까운 걸 골라요.`,
    inputSchema: obj(
      {
        name: s('내역 (예: 점심 김치찌개)'),
        amount: n('금액(원), 양수', { minimum: 1 }),
        type: s('expense(지출) 또는 income(수입)', { enum: ['expense', 'income'] }),
        category: s('분류', { enum: [...EXPENSE, ...INCOME] }),
        date: s('YYYY-MM-DD, 생략하면 오늘'),
      },
      ['name', 'amount', 'type', 'category'],
    ),
    run: async (email, a) => {
      const amount = Math.round(Number(a.amount));
      if (!(amount > 0)) throw new Error('amount는 양수여야 해요');
      const l: Ledger = { id: id(), date: dateArg(a.date), name: String(a.name).slice(0, 60), cat: String(a.category), amount: a.type === 'income' ? amount : -amount };
      await writeKey(email, 'ledger', [l, ...(await list<Ledger>(email, 'ledger'))]);
      return `가계부에 넣었어요: ${l.date} ${l.cat} ${l.name} ${a.type === 'income' ? '+' : '-'}${won(amount)} (id: ${l.id})`;
    },
  },
  {
    name: 'list_ledger',
    description: '가계부 내역과 합계를 달별로 보여 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ month: s('YYYY-MM, 생략하면 이번 달') }),
    run: async (email, a) => {
      const month = a.month ? String(a.month) : todayKST().slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(month)) throw new Error('month는 YYYY-MM 형식이어야 해요');
      const all = await list<Ledger>(email, 'ledger');
      const rows = all.filter((l) => l.date.startsWith(month)).sort((x, y) => x.date.localeCompare(y.date));
      if (!rows.length) return `${month} 가계부 내역이 없어요.`;
      const out = rows.filter((l) => l.amount < 0).reduce((t, l) => t - l.amount, 0);
      const inc = rows.filter((l) => l.amount > 0).reduce((t, l) => t + l.amount, 0);
      return `${month} 지출 ${won(out)} / 수입 ${won(inc)}\n` + rows.map((l) => `- ${l.date} ${l.cat} ${l.name} ${l.amount > 0 ? '+' : ''}${won(l.amount)} [id: ${l.id}]`).join('\n');
    },
  },

  /* ---------- 일기 ---------- */
  {
    name: 'write_diary',
    description: `일기를 쓰거나 고쳐요(하루에 하나). 이미 있으면 준 항목만 바꾸고, 본문(body)은 사진을 지우지 않고 글만 바꿔요. 상태: ${STATUSES.join(', ')}. 영역: ${AREAS.join(', ')}. ` +
      `scores는 "시간의 방향" 점수예요: 그날 일기에 근거가 있는 영역만 1~7점(4가 보통)으로 매기고, 근거 없는 영역은 넣지 마요. 점수를 매기면 score_reasons에 "영역 점수: 이유" 한 줄씩 적어요. 몸무게·칼로리·먹은 양으로 점수를 매기지 마요.`,
    inputSchema: obj(
      {
        date: s('YYYY-MM-DD, 생략하면 오늘'),
        title: s('제목'),
        status: s('하루 상태', { enum: STATUSES }),
        body: s('본문'),
        weather: s('날씨'),
        thanks: s('감사한 일'),
        areas: { type: 'array', items: { type: 'string', enum: AREAS }, description: '오늘 시간을 쓴 삶의 영역' },
        scores: { type: 'object', description: '영역 → 1~7점 (근거 있는 영역만)', properties: Object.fromEntries(AREAS.map((x) => [x, { type: 'number', minimum: 1, maximum: 7 }])), additionalProperties: false },
        score_reasons: s('점수 이유, 한 줄에 한 영역 (예: "신체 건강 4: 산책은 했지만 잠이 부족했다")'),
      },
      [],
    ),
    run: async (email, a) => {
      const date = dateArg(a.date);
      const key = `diary/${date}`;
      const old = (await readKey<Diary>(email, key)) ?? undefined;
      if (!old && !a.title) throw new Error('새 일기에는 title이 필요해요');
      if (a.status && !STATUSES.includes(a.status as Status)) throw new Error('status가 올바르지 않아요');
      const d: Diary = { ...(old ?? { date, status: '노력했다', title: '' }), date };
      if (a.title) d.title = String(a.title).slice(0, 80);
      if (a.status) d.status = a.status as Status;
      if (a.weather) d.weather = String(a.weather).slice(0, 20);
      if (a.thanks) d.thanks = String(a.thanks).slice(0, 200);
      if (Array.isArray(a.areas)) d.areas = a.areas.filter((x) => AREAS.includes(String(x))).map(String);
      if (a.scores && typeof a.scores === 'object') {
        const sc: Record<string, number> = { ...(old?.scores ?? {}) };
        for (const [k, v] of Object.entries(a.scores as Record<string, unknown>)) {
          const n = Math.round(Number(v));
          if (AREAS.includes(k) && n >= 1 && n <= 7) sc[k] = n;
        }
        d.scores = sc;
      }
      if (typeof a.score_reasons === 'string') d.why = a.score_reasons.slice(0, 1500);
      if (typeof a.body === 'string') {
        const photos = (old?.blocks ?? []).filter((b) => b.kind === 'photo');
        d.body = a.body;
        // 사진은 두고, 글은 맨 위 한 칸으로 바꿔요
        d.blocks = [{ id: id(), kind: 'text', text: a.body }, ...photos.flatMap((p) => [p, { id: id(), kind: 'text' as const, text: '' }])];
      }
      await writeKey(email, key, d);
      return `${date} 일기를 ${old ? '고쳤어요' : '썼어요'}: ${d.title}`;
    },
  },
  {
    name: 'get_diary',
    description: '그 날 일기를 보여 줘요(사진은 빼고 글만). 날짜를 안 주면 최근 일기 목록을 보여 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ date: s('YYYY-MM-DD') }),
    run: async (email, a) => {
      if (a.date) {
        const d = await readKey<Diary>(email, `diary/${dateArg(a.date)}`);
        if (!d) return `${a.date} 일기가 없어요.`;
        const text = d.blocks?.length ? d.blocks.flatMap((b) => (b.kind === 'text' && b.text.trim() ? [b.text.trim()] : [])).join('\n\n') : d.body ?? '';
        const photos = d.blocks?.filter((b) => b.kind === 'photo').length ?? 0;
        const sc = Object.entries(d.scores ?? {}).map(([k, v]) => `${k} ${v}/7`).join(', ');
        return [`${d.date} [${d.status}] ${d.title}`, d.weather && `날씨: ${d.weather}`, d.areas?.length && `영역: ${d.areas.join(', ')}`, sc && `시간의 방향 점수: ${sc}`, d.why && `점수 이유:\n${d.why}`, d.thanks && `감사한 일: ${d.thanks}`, photos ? `사진 ${photos}장` : undefined, '', text].filter((x): x is string => typeof x === 'string').join('\n');
      }
      const rows = (await readPrefix<Diary>(email, 'diary/')).filter((r) => r.value).slice(-14);
      if (!rows.length) return '아직 일기가 없어요.';
      return rows.map((r) => `- ${r.value.date} [${r.value.status}] ${r.value.title}`).join('\n');
    },
  },

  /* ---------- D-day ---------- */
  {
    name: 'add_dday',
    description: '기다리는 날(D-day)을 넣어요.',
    inputSchema: obj({ name: s('이름 (예: 개강)'), date: s('YYYY-MM-DD') }, ['name', 'date']),
    run: async (email, a) => {
      const d: DDay = { id: id(), name: String(a.name).slice(0, 30), date: dateArg(a.date) };
      const all = [...(await list<DDay>(email, 'ddays')), d].sort((x, y) => x.date.localeCompare(y.date));
      await writeKey(email, 'ddays', all);
      return `D-day 넣었어요: ${d.name} (${d.date})`;
    },
  },

  /* ---------- 일정 ---------- */
  {
    name: 'add_event',
    description: `캘린더에 일정을 넣어요. 시간이 있으면 start/end(HH:MM), 하루 종일이면 생략해요. 여러 날이면 days. 분류(cat): ${Object.entries(CAT_NAME).map(([k, v]) => `${k}=${v}`).join(', ')} (모르면 E).`,
    inputSchema: obj(
      {
        title: s('일정 이름'),
        date: s('YYYY-MM-DD, 생략하면 오늘'),
        start: s('시작 HH:MM (24시간), 하루 종일이면 생략'),
        end: s('끝 HH:MM, 생략하면 시작 1시간 뒤'),
        days: n('며칠짜리인지 (하루 종일 일정, 기본 1)', { minimum: 1, maximum: 60 }),
        cat: s('분류', { enum: Object.keys(CAT_NAME) }),
      },
      ['title'],
    ),
    run: async (email, a) => {
      const title = String(a.title ?? '').trim().slice(0, 80);
      if (!title) throw new Error('title이 비어 있어요');
      const cat = (Object.keys(CAT_NAME).includes(String(a.cat)) ? a.cat : 'E') as Cat;
      const date = dateArg(a.date);
      const start = a.start ? minOf(a.start) : undefined;
      let e: CalEvent;
      if (start === undefined) {
        const span = Math.max(1, Math.min(60, Math.round(Number(a.days) || 1)));
        e = { id: id(), date, title, cat, allDay: true, ...(span > 1 ? { span } : {}) };
      } else {
        const end = a.end ? minOf(a.end) : Math.min(start + 60, 1440);
        if (end <= start) throw new Error('end는 start보다 늦어야 해요');
        e = { id: id(), date, start, end, title, cat };
      }
      await writeKey(email, 'events', [...(await list<CalEvent>(email, 'events')), e]);
      return `일정 넣었어요: ${evLine(e)}`;
    },
  },
  {
    name: 'list_events',
    description: '기간 안의 일정을 보여 줘요. 일정 id도 같이 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ from: s('YYYY-MM-DD, 생략하면 오늘'), to: s('YYYY-MM-DD, 생략하면 from부터 7일') }),
    run: async (email, a) => {
      const from = dateArg(a.from);
      const to = a.to ? dateArg(a.to) : addDays(from, 6);
      const rows = (await list<CalEvent>(email, 'events')).filter((e) => e.date <= to && endDate(e) >= from).sort(byTime);
      if (!rows.length) return `${from} ~ ${to} 일정이 없어요.`;
      return rows.map((e) => `- ${evLine(e)} [id: ${e.id}]`).join('\n');
    },
  },
  {
    name: 'update_event',
    description: '일정을 고쳐요. 준 항목만 바꿔요. id는 list_events로 찾아요. 하루 종일로 바꾸려면 all_day=true.',
    inputSchema: obj(
      { id: s('일정 id'), title: s('새 이름'), date: s('YYYY-MM-DD'), start: s('HH:MM'), end: s('HH:MM'), all_day: { type: 'boolean', description: '하루 종일로 바꾸기' }, cat: s('분류', { enum: Object.keys(CAT_NAME) }) },
      ['id'],
    ),
    run: async (email, a) => {
      const all = await list<CalEvent>(email, 'events');
      const old = all.find((e) => e.id === a.id);
      if (!old) throw new Error('그 id의 일정이 없어요');
      const e: CalEvent = { ...old };
      if (a.title) e.title = String(a.title).slice(0, 80);
      if (a.date) e.date = dateArg(a.date);
      if (a.cat && Object.keys(CAT_NAME).includes(String(a.cat))) e.cat = a.cat as Cat;
      if (a.all_day) {
        delete e.start;
        delete e.end;
        e.allDay = true;
      } else if (a.start || a.end) {
        e.start = a.start ? minOf(a.start) : e.start ?? 540;
        e.end = a.end ? minOf(a.end) : Math.min((e.start ?? 540) + 60, 1440);
        if (e.end <= e.start) throw new Error('end는 start보다 늦어야 해요');
        delete e.allDay;
        delete e.span;
      }
      await writeKey(email, 'events', all.map((x) => (x.id === e.id ? e : x)));
      return `일정 고쳤어요: ${evLine(e)}`;
    },
  },
  {
    name: 'delete_event',
    description: '일정 하나를 지워요. id는 list_events로 찾아요.',
    annotations: { destructiveHint: true },
    inputSchema: obj({ id: s('일정 id') }, ['id']),
    run: async (email, a) => {
      const all = await list<CalEvent>(email, 'events');
      const hit = all.find((e) => e.id === a.id);
      if (!hit) throw new Error('그 id의 일정이 없어요');
      await writeKey(email, 'events', all.filter((e) => e.id !== a.id));
      return `일정을 지웠어요: ${evLine(hit)}`;
    },
  },

  /* ---------- 지우기 ---------- */
  {
    name: 'delete_todo',
    description: '할일 하나를 지워요. id는 list_todos로 찾아요.',
    annotations: { destructiveHint: true },
    inputSchema: obj({ id: s('할일 id') }, ['id']),
    run: async (email, a) => {
      const all = await list<Todo>(email, 'todos');
      const hit = all.find((t) => t.id === a.id);
      if (!hit) throw new Error('그 id의 할일이 없어요');
      await writeKey(email, 'todos', all.filter((t) => t.id !== a.id));
      return `할일을 지웠어요: ${hit.title}`;
    },
  },
  {
    name: 'delete_ledger',
    description: '가계부 내역 하나를 지워요. id는 list_ledger로 찾아요.',
    annotations: { destructiveHint: true },
    inputSchema: obj({ id: s('내역 id') }, ['id']),
    run: async (email, a) => {
      const all = await list<Ledger>(email, 'ledger');
      const hit = all.find((l) => l.id === a.id);
      if (!hit) throw new Error('그 id의 내역이 없어요');
      await writeKey(email, 'ledger', all.filter((l) => l.id !== a.id));
      return `가계부에서 지웠어요: ${hit.date} ${hit.name} ${won(Math.abs(hit.amount))}`;
    },
  },
  {
    name: 'delete_diary',
    description: '그 날 일기를 지워요. 되돌릴 수 없어요.',
    annotations: { destructiveHint: true },
    inputSchema: obj({ date: s('YYYY-MM-DD') }, ['date']),
    run: async (email, a) => {
      const key = `diary/${dateArg(a.date)}`;
      const d = await readKey<Diary>(email, key);
      if (!d) throw new Error('그 날 일기가 없어요');
      await writeKey(email, key, null);
      return `${d.date} 일기를 지웠어요: ${d.title}`;
    },
  },
  {
    name: 'list_ddays',
    description: 'D-day 목록을 보여 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({}),
    run: async (email) => {
      const all = await list<DDay>(email, 'ddays');
      if (!all.length) return 'D-day가 없어요.';
      const today = todayKST();
      return all.map((d) => `- ${d.name} ${d.date} (D${d.date >= today ? '-' : '+'}${Math.abs(Math.round((Date.parse(d.date) - Date.parse(today)) / 864e5))}) [id: ${d.id}]`).join('\n');
    },
  },
  {
    name: 'delete_dday',
    description: 'D-day 하나를 지워요. id는 list_ddays로 찾아요.',
    annotations: { destructiveHint: true },
    inputSchema: obj({ id: s('D-day id') }, ['id']),
    run: async (email, a) => {
      const all = await list<DDay>(email, 'ddays');
      const hit = all.find((d) => d.id === a.id);
      if (!hit) throw new Error('그 id의 D-day가 없어요');
      await writeKey(email, 'ddays', all.filter((d) => d.id !== a.id));
      return `D-day를 지웠어요: ${hit.name}`;
    },
  },

  /* ---------- 올해 목표 ---------- */
  {
    name: 'list_goals',
    description: '그 해 목표 10칸을 보여 줘요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ year: n('연도, 생략하면 올해') }),
    run: async (email, a) => {
      const year = Math.round(Number(a.year) || Number(todayKST().slice(0, 4)));
      const goals = ((await readKey<Record<string, Goal[]>>(email, 'goals')) ?? {})[year] ?? [];
      const rows = goals.map((g, i) => (g?.text ? `${i + 1}. [${g.done ? 'x' : ' '}] ${g.text}` : '')).filter(Boolean);
      return rows.length ? `${year} 목표\n${rows.join('\n')}` : `${year} 목표가 아직 없어요.`;
    },
  },
  {
    name: 'set_goal',
    description: '그 해 목표 칸(1~10)을 쓰거나, 이뤘음으로 바꿔요. text를 빈 글자로 주면 그 칸을 비워요.',
    inputSchema: obj({ year: n('연도, 생략하면 올해'), slot: n('칸 번호 1~10', { minimum: 1, maximum: 10 }), text: s('목표'), done: { type: 'boolean', description: '이뤘으면 true' } }, ['slot']),
    run: async (email, a) => {
      const year = Math.round(Number(a.year) || Number(todayKST().slice(0, 4)));
      const slot = Math.round(Number(a.slot));
      if (!(slot >= 1 && slot <= 10)) throw new Error('slot은 1~10이에요');
      const all = (await readKey<Record<string, Goal[]>>(email, 'goals')) ?? {};
      const cur = Array.from({ length: 10 }, (_, j) => all[year]?.[j] ?? { text: '', done: false });
      const g = { ...cur[slot - 1] };
      if (typeof a.text === 'string') g.text = a.text.slice(0, 60);
      if (typeof a.done === 'boolean') g.done = a.done;
      cur[slot - 1] = g;
      await writeKey(email, 'goals', { ...all, [year]: cur });
      return `${year} 목표 ${slot}번: ${g.text || '(비움)'}${g.done ? ' ✓' : ''}`;
    },
  },

  /* ---------- 한눈에 ---------- */
  {
    name: 'get_overview',
    description: '그 날의 할일, 공부 시간, 지출, 일기 여부, 다가오는 D-day를 한 번에 보여 줘요. 하루 정리나 회고를 도울 때 먼저 불러요.',
    annotations: { readOnlyHint: true },
    inputSchema: obj({ date: s('YYYY-MM-DD, 생략하면 오늘') }),
    run: async (email, a) => {
      const date = dateArg(a.date);
      const [todos, study, ledger, ddays, diary, events] = await Promise.all([
        list<Todo>(email, 'todos'),
        list<StudyLog>(email, 'study'),
        list<Ledger>(email, 'ledger'),
        list<DDay>(email, 'ddays'),
        readKey<Diary>(email, `diary/${date}`),
        list<CalEvent>(email, 'events'),
      ]);
      const ev = events.filter((e) => onDay(e, date)).sort(byTime);
      const td = todos.filter((t) => t.date === date && !t.isEvent);
      const st = study.filter((x) => x.date === date);
      const lg = ledger.filter((l) => l.date === date);
      const soon = ddays.filter((d) => d.date >= date).slice(0, 3);
      const days = (k: string) => Math.round((Date.parse(k) - Date.parse(date)) / 86400000);
      return [
        `${date} 한눈에`,
        `일정 ${ev.length}개` + (ev.length ? '\n' + ev.map((e) => `  - ${evLine(e)}`).join('\n') : ''),
        `할일 ${td.filter((t) => t.done).length}/${td.length} 끝냄` + (td.length ? '\n' + td.map((t) => `  - [${t.done ? 'x' : ' '}] ${t.title} [id: ${t.id}]`).join('\n') : ''),
        `공부 ${hm(st.reduce((t, x) => t + x.minutes, 0))}` + (st.length ? ` (${st.map((x) => `${x.subject ?? '공부'} ${hm(x.minutes)}`).join(', ')})` : ''),
        `지출 ${won(lg.filter((l) => l.amount < 0).reduce((t, l) => t - l.amount, 0))}` + (lg.length ? ` (${lg.map((l) => `${l.name} ${won(Math.abs(l.amount))}`).join(', ')})` : ''),
        `일기 ${diary ? `있음: [${diary.status}] ${diary.title}` : '아직 없음'}`,
        soon.length ? `다가오는 D-day: ${soon.map((d) => `${d.name} D-${days(d.date)}`).join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    },
  },
];

export const INSTRUCTIONS =
  '이곰플래너는 개인 플래너예요. 사용자가 일정, 할일, 공부한 시간, 지출·수입, 일기, D-day, 올해 목표를 말하면 이 도구들로 플래너에 넣고, 고치고, 지워요. ' +
  '플래너 사이트는 보기 위한 곳이고, 넣고 고치는 일은 Claude가 이 도구로 해요. 지우기 전에는 무엇을 지울지 사용자에게 한 번 확인해요. ' +
  '날짜는 한국 시간(Asia/Seoul) 기준이고, 날짜를 말하지 않으면 오늘이에요. "어제" 같은 말은 YYYY-MM-DD로 바꿔서 넣어요. ' +
  '공부 시간은 분으로 바꿔서 add_study에 넣어요. 무언가를 넣거나 고친 뒤에는 무엇을 넣었는지 짧게 알려 줘요.';
