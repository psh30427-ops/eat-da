'use client';

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Users } from 'lucide-react';
import {
  calculateSettlement,
  getActiveParticipants,
  getPickupRemainingSeconds,
  Order,
} from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import {
  formatCountdown,
  formatDateTimeKR,
  formatWon,
  ORDER_STATUS_BADGE_CLASS,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
  PICKUP_ZONE_SHORT_LABEL,
} from '@/features/orders/utils/orderLabels';

export function OrderCard({ order }: { order: Order }) {
  const { currentUserId, virtualNow } = useEatda();

  const active = getActiveParticipants(order);
  const myParticipant = order.participants.find((p) => p.userId === currentUserId);
  const breakdown = order.settlement ?? calculateSettlement(order);
  const myCharge = breakdown.participants.find((p) => p.userId === currentUserId);
  const savedDelivery = Math.max(0, order.soloDeliveryFee - breakdown.deliveryFeeShare);
  const remainingSec =
    order.status === 'ARRIVED_PICKUP' ? getPickupRemainingSeconds(order, virtualNow) : 0;

  return (
    <Link
      to={`/orders/${order.id}`}
      className="group block rounded-2xl border border-[#F3E8DF] bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#FF8A5B]/60 hover:shadow-md dark:border-[#2F2925] dark:bg-[#1E1A17] dark:hover:border-[#FF7A45]/50"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ORDER_STATUS_BADGE_CLASS[order.status]}`}
          >
            {ORDER_STATUS_LABEL[order.status]}
          </span>
          <span className="rounded-full bg-[#FFF5EE] px-2.5 py-0.5 text-xs font-semibold text-[#FF6B35] dark:bg-[#2B201A] dark:text-[#FF9466]">
            {ORDER_TYPE_LABEL[order.orderType]}
          </span>
          {myParticipant && myParticipant.status !== 'CANCELLED' ? (
            <span className="rounded-full border border-[#F3E8DF] px-2 py-0.5 text-[11px] font-semibold text-[#5C514A] dark:border-[#3A322D] dark:text-[#C9BCB4]">
              {myParticipant.isLeader ? '내가 주도자' : '참여 중'}
            </span>
          ) : order.status === 'RECRUITING' ? (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              참여 가능
            </span>
          ) : null}
        </div>

        <span className="text-xs text-[#8E8077]">
          {formatDateTimeKR(order.settledAt ?? order.createdAt)}
        </span>
      </div>

      <div className="mt-3">
        <p className="text-xs font-semibold text-[#786B63] dark:text-[#B8ABA3]">
          {order.storeName} · {order.storeCategory}
        </p>
        <h3 className="mt-0.5 text-base font-bold text-[#1F1A17] group-hover:text-[#FF6B35] dark:text-[#FAF5F0] dark:group-hover:text-[#FF7A45]">
          {order.title}
        </h3>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5C514A] dark:text-[#C9BCB4]">
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" />
          {PICKUP_ZONE_SHORT_LABEL[order.pickupZoneId]}
        </span>
        {order.plannedPickupAt && <span>픽업 예정 {formatDateTimeKR(order.plannedPickupAt)}</span>}
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5 text-[#FF6B35]" />
          {active.length}명 참여
        </span>
        {order.status === 'ARRIVED_PICKUP' && (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
            <Clock className="h-3.5 w-3.5" />
            {remainingSec > 0 ? `수령 마감 ${formatCountdown(remainingSec)}` : '15분 마감 경과'}
          </span>
        )}
        {order.deliveryDelayMinutes && order.status === 'COOKING' && (
          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
            <Clock className="h-3.5 w-3.5" />
            +{order.deliveryDelayMinutes}분 지연
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#F3E8DF] pt-3 dark:border-[#2F2925]">
        <div>
          {order.status === 'CANCELLED' ? (
            <span className="text-xs font-semibold text-[#8E8077]">
              전원 100% 환불 완료
            </span>
          ) : myCharge ? (
            <div className="flex items-baseline gap-2">
              <span className="text-xs text-[#786B63] dark:text-[#B8ABA3]">내 결제</span>
              <span className="text-sm font-extrabold text-[#1F1A17] dark:text-[#FAF5F0]">
                {formatWon(myCharge.finalCharged)}
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                배달비 {formatWon(savedDelivery)} 절약
              </span>
            </div>
          ) : (
            <span className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
              분담 배달비 {formatWon(breakdown.deliveryFeeShare)}
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B35]">
          상세 보기
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
