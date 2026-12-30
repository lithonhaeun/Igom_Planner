'use client';

// 타임박스 격자 (캘린더 Day 보기에서 써요)
import { useState } from 'react';
import { FILL, type Block } from '@/lib/data';
import { useStore, type BlockList } from '@/lib/store';
import BlockModal, { type BlockTarget } from './popups/BlockModal';
import { hhmm } from '@/lib/util';

/* ---------- 타임박스: 24시간 × 12칸(5분) ---------- */
const ROW_H = 26;

/** onCell(분, 그 칸을 덮는 블록 번호 또는 -1) */
export function BoxGrid({ blocks, hours = false, onCell }: { blocks: Block[]; hours?: boolean; onCell?: (min: number, index: number) => void }) {
  const click = (rs: number) => (ev: React.MouseEvent<HTMLDivElement>) => {
    if (!onCell) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const min = rs + Math.min(11, Math.max(0, Math.floor(((ev.clientX - r.left) / r.width) * 12))) * 5;
    onCell(min, blocks.findIndex(([s, e]) => s <= min && e > min));
  };
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 4 }}>
      {hours && (
        <div className="col" style={{ width: 16, paddingTop: 14 }}>
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="g" style={{ height: ROW_H, fontSize: 9, lineHeight: `${ROW_H}px` }}>
              {String(h).padStart(2, '0')}
            </span>
          ))}
        </div>
      )}
      <div className="col grow">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', height: 14 }}>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="g" style={{ fontSize: 7, textAlign: 'center' }}>
              {(i + 1) * 5}
            </span>
          ))}
        </div>
        {Array.from({ length: 24 }, (_, h) => {
          const rs = h * 60;
          const segs = blocks.filter(([s, e]) => s < rs + 60 && e > rs).map(([s, e, l, c]) => ({ s: Math.max(s, rs), e: Math.min(e, rs + 60), l, c, first: s >= rs }));
          return (
            <div key={h} onClick={click(rs)} style={{ position: 'relative', height: ROW_H, borderTop: '1px solid #fff', cursor: onCell ? 'pointer' : undefined }}>
              <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 1 }}>
                {Array.from({ length: 12 }, (_, i) => (
                  <div key={i} style={{ border: '1px dashed #e2e2e2', borderRadius: 2 }} />
                ))}
              </div>
              {segs.map((g, i) => (
                <div
                  key={i}
                  title={`${g.l} ${hhmm(g.s)}–${hhmm(g.e)}`}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${((g.s - rs) / 60) * 100}%`,
                    width: `${((g.e - g.s) / 60) * 100}%`,
                    background: FILL[g.c],
                    borderRight: '1px solid #fff',
                    fontSize: 7,
                    padding: '2px 3px',
                    color: '#444',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {g.first && g.e - g.s >= 10 ? g.l : ''}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** 타임박스 칸을 누르면: 칠해진 칸은 고치기, 빈 칸은 그 시간부터 30분 추가 */
export function useBoxEdit() {
  const [edit, setEdit] = useState<BlockTarget | null>(null);
  const store = useStore();
  const onCell = (list: BlockList) => (min: number, index: number) =>
    setEdit(index >= 0 ? { list, index, block: store[list][index] } : { list, index: -1, block: [min, Math.min(1440, min + 30), '', 'P'] });
  const modal = <BlockModal target={edit} onClose={() => setEdit(null)} />;
  return { onCell, modal, store };
}
