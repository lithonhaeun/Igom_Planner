'use client';

import { useEffect, useState } from 'react';
import { ACC, CAT_NAME, FILL, evAcc, type CalEvent, type Cat } from '@/lib/data';
import { deleteEvent, saveEvent } from '@/lib/store';
import Modal, { Field, Toggle } from '../Modal';

const CATS = Object.keys(CAT_NAME) as Cat[];
const toHM = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromHM = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/**
 * 일정 상세 / 새 일정
 * - isNew면 "추가", 아니면 "저장 / 삭제"
 */
export default function EventModal({ event, isNew = false, onClose }: { event: CalEvent | null; isNew?: boolean; onClose: () => void }) {
  const [e, setE] = useState<CalEvent | null>(event);
  const [memo, setMemo] = useState('');
  useEffect(() => {
    setE(event);
    setMemo(event?.title === '바이브 코딩' ? '플래너 앱 화면 구현하기' : '');
  }, [event]);
  if (!event || !e) return null;

  const up = (p: Partial<CalEvent>) => setE({ ...e, ...p });
  const save = () => {
    saveEvent({ ...e, title: e.title.trim() || '새 일정' });
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? '새 일정' : e.title || '제목 없음'}
      head={<span style={{ width: 6, height: 28, borderRadius: 3, background: evAcc(e) }} />}
    >
      <Field label="제목">
        <input className="input" value={e.title} onChange={(x) => up({ title: x.target.value })} placeholder="일정 이름" autoFocus={isNew} onKeyDown={(x) => x.key === 'Enter' && save()} />
      </Field>
      <Field label="카테고리">
        <div className="chips">
          {CATS.map((c) => (
            <button key={c} className={`chip-btn ${e.cat === c && !e.color ? 'on' : ''}`} style={e.cat === c && !e.color ? { background: FILL[c], borderColor: ACC[c] } : undefined} onClick={() => up({ cat: c, color: undefined })}>
              {CAT_NAME[c]}
            </button>
          ))}
        </div>
      </Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="날짜">
          <input className="input" type="date" value={e.date} onChange={(x) => x.target.value && up({ date: x.target.value })} />
        </Field>
        <Field label={e.allDay ? '기간 (일)' : '시간'}>
          {e.allDay ? (
            <input className="input" type="number" min={1} value={e.span ?? 1} onChange={(x) => up({ span: Math.max(1, Number(x.target.value) || 1) })} />
          ) : (
            <div className="row" style={{ gap: 6 }}>
              <input className="input grow" type="time" value={toHM(e.start ?? 540)} onChange={(x) => up({ start: fromHM(x.target.value), end: Math.max(fromHM(x.target.value) + 15, e.end ?? 0) })} />
              <span className="g">–</span>
              <input className="input grow" type="time" value={toHM(e.end ?? 600)} onChange={(x) => up({ end: Math.max((e.start ?? 0) + 5, fromHM(x.target.value)) })} />
            </div>
          )}
        </Field>
      </div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span style={{ fontSize: 14 }}>종일</span>
        <Toggle
          on={!!e.allDay}
          onChange={(v) => up(v ? { allDay: true, start: undefined, end: undefined, span: e.span ?? 1 } : { allDay: false, span: undefined, start: 540, end: 600 })}
        />
      </div>
      <Field label="메모">
        <textarea className="input" rows={2} value={memo} onChange={(x) => setMemo(x.target.value)} placeholder="메모를 남겨요" />
      </Field>
      {e.calName && (
        <span className="g" style={{ fontSize: 12 }}>
          {e.calName} 캘린더{e.readOnly ? ' · 구독한 캘린더라 보기만 할 수 있어요' : ''}
        </span>
      )}
      {e.readOnly ? (
        <div className="actions">
          <button className="btn primary" onClick={onClose}>
            닫기
          </button>
        </div>
      ) : (
      <div className="actions">
        {isNew ? (
          <button className="btn" onClick={onClose}>
            취소
          </button>
        ) : (
          <button
            className="btn danger"
            onClick={() => {
              deleteEvent(e.id);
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
      )}
    </Modal>
  );
}
