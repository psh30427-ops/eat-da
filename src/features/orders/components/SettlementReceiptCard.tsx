'use client';

import React from 'react';
import { Receipt } from 'lucide-react';
import { calculateSettlement, Order } from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import {
  formatWon,
  ORDER_TYPE_LABEL,
  PARTICIPANT_STATUS_LABEL,
} from '@/features/orders/utils/orderLabels';

export function SettlementReceiptCard({ order }: { order: Order }) {
  const { currentUserId } = useEatda();

  if (order.status === 'CANCELLED') {
    const refunded = order.participants.filter((p) => (p.refundAmount ?? 0) > 0);
    return (
      <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-[#8E8077]" />
          <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
            취소 · 환불 영수증
          </h2>
        </div>
        <div className="mt-4 space-y-2">
          {refunded.map((p) => (
            <div
              key={p.userId}
              className="flex items-center justify-between rounded-xl bg-[#FFFBF7] px-3.5 py-2.5 text-xs dark:bg-[#161311]"
            >
              <span className="font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
                {p.userName} {p.isLeader ? '(주도자)' : ''}
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                100% 환불 {formatWon(p.refundAmount ?? 0)}
              </span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const breakdown = order.settlement ?? calculateSettlement(order);
  const myRow = breakdown.participants.find((p) => p.userId === currentUserId);
  const isSettled = order.status === 'SETTLED';
  const savedDelivery = Math.max(0, order.soloDeliveryFee - breakdown.deliveryFeeShare);

  return (
    <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]">
            <Receipt className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              {isSettled ? '최종 정산 영수증' : '예상 정산 내역'}
            </h2>
            <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
              {ORDER_TYPE_LABEL[order.orderType]} · 참여 {breakdown.activeParticipantCount}명 기준
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#FFF5EE] px-3 py-1 text-xs font-bold text-[#FF6B35] dark:bg-[#2B201A]">
          단독 대비 배달비 {formatWon(savedDelivery)} 절약
        </span>
      </div>

      {myRow && (
        <div className="mt-4 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]">
          <div className="flex items-center justify-between text-xs text-[#786B63] dark:text-[#B8ABA3]">
            <span>내 메뉴 금액</span>
            <span className="font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
              {formatWon(myRow.foodAmount)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#786B63] dark:text-[#B8ABA3]">
            <span>분담 배달비 (1/{breakdown.activeParticipantCount})</span>
            <span className="font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
              {formatWon(myRow.deliveryFeeShare)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#786B63] dark:text-[#B8ABA3]">
            <span>플랫폼 이용료</span>
            <span className="font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
              {formatWon(myRow.platformFee)}
            </span>
          </div>
          {myRow.refundAmount > 0 && (
            <div className="mt-2 flex items-center justify-between text-xs text-rose-600 dark:text-rose-400">
              <span>오주문 · 누락 환불</span>
              <span className="font-bold">-{formatWon(myRow.refundAmount)}</span>
            </div>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#E8D8CC] pt-3 dark:border-[#3A322D]">
            <span className="text-sm font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              내 {isSettled ? '최종 결제 금액' : '예상 결제 금액'}
            </span>
            <span className="text-lg font-black text-[#FF6B35]">
              {formatWon(myRow.finalCharged)}
            </span>
          </div>
        </div>
      )}

      {/* Breakdown details */}
      <div className="mt-4 space-y-2 text-xs">
        <div className="flex items-center justify-between text-[#786B63] dark:text-[#B8ABA3]">
          <span>가게 총 음식값 + 총 배달비</span>
          <span className="font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
            {formatWon(breakdown.totalFoodAmount)} + {formatWon(breakdown.totalDeliveryFee)}
          </span>
        </div>

        {breakdown.totalPlatformAbsorption > 0 && (
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
            <span>10원 미만 단수 차액 플랫폼 보전</span>
            <span className="font-bold">+{formatWon(breakdown.totalPlatformAbsorption)}</span>
          </div>
        )}

        {breakdown.disputeLeaderDeduction > 0 && (
          <div className="flex items-center justify-between text-rose-600 dark:text-rose-400">
            <span>오주문 · 누락 분쟁 차감</span>
            <span className="font-bold">-{formatWon(breakdown.disputeLeaderDeduction)}</span>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-[#F3E8DF] pt-2.5 text-sm font-bold dark:border-[#2F2925]">
          <span className="text-[#1F1A17] dark:text-[#FAF5F0]">
            주도자({order.leaderName}) 정산 수령액
          </span>
          <span className="text-[#FF6B35]">{formatWon(breakdown.leaderNetPayout)}</span>
        </div>
      </div>

      {/* Participant table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#F3E8DF] text-[#8E8077] dark:border-[#2F2925]">
              <th className="py-2 font-semibold">참여자</th>
              <th className="py-2 font-semibold">상태</th>
              <th className="py-2 text-right font-semibold">음식값</th>
              <th className="py-2 text-right font-semibold">배달비</th>
              <th className="py-2 text-right font-semibold">이용료</th>
              <th className="py-2 text-right font-semibold">청구액</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3E8DF]/60 dark:divide-[#2F2925]/60">
            {breakdown.participants.map((p) => (
              <tr key={p.userId}>
                <td className="py-2.5 font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
                  {p.userName}
                  {p.isLeader ? ' (주도자)' : ''}
                  <span className="block text-[11px] font-normal text-[#786B63] dark:text-[#B8ABA3]">
                    {order.participants.find(participant => participant.userId === p.userId)?.items.map(item => item.name).join(', ')}
                  </span>
                </td>
                <td className="py-2.5 text-[#786B63] dark:text-[#B8ABA3]">
                  {PARTICIPANT_STATUS_LABEL[p.status]}
                </td>
                <td className="py-2.5 text-right">{formatWon(p.foodAmount)}</td>
                <td className="py-2.5 text-right">{formatWon(p.deliveryFeeShare)}</td>
                <td className="py-2.5 text-right">{formatWon(p.platformFee)}</td>
                <td className="py-2.5 text-right font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                  {formatWon(p.finalCharged)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
