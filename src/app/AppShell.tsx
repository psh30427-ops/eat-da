'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Clock,
  FastForward,
  LogIn,
  LogOut,
  Moon,
  RotateCcw,
  ShoppingBag,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import { AuthModal } from '@/features/auth';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import { CreateMockOrderModal } from '@/features/orders/components/CreateMockOrderModal';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const {
    currentUser,
    clockOffsetMs,
    virtualNow,
    darkMode,
    toggleDarkMode,
    unreadCount,
    setIsNotificationOpen,
    openAuthModal,
    advanceClock15Min,
    resetDemoData,
    auth,
  } = useEatda();

  const [isSimMenuOpen, setIsSimMenuOpen] = useState(false);
  const simMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSimMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (simMenuRef.current && !simMenuRef.current.contains(e.target as Node)) {
        setIsSimMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSimMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSimMenuOpen]);

  const offsetMinutes = Math.round(clockOffsetMs / 60_000);
  const timeText = virtualNow.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const isOrdersActive = pathname.startsWith('/orders');
  const isReportActive = pathname.startsWith('/report');

  const handleOpenNotifications = () => {
    if (!currentUser) {
      openAuthModal('login');
      return;
    }
    setIsNotificationOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#FFFBF7] text-[#1F1A17] transition-colors dark:bg-[#131110] dark:text-[#FAF5F0]">
      <div className="sticky top-0 z-40">
        <header className="border-b border-[#F3E8DF] bg-white/95 backdrop-blur-md dark:border-[#2F2925] dark:bg-[#1E1A17]/95">
          <div className="mx-auto flex h-15 max-w-5xl items-center justify-between gap-2 px-4">
            <div className="flex items-center gap-6">
              <Link to="/" className="flex items-center gap-2 shrink-0">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF8A5B] text-white shadow-xs">
                  <UtensilsCrossed className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <span className="text-base font-extrabold tracking-tight text-[#1F1A17] dark:text-[#FAF5F0]">
                    잇다
                  </span>
                  <span className="ml-1.5 hidden text-xs font-semibold text-[#FF6B35] sm:inline">
                    한림대
                  </span>
                </div>
              </Link>

              <nav className="hidden items-center gap-1 md:flex">
                <Link to="/" className="rounded-xl px-3.5 py-2 text-sm font-semibold" aria-current={pathname === '/' ? 'page' : undefined}>팟 탐색</Link>
                <Link to="/ai" className="rounded-xl px-3.5 py-2 text-sm font-semibold" aria-current={pathname === '/ai' ? 'page' : undefined}>AI·추천</Link>
                <Link
                  to="/orders"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isOrdersActive
                      ? 'bg-orange-50 text-[#FF6B35] dark:bg-[#2A201B] dark:text-[#FF7A45]'
                      : 'text-[#786B63] hover:bg-orange-50/60 hover:text-[#1F1A17] dark:text-[#B8ABA3] dark:hover:bg-[#26201D] dark:hover:text-[#FAF5F0]'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>주문 · 수령</span>
                </Link>
                <Link
                  to="/report"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isReportActive
                      ? 'bg-orange-50 text-[#FF6B35] dark:bg-[#2A201B] dark:text-[#FF7A45]'
                      : 'text-[#786B63] hover:bg-orange-50/60 hover:text-[#1F1A17] dark:text-[#B8ABA3] dark:hover:bg-[#26201D] dark:hover:text-[#FAF5F0]'
                  }`}
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>절약 리포트</span>
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Collapsible simulation tool menu */}
              <div ref={simMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsSimMenuOpen((prev) => !prev)}
                  aria-label="테스트 시뮬레이션 도구"
                  title="시간 · 데이터 시뮬레이션"
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#F3E8DF] bg-white px-2.5 text-xs font-semibold text-[#5C514A] transition hover:bg-orange-50 dark:border-[#2F2925] dark:bg-[#251F1B] dark:text-[#FAF5F0] dark:hover:bg-[#2F2722]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#FF6B35]" />
                  {offsetMinutes > 0 && (
                    <span className="text-[11px] font-bold text-[#FF6B35]">
                      +{offsetMinutes}분
                    </span>
                  )}
                </button>

                {isSimMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#F3E8DF] bg-white p-3 shadow-xl dark:border-[#2F2925] dark:bg-[#1E1A17]">
                    <div className="flex items-center justify-between border-b border-[#F3E8DF] pb-2 text-xs dark:border-[#2F2925]">
                      <span className="font-semibold text-[#786B63] dark:text-[#B8ABA3]">
                        테스트 기준 시각
                      </span>
                      <span className="font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                        {timeText}
                        {offsetMinutes > 0 && (
                          <span className="ml-1 text-[#FF6B35]">(+{offsetMinutes}분)</span>
                        )}
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          advanceClock15Min();
                          setIsSimMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl bg-orange-50/70 px-3 py-2 text-left text-xs font-bold text-[#1F1A17] transition hover:bg-orange-100/80 dark:bg-[#2A201B] dark:text-[#FAF5F0] dark:hover:bg-[#362822]"
                      >
                        <FastForward className="h-3.5 w-3.5 text-[#FF6B35]" />
                        <span>+15분 경과 시뮬레이션</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void resetDemoData();
                          setIsSimMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#786B63] transition hover:bg-orange-50 hover:text-[#1F1A17] dark:text-[#B8ABA3] dark:hover:bg-[#26201D]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>데모 데이터 초기화</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleOpenNotifications}
                aria-label="알림함 열기"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#F3E8DF] bg-white text-[#5C514A] transition hover:bg-orange-50 dark:border-[#2F2925] dark:bg-[#251F1B] dark:text-[#FAF5F0] dark:hover:bg-[#2F2722]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF6B35] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label="테마 전환"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F3E8DF] bg-white text-[#5C514A] transition hover:bg-orange-50 dark:border-[#2F2925] dark:bg-[#251F1B] dark:text-[#FAF5F0] dark:hover:bg-[#2F2722]"
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </button>

              {currentUser ? (
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#F3E8DF] bg-[#FFF8F2] px-2.5 text-xs dark:border-[#2F2925] dark:bg-[#251F1B]">
                    <span>{currentUser.avatarEmoji}</span>
                    <span className="font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                      {currentUser.name}
                    </span>
                    <span className="hidden text-[11px] text-[#786B63] dark:text-[#B8ABA3] sm:inline">
                      ({currentUser.studentId})
                    </span>
                    <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#FF6B35] dark:bg-[#1E1A17]">
                      신뢰도 {currentUser.trustScore}
                    </span>
                  </div>
                  <Link to="/profile" className="rounded-xl px-2 py-2 text-xs font-semibold">프로필</Link>
                  <button
                    type="button"
                    onClick={() => void auth.logout()}
                    aria-label="로그아웃"
                    title="로그아웃"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#F3E8DF] bg-white px-2.5 text-xs font-semibold text-[#786B63] transition hover:bg-orange-50 hover:text-[#1F1A17] dark:border-[#2F2925] dark:bg-[#251F1B] dark:text-[#B8ABA3] dark:hover:bg-[#2F2722]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">로그아웃</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-[#F3E8DF] bg-white px-2 text-xs font-bold text-[#1F1A17] transition hover:bg-orange-50 dark:border-[#2F2925] dark:bg-[#251F1B] dark:text-[#FAF5F0] dark:hover:bg-[#2F2722]"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#FF6B35]" />
                    <span>로그인</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-xl bg-[#FF6B35] px-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#E85B28]"
                  >
                    회원가입
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 md:pb-12">{children}</main>
      <CreateMockOrderModal />
      <AuthModal />

      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#F3E8DF] bg-white/95 backdrop-blur-md dark:border-[#2F2925] dark:bg-[#1E1A17]/95 md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          <Link to="/" className="flex items-center justify-center py-2.5 text-[11px] font-semibold">팟 탐색</Link>
          <Link to="/ai" className="flex items-center justify-center py-2.5 text-[11px] font-semibold">AI·추천</Link>
          <Link
            to="/orders"
            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold ${
              isOrdersActive ? 'text-[#FF6B35]' : 'text-[#786B63] dark:text-[#B8ABA3]'
            }`}
          >
            <ShoppingBag className="h-5 w-5" />
            <span>주문 · 수령</span>
          </Link>
          <Link
            to="/report"
            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold ${
              isReportActive ? 'text-[#FF6B35]' : 'text-[#786B63] dark:text-[#B8ABA3]'
            }`}
          >
            <BarChart3 className="h-5 w-5" />
            <span>절약 리포트</span>
          </Link>
          <button
            type="button"
            onClick={handleOpenNotifications}
            className="relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-semibold text-[#786B63] dark:text-[#B8ABA3]"
          >
            <div className="relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#FF6B35] px-1 text-[9px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </div>
            <span>알림함</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
