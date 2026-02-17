import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import PWARegister from './components/PWARegister';
import './globals.css';

export const metadata: Metadata = {
  title: '음성케어 - 부모님을 위한 AI 건강 돌봄',
  description: 'AI 음성 대화를 통해 시니어 분들의 감정과 건강 상태를 체크하는 서비스',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: '음성케어',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#27AE60',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="apple-touch-icon" href="/icons/icon-192.svg" />
      </head>
      <body>
        <PWARegister />
        <nav className="nav">
          <Link href="/" className="nav-brand">
            💚 음성케어
          </Link>
          <ul className="nav-links">
            <li>
              <Link href="/" className="nav-link">
                🎤 대화
              </Link>
            </li>
            <li>
              <Link href="/chat" className="nav-link">
                💬 채팅
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="nav-link">
                📊 대시보드
              </Link>
            </li>
            <li>
              <Link href="/history" className="nav-link">
                📋 기록
              </Link>
            </li>
          </ul>
        </nav>
        {children}
      </body>
    </html>
  );
}