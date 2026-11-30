import type { Metadata } from 'next';
import './globals.css';
import { AppShell, EatdaProvider } from '@/features/orders';
import { NotificationDrawer, ToastStack } from '@/features/notifications';

export const metadata: Metadata = {
  title: '잇다(EAT-DA) | 한림대 캠퍼스 공동배달 주문 · 수령 · 리포트',
  description: '한림대학교 학생들을 위한 캠퍼스 공동배달 정산·수령·절약 리포트 플랫폼',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <EatdaProvider>
          <AppShell>{children}</AppShell>
          <NotificationDrawer />
          <ToastStack />
        </EatdaProvider>
      </body>
    </html>
  );
}
