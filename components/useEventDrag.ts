'use client';

// 주간 시간표의 일정 블록 끌기
// - 가운데를 끌면 옮기기 (위아래 30분, 옆으로 하루)
// - 위·아래 모서리(.wk-edge)를 끌면 시작·끝 시간 조정
// - 움직이지 않고 떼면 일정 창 열기
import { useState } from 'react';
import type { CalEvent } from '@/lib/data';
import { saveEvent } from '@/lib/store';
import { addDays, ymd } from '@/lib/util';

type Mode = 'move' | 'top' | 'bottom';
type Drag = { id: string; x: number; y: number; dx: number; dy: number; moved: boolean; mode: Mode };

export function useEventDrag({ rh, colW, onOpen, snap = 30 }: { rh: number; colW: () => number; onOpen: (e: CalEvent) => void; snap?: number }) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const snapMin = (dy: number) => Math.round(((dy / rh) * 60) / snap) * snap;

  // 끄는 중에 보일 시작·끝 (분)
  const preview = (ev: CalEvent) => {
    const s = ev.start!, e = ev.end!;
    if (!drag || drag.id !== ev.id || !drag.moved) return { s, e };
    const m = snapMin(drag.dy);
    if (drag.mode === 'top') return { s: Math.max(0, Math.min(e - snap, s + m)), e };
    if (drag.mode === 'bottom') return { s, e: Math.min(1440, Math.max(s + snap, e + m)) };
    const len = e - s;
    const ns = Math.max(0, Math.min(1440 - len, s + m));
    return { s: ns, e: ns + len };
  };

  const handlers = (ev: CalEvent) => ({
    onPointerDown: (p: React.PointerEvent) => {
      p.stopPropagation();
      (p.currentTarget as HTMLElement).setPointerCapture(p.pointerId);
      const edge = (p.target as HTMLElement).dataset.edge as Mode | undefined;
      setDrag({ id: ev.id, x: p.clientX, y: p.clientY, dx: 0, dy: 0, moved: false, mode: edge ?? 'move' });
    },
    onPointerMove: (p: React.PointerEvent) => {
      if (!drag || drag.id !== ev.id || ev.readOnly) return; // 구독 캘린더 일정은 끌어서 못 바꿔요
      const dx = p.clientX - drag.x;
      const dy = p.clientY - drag.y;
      setDrag({ ...drag, dx, dy, moved: drag.moved || Math.abs(dx) > 4 || Math.abs(dy) > 4 });
    },
    onPointerUp: () => {
      if (!drag || drag.id !== ev.id) return;
      if (!drag.moved) {
        if (drag.mode === 'move') onOpen(ev);
      } else {
        const { s, e } = preview(ev);
        let date = ev.date;
        if (drag.mode === 'move') {
          const shiftDay = Math.round(drag.dx / colW());
          const [y, m, d] = ev.date.split('-').map(Number);
          date = ymd(addDays(new Date(y, m - 1, d), shiftDay));
        }
        saveEvent({ ...ev, date, start: s, end: e });
      }
      setDrag(null);
    },
    onPointerCancel: () => setDrag(null),
  });

  /** 블록이 옆으로 따라오게 (옮기기일 때만) */
  const shiftX = (ev: CalEvent) => (drag && drag.id === ev.id && drag.moved && drag.mode === 'move' ? drag.dx : 0);
  const active = (ev: CalEvent) => !!drag && drag.id === ev.id && drag.moved;
  const resizing = !!drag && drag.moved && drag.mode !== 'move';

  return { handlers, preview, shiftX, active, resizing };
}
