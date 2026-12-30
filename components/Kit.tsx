'use client';

import Link from 'next/link';
import { Check } from './Icons';

/** 섹션 제목: 제목 20 + 오른쪽 작은 회색 글씨 + 아래 줄 (Figma SectionHead) */
export function SectionHead({ title, meta, onMeta, href }: { title: React.ReactNode; meta?: React.ReactNode; onMeta?: () => void; href?: string }) {
  return (
    <div className="sh">
      <div className="sh-row">
        <span className="sh-title">{title}</span>
        {href ? (
          <Link href={href} className="sh-meta">
            {meta}
          </Link>
        ) : onMeta ? (
          <button className="sh-meta" onClick={onMeta}>
            {meta}
          </button>
        ) : (
          meta != null && <span className="sh-meta">{meta}</span>
        )}
      </div>
      <div className="sh-rule" />
    </div>
  );
}

/** 체크 줄: 동그라미(누르면 완료) + 제목(누르면 열기) + 오른쪽 메모 (Figma CheckItem) */
export function CheckItem({ done, title, meta, onToggle, onOpen }: { done?: boolean; title: string; meta?: string; onToggle?: () => void; onOpen?: () => void }) {
  return (
    <div className={`ci${done ? ' done' : ''}`}>
      <button className="ci-ring" onClick={onToggle} aria-label={done ? '완료 취소' : '완료'}>
        {done && <Check size={18} />}
      </button>
      <button className="ci-title" onClick={onOpen ?? onToggle}>
        {title}
      </button>
      {meta && <span className="ci-meta">{meta}</span>}
    </div>
  );
}
