'use client';

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import { calculateUserSavingsReport } from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import { formatWon } from '@/features/orders/utils/orderLabels';
import { OrderCard } from './OrderCard';

type FilterTab = 'ALL' | 'ACTIVE' | 'PICKUP' | 'SETTLED' | 'CANCELLED';

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'ALL', label: '전체' },
  { key: 'ACTIVE', label: '모집 · 조리 중' },
  { key: 'PICKUP', label: '픽업존 도착 · 확인' },
  { key: 'SETTLED', label: '정산 완료' },
  { key: 'CANCELLED', label: '취소 내역' },
];

export function OrderListPage() {
  const {
    orders,
    currentUserId,
    currentUser,
    virtualNow,
    isLoading,
    setIsCreateModalOpen,
    openAuthModal,
  } = useEatda();
  const [filter, setFilter] = useState<FilterTab>('ALL');

  const savingsSummary = useMemo(
    () => (currentUserId ? calculateUserSavingsReport(orders, currentUserId, virtualNow) : null),
    [orders, currentUserId, virtualNow],
  );

  const filteredOrders = useMemo(() => {
    const visibleOrders = currentUserId
      ? orders.filter(
          (o) =>
            o.status === 'RECRUITING' ||
            o.participants.some((p) => p.userId === currentUserId),
        )
      : orders;
    const source = visibleOrders.length > 0 ? visibleOrders : orders;

    return source.filter((order) => {
      if (filter === 'ALL') return true;
      if (filter === 'ACTIVE') {
        return ['RECRUITING', 'ORDER_CONFIRMED', 'ORDERED', 'COOKING'].includes(order.status);
      }
      if (filter === 'PICKUP') {
        return ['ARRIVED_PICKUP', 'DISPUTE_HOLD'].includes(order.status);
      }
      if (filter === 'SETTLED') return order.status === 'SETTLED';
      if (filter === 'CANCELLED') return order.status === 'CANCELLED';
      return true;
    });
  }, [orders, currentUserId, filter]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-3xl bg-orange-100/60 dark:bg-[#1E1A17]" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl bg-white dark:bg-[#1E1A17]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Warm consumer greeting & quick savings summary banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#FF6B35] via-[#FF7A45] to-[#FF9666] p-6 text-white shadow-md">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>한림대 캠퍼스 공동배달</span>
            </div>
            {currentUser && savingsSummary ? (
              <>
                <h1 className="mt-2.5 text-xl font-extrabold sm:text-2xl">
                  {currentUser.name}님의 이번 달 배달비 절약
                </h1>
                <p className="mt-1 text-sm text-white/90">
                  지금까지 총{' '}
                  <strong className="font-extrabold">
                    {formatWon(savingsSummary.totalSavings)}
                  </strong>
                  의 배달비를 아꼈어요
                </p>
              </>
            ) : (
              <>
                <h1 className="mt-2.5 text-xl font-extrabold sm:text-2xl">
                  한림대 학우들과 배달비를 나눠 아껴보세요
                </h1>
                <p className="mt-1 text-sm text-white/90">
                  학번으로 간편 로그인하면 공동배달 팟 참여·수령 인증·절약 리포트를 이용할 수 있어요
                </p>
              </>
            )}
          </div>

          {currentUser && savingsSummary ? (
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 self-start rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-[#FF6B35] shadow-xs transition hover:bg-orange-50 sm:self-auto"
            >
              <span>이번 달 {formatWon(savingsSummary.thisMonthSavings)} 절약</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="inline-flex items-center justify-center gap-2 self-start rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-[#FF6B35] shadow-xs transition hover:bg-orange-50 sm:self-auto"
            >
              <span>로그인 · 회원가입</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Filter pills & Create Order Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-[#1F1A17] text-white dark:bg-[#FF6B35] dark:text-white'
                    : 'border border-[#F3E8DF] bg-white text-[#786B63] hover:bg-orange-50 dark:border-[#2F2925] dark:bg-[#1E1A17] dark:text-[#B8ABA3] dark:hover:bg-[#2A2420]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#E85B28]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>새 공동배달 만들기</span>
        </button>
      </div>

      {/* Order cards grid */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#F3E8DF] bg-white py-16 text-center dark:border-[#2F2925] dark:bg-[#1E1A17]">
          <p className="text-sm font-semibold text-[#786B63] dark:text-[#B8ABA3]">
            해당 상태의 주문 내역이 없습니다.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredOrders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
