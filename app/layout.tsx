import type { Metadata, Viewport } from 'next';
import './globals.css';
import Shell from '@/components/Shell';

// 오늘 날짜를 요청할 때마다 새로 계산하도록 (미리 만들어 두면 배포한 날에 멈춰요)
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '이곰플래너',
  description: '이곰플래너 – Claude와 함께 쓰는 플래너: 일정, 할일, 재무, 일기',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: '이곰플래너', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
