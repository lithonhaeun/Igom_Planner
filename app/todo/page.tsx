'use client';

import { useState } from 'react';
import { todoMeta } from '@/components/home/Panels';
import { CheckItem, SectionHead } from '@/components/Kit';
import PageHeader from '@/components/PageHeader';
import TodoModal from '@/components/popups/TodoModal';
import { TODAY, type Todo } from '@/lib/data';
import { addTodo, toggleTodo, useStore } from '@/lib/store';
import { addDays, koDay, ymd } from '@/lib/util';

// 오늘과 며칠 차이인지: 내일 · 모레 · 3일 뒤 · 17일 지남
const gap = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  const n = Math.round((new Date(y, m - 1, d).getTime() - new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()).getTime()) / 864e5);
  return n === 1 ? '내일' : n === 2 ? '모레' : n > 0 ? `${n}일 뒤` : `${-n}일 지남`;
};
const dayLabel = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${m}월 ${d}일 (${koDay(new Date(y, m - 1, d))})`;
};

/** 할일 (Figma "2027 느낌 시안"): 오늘 / 다가오는 할 일 / 마감 지남 */
export default function TodoPage() {
  const { todos } = useStore();
  const [tab, setTab] = useState('모두');
  // 분류 탭은 내 할일에 있는 분류로 만들어요 (일정에서 온 것은 빼고)
  const tags = [...new Set(todos.filter((t) => !t.isEvent).flatMap((t) => t.tag.split(',').map((x) => x.trim())).filter(Boolean))].slice(0, 6);
  const TABS = ['모두', '오늘', ...tags];
  const [picked, setPicked] = useState<Todo | null>(null);
  const [adding, setAdding] = useState('');
  const todayKey = ymd(TODAY);
  const weekEnd = ymd(addDays(TODAY, 6 - TODAY.getDay()));

  const shown = todos.filter((t) => (tab === '모두' ? true : tab === '오늘' ? t.date === todayKey : t.tag.includes(tab)));
  const today = shown.filter((t) => t.date === todayKey && !t.done);
  const done = shown.filter((t) => t.done);
  const upcoming = shown.filter((t) => t.date > todayKey && !t.done);
  const late = shown.filter((t) => t.date < todayKey && !t.done);
  const byDate = (list: Todo[]) => [...new Set(list.map((t) => t.date))].sort().map((date) => ({ date, items: list.filter((t) => t.date === date) }));

  const row = (t: Todo) => <CheckItem key={t.id} done={t.done} title={t.title} meta={todoMeta(t)} onToggle={() => toggleTodo(t.id)} onOpen={() => setPicked(t)} />;

  return (
    <>
      <PageHeader
        title="할일"
        sub={`${TODAY.getFullYear()}년 ${TODAY.getMonth() + 1}월`}
        extras={
          <div className="seg sm">
            {TABS.map((t) => (
              <button key={t} className={t === tab ? 'on' : ''} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
        }
        onToday={() => setTab('오늘')}
      />
      <div className="trio-wrap compact">
      <div className="cols trio">
        <section className="c" style={{ width: 520 }}>
          <form
            className="row"
            style={{ gap: 8, border: '1px solid var(--line)', borderRadius: 10, padding: '5px 5px 5px 12px', flex: 'none' }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!adding.trim()) return;
              addTodo({ id: 'n' + Date.now(), title: adding.trim(), date: todayKey, tag: tab === '모두' || tab === '오늘' ? '할 일' : tab });
              setAdding('');
            }}
          >
            <input className="ci-input" value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="할 일을 적어 보세요" />
            <button type="submit" aria-label="할 일 넣기" style={{ width: 26, height: 26, borderRadius: 13, background: 'var(--ink)', color: '#fff', fontSize: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              +
            </button>
          </form>
          <SectionHead title={`오늘 · ${dayLabel(todayKey)}`} meta={`${today.length}개 남음`} />
          <div className="col" style={{ marginTop: -8 }}>
            {today.length ? today.map(row) : <Empty text="오늘 할 일을 다 했어요!" />}
          </div>
          <SectionHead title="완료됨" meta={`${done.length}개`} />
          <div className="col" style={{ marginTop: -8 }}>
            {done.length ? done.map(row) : <Empty text="아직 끝낸 일이 없어요." />}
          </div>
        </section>

        <section className="c fill">
          <SectionHead title="다가오는 할 일" meta={upcoming.every((t) => t.date <= weekEnd) ? '이번 주' : '앞으로'} />
          {byDate(upcoming).map((g) => (
            <div key={g.date} className="col day-group">
              <span className="day-label">
                <b>{dayLabel(g.date)}</b>
                <span>{gap(g.date)}</span>
                <span className="grow" />
                <span>{g.items.length}개</span>
              </span>
              <div className="col">{g.items.map(row)}</div>
            </div>
          ))}
          {!upcoming.length && <Empty text="다가오는 할 일이 없어요." />}
          <div className="memo">할일은 Claude에게 말하면 넣어 줘요. "내일 3시에 과제 제출 넣어줘"처럼요.</div>
        </section>

        <section className="c" style={{ width: 520 }}>
          <SectionHead title="마감 지남" meta={`${late.length}개`} />
          {byDate(late).map((g) => (
            <div key={g.date} className="col day-group">
              <span className="day-label late">
                <b>{dayLabel(g.date)}</b>
                <span>{gap(g.date)}</span>
                <span className="grow" />
                <span>{g.items.length}개</span>
              </span>
              <div className="col">{g.items.map(row)}</div>
            </div>
          ))}
          {!late.length && <Empty text="밀린 일이 없어요." />}
        </section>
      </div>
      </div>
      <TodoModal todo={picked} onClose={() => setPicked(null)} onToggle={(id) => { toggleTodo(id); setPicked(null); }} />
    </>
  );
}

const Empty = ({ text }: { text: string }) => <span style={{ fontSize: 12, color: 'var(--gray)', padding: '6px 0' }}>{text}</span>;
