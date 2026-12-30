'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Settings } from './Icons';

const TABS = [
  { href: '/schedule', label: '일정' },
  { href: '/todo', label: '할일' },
  { href: '/finance', label: '재무' },
  { href: '/diary', label: '일기' },
];

// 캘린더 크게 보기(/calendar)와 일정 list(/schedule)는 캘린더 아래 보기 탭(ⓒ list Month …)을 써서 이 바를 숨겨요
export const HIDE_TABBAR = ['/calendar', '/schedule'];

export default function TabBar() {
  const path = usePathname() || '/';
  if (HIDE_TABBAR.some((p) => path.startsWith(p))) return null;
  return (
    <nav className="tabbar">
      <div>
        <Link href="/" className={`pill ${path === '/' ? 'on' : ''}`} aria-label="홈">
          <Home size={20} />
        </Link>
      </div>
      {TABS.map((t) => (
        <div key={t.href}>
          <Link href={t.href} className={`pill ${path.startsWith(t.href) ? 'on' : ''}`}>
            {t.label}
          </Link>
        </div>
      ))}
      <div>
        <Link href="/account" className={`pill ${path.startsWith('/account') ? 'on' : ''}`} aria-label="계정">
          <Settings size={20} />
        </Link>
      </div>
    </nav>
  );
}
