'use client';

import { useEffect } from 'react';
import { X } from './Icons';

export default function Modal({
  open,
  onClose,
  title,
  head,
  width,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  head?: React.ReactNode;
  width?: number;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" style={width ? { width } : undefined} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="modal-head">
          {head}
          <h2>{title}</h2>
          <button className="close" onClick={onClose} aria-label="닫기">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange?: (v: boolean) => void }) {
  return <button className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange?.(!on)} aria-pressed={on} />;
}

export function Seg<T extends string>({
  items,
  value,
  onChange,
  style,
}: {
  items: readonly T[];
  value: T;
  onChange: (v: T) => void;
  style?: React.CSSProperties;
}) {
  return (
    <div className="seg" style={style}>
      {items.map((it) => (
        <button key={it} className={it === value ? 'on' : ''} onClick={() => onChange(it)}>
          {it}
        </button>
      ))}
    </div>
  );
}
