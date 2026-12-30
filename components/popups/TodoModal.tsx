'use client';

import { useEffect, useState } from 'react';
import type { Todo } from '@/lib/data';
import { koDay } from '@/lib/util';
import { Check, Plus } from '../Icons';
import Modal, { Field } from '../Modal';

export default function TodoModal({ todo, onClose, onToggle }: { todo: Todo | null; onClose: () => void; onToggle?: (id: string) => void }) {
  const [subs, setSubs] = useState(todo?.subtasks ?? []);
  const [add, setAdd] = useState('');
  useEffect(() => {
    setSubs(todo?.subtasks ?? []);
  }, [todo]);
  if (!todo) return null;
  const [y, m, d] = todo.date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return (
    <Modal
      open
      onClose={onClose}
      title={todo.title}
      head={
        <button
          onClick={() => onToggle?.(todo.id)}
          style={{ width: 24, height: 24, borderRadius: 12, border: todo.done ? 'none' : '1.5px solid #bbb', background: todo.done ? '#161616' : '#fff', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          aria-label="완료"
        >
          {todo.done && <Check size={14} />}
        </button>
      }
    >
      <div className="row" style={{ gap: 6 }}>
        <span className="chip" style={{ background: '#f1f1ef' }}>
          {todo.tag}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="날짜">
          <div className="input">
            {m}월 {d}일 ({koDay(dt)})
          </div>
        </Field>
        <Field label="시간">
          <div className="input">{todo.time ?? '시간 없음'}</div>
        </Field>
      </div>
      <Field label="하위 할일">
        <div className="col" style={{ gap: 6 }}>
          {subs.map((s, i) => (
            <button
              key={i}
              className="row"
              style={{ gap: 8, fontSize: 15, color: s.done ? '#9b9b9b' : undefined, textDecoration: s.done ? 'line-through' : undefined }}
              onClick={() => setSubs(subs.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
            >
              <span style={{ width: 18, height: 18, borderRadius: 9, border: s.done ? 'none' : '1.5px solid #c8c8c8', background: s.done ? '#9b9b9b' : '#fff', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {s.done && <Check size={11} />}
              </span>
              {s.title}
            </button>
          ))}
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              if (add.trim()) setSubs([...subs, { title: add.trim(), done: false }]);
              setAdd('');
            }}
          >
            <Plus size={16} />
            <input className="input" style={{ background: 'transparent', padding: '4px 0' }} placeholder="하위 할일 추가" value={add} onChange={(e) => setAdd(e.target.value)} />
          </form>
        </div>
      </Field>
      <Field label="메모">
        <textarea className="input" rows={2} placeholder="메모를 남겨요" />
      </Field>
      <div className="actions">
        <button className="btn danger" onClick={onClose}>
          삭제
        </button>
        <button className="btn" onClick={onClose}>
          일정으로 바꾸기
        </button>
        <button className="btn primary" onClick={onClose}>
          저장
        </button>
      </div>
    </Modal>
  );
}
