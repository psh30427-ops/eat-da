'use client';

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Footprints,
  MapPin,
  PiggyBank,
  Receipt,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  calculateUserSavingsReport,
  CAMPUS_PICKUP_ZONES,
  compareNearbyPickupZones,
  PickupZoneId,
} from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import {
  formatDateTimeKR,
  formatWon,
  ORDER_TYPE_LABEL,
  PICKUP_ZONE_SHORT_LABEL,
} from '@/features/orders/utils/orderLabels';

const ZONE_IDS: PickupZoneId[] = ['CLC_FRONT', 'DORM_1', 'DORM_2', 'STUDENT_UNION'];

export function SavingsReportPage() {
  const { orders, currentUserId, currentUser, virtualNow, isLoading, openAuthModal } = useEatda();
  const [baseZoneId, setBaseZoneId] = useState<PickupZoneId>(
    currentUser?.defaultPickupZoneId ?? 'CLC_FRONT',
  );

  useEffect(() => {
    if (currentUser?.defaultPickupZoneId) {
      setBaseZoneId(currentUser.defaultPickupZoneId);
    }
  }, [currentUser?.id, currentUser?.defaultPickupZoneId]);

  if (isLoading) {
    return <div className="h-96 animate-pulse rounded-3xl bg-white dark:bg-[#1E1A17]" />;
  }

  if (!currentUserId || !currentUser) {
    return (
      <div className="rounded-3xl border border-[#F3E8DF] bg-white p-10 text-center shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]">
          <PiggyBank className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-extrabold text-[#1F1A17] dark:text-[#FAF5F0]">
          로그인 후 나의 배달비 절약 리포트를 확인하세요
        </h1>
        <p className="mt-1.5 text-xs text-[#786B63] dark:text-[#B8ABA3]">
          월별 순수 배달비 절감액, 주문 유형·픽업존별 통계와 캠퍼스 내 픽업존 비교 리포트를 제공합니다.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="rounded-xl bg-[#FF6B35] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#E85B28]"
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-5 py-2.5 text-xs font-bold text-[#1F1A17] transition hover:bg-orange-50 dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#FAF5F0]"
          >
            회원가입
          </button>
        </div>
      </div>
    );
  }

  const report = calculateUserSavingsReport(orders, currentUserId, virtualNow);
  const nearbyZones = compareNearbyPickupZones(baseZoneId, orders);
  const typeColors = ['#FF6B35', '#FF8A5B', '#FFA985'];

  return (
    <div className="space-y-6">
      {/* Hero Summary */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FF6B35] via-[#FF7A45] to-[#FF9666] p-6 text-white shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              <PiggyBank className="h-3.5 w-3.5" />
              <span>{currentUser?.name ?? '학우'}님의 배달비 절약 리포트</span>
            </div>
            <p className="mt-3 text-xs font-semibold text-white/85">
              누적 순수 배달비 절감액
            </p>
            <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
              {formatWon(report.totalSavings)}
            </h1>
            <p className="mt-1.5 text-xs text-white/90">
              총 {report.totalOrderCount}회 공동배달 수령 완료 · 건당 평균{' '}
              <strong>{formatWon(report.avgSavingsPerOrder)}</strong> 절약
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:min-w-[260px]">
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] font-medium text-white/85">이번 달 절약</p>
              <p className="mt-1 text-lg font-extrabold">{formatWon(report.thisMonthSavings)}</p>
              <p className="text-[11px] text-white/80">{report.thisMonthOrderCount}건 정산</p>
            </div>
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur-xs">
              <p className="text-[11px] font-medium text-white/85">지난 달 절약</p>
              <p className="mt-1 text-lg font-extrabold">{formatWon(report.lastMonthSavings)}</p>
              <p className="text-[11px] text-white/80">누적 집계 반영</p>
            </div>
          </div>
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Monthly Savings Chart */}
        <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                월별 배달비 절약 추이
              </h2>
              <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                정산 완료 시 실시간으로 반영됩니다
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-[#FF6B35]" />
          </div>

          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.monthlySeries}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE0D6" opacity={0.45} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: '#786B63' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#786B63' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}천`}
                />
                <Tooltip
                  formatter={(value) => [formatWon(Number(value ?? 0)), '절약액']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #F3E8DF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="savings" fill="#FF6B35" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Order Type & Pickup Zone Breakdown */}
        <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                유형 · 픽업존별 절약 분석
              </h2>
              <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                자주 이용한 공동배달 유형과 캠퍼스 거점
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-[#FF6B35]" />
          </div>

          <div className="mt-4 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={report.byOrderType}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE0D6" opacity={0.4} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={108}
                  tick={{ fontSize: 11, fill: '#786B63' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [formatWon(Number(value ?? 0)), '절약액']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #F3E8DF',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="savings" radius={[0, 8, 8, 0]} maxBarSize={24}>
                  {report.byOrderType.map((entry, idx) => (
                    <Cell key={entry.orderType} fill={typeColors[idx % typeColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {report.byPickupZone.map((z) => (
              <div
                key={z.pickupZoneId}
                className="rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3 py-2 dark:border-[#2F2925] dark:bg-[#161311]"
              >
                <p className="text-[11px] font-semibold text-[#786B63] dark:text-[#B8ABA3]">
                  {z.label}
                </p>
                <p className="mt-0.5 text-xs font-extrabold text-[#1F1A17] dark:text-[#FAF5F0]">
                  {formatWon(z.savings)}
                </p>
                <p className="text-[10px] text-[#8E8077]">{z.count}회</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Settled History List */}
      <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#FF6B35]" />
            <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              정산 완료 절약 내역 ({report.entries.length}건)
            </h2>
          </div>
        </div>

        {report.entries.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#786B63]">
            아직 정산 완료된 주문 내역이 없습니다.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#F3E8DF] dark:divide-[#2F2925]">
            {report.entries.map((entry) => (
              <Link
                key={entry.orderId}
                to={`/orders/${entry.orderId}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3.5 transition hover:bg-orange-50/40 dark:hover:bg-[#241E1B]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                      {entry.storeName}
                    </span>
                    <span className="rounded-full bg-[#FFF5EE] px-2 py-0.5 text-[10px] font-semibold text-[#FF6B35] dark:bg-[#2B201A]">
                      {ORDER_TYPE_LABEL[entry.orderType]}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#786B63] dark:text-[#B8ABA3]">
                    {PICKUP_ZONE_SHORT_LABEL[entry.pickupZoneId]} ·{' '}
                    {formatDateTimeKR(entry.settledAt)} · 단독 {formatWon(entry.soloDeliveryFee)} →{' '}
                    분담 {formatWon(entry.deliveryFeeShare)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    +{formatWon(entry.netDeliverySavings)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#A6978E]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Campus Pickup Zone Comparison Card */}
      <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              캠퍼스 인근 픽업존 절감액 비교
            </h2>
            <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
              내 기준 픽업존을 선택하면 인근 거점 이동 시 추가 시간과 예상 절감액을 비교할 수 있어요
            </p>
          </div>
        </div>

        {/* Base zone selector pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {ZONE_IDS.map((zId) => {
            const selected = baseZoneId === zId;
            return (
              <button
                key={zId}
                type="button"
                onClick={() => setBaseZoneId(zId)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                  selected
                    ? 'bg-[#FF6B35] text-white shadow-xs'
                    : 'border border-[#F3E8DF] bg-[#FFFBF7] text-[#5C514A] hover:bg-orange-50 dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#C9BCB4]'
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>기준: {CAMPUS_PICKUP_ZONES[zId].shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Nearby zone comparison cards */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {nearbyZones.map((item) => (
            <div
              key={item.zone.id}
              className="rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                    {item.zone.shortName}
                  </h3>
                  <p className="text-[11px] text-[#786B63] dark:text-[#B8ABA3]">
                    {item.zone.landmark}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-[#FF6B35] dark:bg-[#2B201A]">
                  <Footprints className="h-3 w-3" />+{item.extraWalkMinutes}분
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[#786B63] dark:text-[#B8ABA3]">
                  <span>이동 거리</span>
                  <span className="font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
                    약 {item.distanceMeters}m
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#786B63] dark:text-[#B8ABA3]">
                  <span>1회 예상 배달비 절감</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatWon(item.estimatedSavingsPerOrder)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#F3E8DF] pt-1.5 dark:border-[#2F2925]">
                  <span className="font-semibold text-[#5C514A] dark:text-[#C9BCB4]">
                    월 예상 절감액 ({item.zone.avgMonthlyGroupCount}회 기준)
                  </span>
                  <span className="font-extrabold text-[#FF6B35]">
                    {formatWon(item.estimatedMonthlySavings)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
