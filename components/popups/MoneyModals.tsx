'use client';

import { useEffect, useState } from 'react';
import { EXPENSE_CATS, INCOME_CATS, type Ledger, type Recurring } from '@/lib/data';
import { koDay, won } from '@/lib/util';
import Modal, { Field, Seg, Toggle } from '../Modal';

/** 오늘 날짜 (한국 시간, YYYY-MM-DD) */
const todayKST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

const catColor = (name: string) => [...EXPENSE_CATS, ...INCOME_CATS].find((c) => c.name === name);

/* ---------- 가계부 내역 ---------- */
export function LedgerModal({ item, onClose, onDelete }: { item: Ledger | null; onClose: () => void; onDelete?: (id: string) => void }) {
  if (!item) return null;
  const [y, m, d] = item.date.split('-').map(Number);
  const c = catColor(item.cat);
  return (
    <Modal open onClose={onClose} title="가계부 내역">
      <div className="col" style={{ alignItems: 'center', gap: 4, padding: '8px 0' }}>
        <span className="sub" style={{ fontSize: 14 }}>{item.name}</span>
        <span style={{ fontSize: 36, fontFamily: 'var(--font-title)', color: item.amount > 0 ? 'var(--blue)' : 'var(--red)' }}>{won(item.amount, true)}</span>
      </div>
      <div className="col" style={{ gap: 0, border: '1px solid var(--line)', borderRadius: 10 }}>
        {[
          ['날짜', `${m}월 ${d}일 (${koDay(new Date(y, m - 1, d))})`],
          ['구분', item.amount > 0 ? '수입' : '지출'],
          ['카테고리', <span key="c" className="chip" style={{ background: c?.soft ?? '#eee' }}>{item.cat}</span>],
        ].map(([k, v], i) => (
          <div key={i} className="row" style={{ padding: '11px 14px', borderTop: i ? '1px solid var(--line)' : 'none' }}>
            <span className="sub" style={{ width: 80, fontSize: 13 }}>{k}</span>
            <span>{v}</span>
          </div>
        ))}
      </div>
      <div className="actions">
        <button className="btn danger" onClick={() => { onDelete?.(item.id); onClose(); }}>삭제</button>
        <button className="btn primary" onClick={onClose}>수정</button>
      </div>
    </Modal>
  );
}

/* ---------- 지출 추가 / 수입 추가 ---------- */
export function AddMoneyModal({
  kind,
  onClose,
  onAdd,
  defaultCat,
}: {
  kind: '지출' | '수입' | null;
  onClose: () => void;
  onAdd: (l: Omit<Ledger, 'id'>) => void;
  /** 카테고리 상세에서 열면 그 카테고리를 먼저 골라 둬요 */
  defaultCat?: string;
}) {
  const cats = kind === '수입' ? INCOME_CATS : EXPENSE_CATS;
  const [cat, setCat] = useState(defaultCat ?? cats[0].name);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayKST);
  useEffect(() => {
    setDate(todayKST());
    setCat(defaultCat ?? (kind === '수입' ? INCOME_CATS : EXPENSE_CATS)[0].name);
    setName('');
    setAmount('');
  }, [kind, defaultCat]);
  if (!kind) return null;
  const n = Number(amount.replace(/[^0-9]/g, '')) || 0;
  return (
    <Modal open onClose={onClose} title={`${kind} 추가`}>
      <div className="col" style={{ alignItems: 'center', padding: '6px 0' }}>
        <div className="row" style={{ fontSize: 34, fontFamily: 'var(--font-title)', color: kind === '수입' ? 'var(--blue)' : 'var(--red)' }}>
          {kind === '수입' ? '+' : '-'}
          <input
            inputMode="numeric"
            value={n ? n.toLocaleString('ko-KR') : ''}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            style={{ border: 'none', outline: 'none', fontSize: 34, width: `${Math.max(2, (n ? n.toLocaleString('ko-KR') : '0').length + 1)}ch`, textAlign: 'right', color: 'inherit', fontFamily: 'inherit', padding: 0 }}
            autoFocus
          />
          원
        </div>
      </div>
      <Field label="내용">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === '수입' ? '예: 12월 근로 급여' : '예: 점심 김치찌개'} />
      </Field>
      <Field label="날짜">
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="카테고리">
        <div className="chips">
          {cats.map((c) => (
            <button key={c.name} className={`chip-btn ${cat === c.name ? 'on' : ''}`} style={cat === c.name ? { background: c.soft, borderColor: c.color } : undefined} onClick={() => setCat(c.name)}>
              {c.name}
            </button>
          ))}
        </div>
      </Field>
      <span className="sub">저장하면 가계부에 바로 들어가요</span>
      <div className="actions">
        <button className="btn" onClick={onClose}>취소</button>
        <button
          className="btn primary"
          disabled={!n}
          style={{ opacity: n ? 1 : 0.4 }}
          onClick={() => {
            onAdd({ date, name: name || cat, cat, amount: kind === '수입' ? n : -n });
            onClose();
          }}
        >
          저장
        </button>
      </div>
    </Modal>
  );
}

