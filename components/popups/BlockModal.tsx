'use client';

import { useEffect, useState } from 'react';
import { ACC, CAT_NAME, FILL, type Block, type Cat } from '@/lib/data';
import { deleteBlock, saveBlock, type BlockList } from '@/lib/store';
import { dur } from '@/lib/util';
import Modal, { Field } from '../Modal';

const CATS = Object.keys(CAT_NAME) as Cat[];
const toHM = (m: number) => (m >= 1440 ? '24:00' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
const fromHM = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const TITLE: Record<BlockList, string> = { records: '시간 기록', actual: '실제 기록', plan: '타임박스 예상', dayplan: '예상 일정' };

export type BlockTarget = { list: BlockList; index: number; block: Block };

/** 타임라인 기록 · 타임박스 칸 · Day 예상 일정을 고치거나 추가해요 */
export default function BlockModal({ target, onClose }: { target: BlockTarget | null; onClose: () => void }) {
  const [b, setB] = useState<Block | null>(target?.block ?? null);
  useEffect(() => {
    setB(target?.block ?? null);
  }, [target]);
  if (!target || !b) return null;
  const [s, e, label, c] = b;
  const isNew = target.index < 0;
  const save = () => {
    saveBlock(target.list, target.index, [s, Math.max(s + 5, e), label.trim() || CAT_NAME[c], c]);
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={isNew ? `${TITLE[target.list]} 추가` : TITLE[target.list]} head={<span style={{ width: 6, height: 28, borderRadius: 3, background: ACC[c] }} />}>
      <Field label="한 일">
        <input className="input" value={label} onChange={(x) => setB([s, e, x.target.value, c])} placeholder="예: 바이브 코딩" autoFocus={isNew} onKeyDown={(x) => x.key === 'Enter' && save()} />
      </Field>
      <Field label="시간">
        <div className="row" style={{ gap: 6 }}>
          <input className="input grow" type="time" step={300} value={toHM(s)} onChange={(x) => setB([fromHM(x.target.value), Math.max(e, fromHM(x.target.value) + 5), label, c])} />
          <span className="g">–</span>
          <input className="input grow" type="time" step={300} value={toHM(e)} onChange={(x) => setB([s, fromHM(x.target.value) || 1440, label, c])} />
          <span className="g nowrap" style={{ fontSize: 13, minWidth: 60, textAlign: 'right' }}>
            {e > s ? dur(e - s) : ''}
          </span>
        </div>
      </Field>
      <Field label="카테고리">
        <div className="chips">
          {CATS.map((k) => (
            <button key={k} className={`chip-btn ${c === k ? 'on' : ''}`} style={c === k ? { background: FILL[k], borderColor: ACC[k] } : undefined} onClick={() => setB([s, e, label, k])}>
              {CAT_NAME[k]}
            </button>
          ))}
        </div>
      </Field>
      <div className="actions">
        {isNew ? (
          <button className="btn" onClick={onClose}>
            취소
          </button>
        ) : (
          <button
            className="btn danger"
            onClick={() => {
              deleteBlock(target.list, target.index);
              onClose();
            }}
          >
            삭제
          </button>
        )}
        <button className="btn primary" onClick={save}>
          {isNew ? '추가' : '저장'}
        </button>
      </div>
    </Modal>
  );
}
