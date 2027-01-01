'use client';

import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import TabBar from './TabBar';
import { startSession, useStore } from '@/lib/store';

// 홈·캘린더에서는 펼친 상태, 나머지 페이지에서는 접힌 상태로 시작
const OPEN_BY_DEFAULT = ['/', '/calendar'];

type SideCtx = { open: boolean; setOpen: (v: boolean) => void };
const Ctx = createContext<SideCtx>({ open: false, setOpen: () => {} });
export const useSide = () => useContext(Ctx);

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const { booting } = useStore();
  const [mobile, setMobile] = useState<boolean | null>(null); // 화면 크기를 확인하기 전에는 null

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // 페이지가 바뀌면 그 페이지의 기본 상태로 (휴대폰에서는 항상 닫고 시작)
  useEffect(() => {
    if (mobile === null) return;
    setOpen(!mobile && OPEN_BY_DEFAULT.includes(path));
  }, [path, mobile]);

  // 앱을 열 때 한 번: 로그인돼 있으면 내 플래너를 받아 와요
  useEffect(() => {
    startSession();
  }, []);

  // 서비스 워커 등록 (홈 화면에 추가했을 때 앱처럼 열리게)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    } else {
      // 개발 중(npm run dev)에는 예전에 깔린 서비스 워커가 옛 CSS를 꺼내 주지 않게 지우고 저장본도 비워요
      navigator.serviceWorker.getRegistrations().then((rs) => {
        if (!rs.length) return;
        Promise.all(rs.map((r) => r.unregister()))
          .then(() => caches.keys())
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .then(() => location.reload());
      });
    }
  }, []);

  return (
    <Ctx.Provider value={{ open, setOpen }}>
      <div className="app">
        <div className="app-main">
          <main className="app-content">
            {booting ? (
              <div className="boot" role="status" aria-live="polite">
                <span className="boot-spin" />
                불러오는 중…
              </div>
            ) : (
              children
            )}
          </main>
        </div>
        <TabBar />
      </div>
    </Ctx.Provider>
  );
}