/* ---------- 고정 지출 추가 / 설정 ---------- */
const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

export function RecurringModal({
  item,
  isNew,
  onClose,
  onSave,
  onDelete,
}: {
  item: Recurring | null;
  isNew?: boolean;
  onClose: () => void;
  onSave: (r: Recurring) => void;
  onDelete?: (id: string) => void;
}) {
  const [r, setR] = useState<Recurring | null>(item);
  useEffect(() => {
    setR(item);
  }, [item]);
  if (!item || !r) return null;
  const set = (p: Partial<Recurring>) => setR({ ...r, ...p });
  return (
    <Modal open onClose={onClose} title={isNew ? '고정 지출 추가' : '고정 지출 설정'}>
      <Field label="이름">
        <input className="input" value={r.name} onChange={(e) => set({ name: e.target.value })} placeholder="예: 통신비" />
      </Field>
      <Field label="금액">
        <input
          className="input"
          inputMode="numeric"
          value={r.amount ? r.amount.toLocaleString('ko-KR') : ''}
          onChange={(e) => set({ amount: Number(e.target.value.replace(/[^0-9]/g, '')) || 0 })}
          placeholder="0원"
        />
      </Field>
      <Field label="반복">
        <Seg
          items={['매주', '매달', '매년'] as const}
          value={r.repeat}
          onChange={(v) => set({ repeat: v, day: v === '매주' ? 0 : v === '매달' ? 1 : 101 })}
        />
      </Field>
      {r.repeat === '매주' && (
        <Field label="요일">
          <div className="row" style={{ gap: 6 }}>
            {WEEKDAYS.map((w, i) => (
              <button
                key={w}
                onClick={() => set({ day: i })}
                style={{ width: 40, height: 40, borderRadius: 20, background: r.day === i ? '#161616' : '#f3f3f3', color: r.day === i ? '#fff' : '#555' }}
              >
                {w}
              </button>
            ))}
          </div>
        </Field>
      )}
      {r.repeat === '매달' && (
        <Field label="날짜">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {[...Array.from({ length: 31 }, (_, i) => i + 1), 32].map((n) => (
              <button
                key={n}
                onClick={() => set({ day: n })}
                style={{
                  height: 34,
                  borderRadius: 8,
                  background: r.day === n ? '#161616' : '#f6f6f6',
                  color: r.day === n ? '#fff' : '#444',
                  fontSize: 13,
                  gridColumn: n === 32 ? 'span 4' : undefined,
                }}
              >
                {n === 32 ? '말일' : n}
              </button>
            ))}
          </div>
        </Field>
      )}
      {r.repeat === '매년' && (
        <Field label="날짜">
          <div className="row">
            <select className="input" value={Math.floor(r.day / 100)} onChange={(e) => set({ day: Number(e.target.value) * 100 + (r.day % 100) })}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>{i + 1}월</option>
              ))}
            </select>
            <select className="input" value={r.day % 100} onChange={(e) => set({ day: Math.floor(r.day / 100) * 100 + Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={i + 1}>{i + 1}일</option>
              ))}
            </select>
          </div>
        </Field>
      )}
      <Field label="카테고리">
        <div className="chips">
          {['매월 지출', '저축', ...EXPENSE_CATS.filter((c) => c.name !== '매월 지출').map((c) => c.name)].map((c) => (
            <button key={c} className={`chip-btn ${r.cat === c ? 'on' : ''}`} style={r.cat === c ? { background: catColor(c)?.soft ?? '#DDEDE0' } : undefined} onClick={() => set({ cat: c })}>
              {c}
            </button>
          ))}
        </div>
      </Field>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span style={{ fontSize: 14 }}>날짜가 되면 가계부에 자동으로 기록</span>
        <Toggle on={r.on} onChange={(v) => set({ on: v })} />
      </div>
      <div className="actions">
        {!isNew && (
          <button className="btn danger" onClick={() => { onDelete?.(r.id); onClose(); }}>삭제</button>
        )}
        <button className="btn" onClick={onClose}>취소</button>
        <button className="btn primary" onClick={() => { if (r.name && r.amount) { onSave(r); onClose(); } }}>
          저장
        </button>
      </div>
    </Modal>
  );
}

export const recurringLabel = (r: Recurring) =>
  r.repeat === '매주' ? `매주 ${WEEKDAYS[r.day]}요일` : r.repeat === '매달' ? `매달 ${r.day === 32 ? '말일' : r.day + '일'}` : `매년 ${Math.floor(r.day / 100)}월 ${r.day % 100}일`;
