'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  KeyRound,
  QrCode,
  UserX,
} from 'lucide-react';
import {
  canConfirmNoShow,
  getPickupRemainingSeconds,
  isPickupDeadlineExpired,
  Order,
} from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import {
  formatCountdown,
  PARTICIPANT_STATUS_LABEL,
} from '@/features/orders/utils/orderLabels';

export function PickupVerificationPanel({ order }: { order: Order }) {
  const { currentUserId, virtualNow, actions } = useEatda();
  const [codeInput, setCodeInput] = useState('');

  if (!order.pickupVerification) return null;
  if (
    order.status !== 'ARRIVED_PICKUP' &&
    order.status !== 'DISPUTE_HOLD' &&
    order.status !== 'SETTLED'
  ) {
    return null;
  }

  const isLeader = order.leaderId === currentUserId;
  const myParticipant = order.participants.find((p) => p.userId === currentUserId);
  const remainingSec = getPickupRemainingSeconds(order, virtualNow);
  const expired = isPickupDeadlineExpired(order, virtualNow);
  const verification = order.pickupVerification;

  const activeParticipants = order.participants.filter((p) => p.status !== 'CANCELLED');

  return (
    <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <QrCode className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              픽업존 수령 인증
            </h2>
            <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
              도착 후 15분 내에 QR 또는 4자리 코드로 수령을 확인합니다
            </p>
          </div>
        </div>

        {order.status !== 'SETTLED' && (
          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
              expired
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                : remainingSec <= 180
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {expired ? '수령 마감 시간 경과 (15분 초과)' : `남은 시간 ${formatCountdown(remainingSec)}`}
            </span>
          </div>
        )}
      </div>

      {/* Leader View: QR + 4-digit code + Participant pickup status & No-Show button */}
      {isLeader && (
        <div className="mt-5 grid gap-5 md:grid-cols-[220px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]">
            <div className="rounded-xl bg-white p-2.5 shadow-xs">
              <QRCodeSVG value={verification.qrPayload} size={136} />
            </div>
            <p className="mt-3 text-[11px] font-semibold text-[#786B63] dark:text-[#B8ABA3]">
              수령 인증코드
            </p>
            <p className="mt-0.5 text-2xl font-black tracking-[0.22em] text-[#FF6B35]">
              {verification.code4}
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#786B63] dark:text-[#B8ABA3]">
              참여자 수령 현황
            </h3>
            <div className="space-y-2">
              {activeParticipants.map((p) => {
                const allowNoShow = canConfirmNoShow(order, p.userId, virtualNow);
                return (
                  <div
                    key={p.userId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] px-4 py-3 dark:border-[#2F2925] dark:bg-[#161311]"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                        {p.userName}
                      </span>
                      {p.isLeader && (
                        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#FF6B35] dark:bg-[#2B201A]">
                          대표자
                        </span>
                      )}
                      <span className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                        {p.items.map((i) => i.name).join(', ') || '메뉴'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {p.status === 'PICKED_UP' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {PARTICIPANT_STATUS_LABEL[p.status]}
                        </span>
                      )}
                      {p.status === 'NO_SHOW' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          <UserX className="h-3.5 w-3.5" />
                          {PARTICIPANT_STATUS_LABEL[p.status]}
                        </span>
                      )}
                      {p.status === 'JOINED' && (
                        <>
                          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            {PARTICIPANT_STATUS_LABEL[p.status]}
                          </span>
                          {allowNoShow && (
                            <button
                              type="button"
                              onClick={() => void actions.confirmNoShow(order.id, p.userId)}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700"
                            >
                              <UserX className="h-3.5 w-3.5" />
                              노쇼 확정
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Participant View */}
      {!isLeader && myParticipant && (
        <div className="mt-4">
          {myParticipant.status === 'PICKED_UP' ? (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  음식 수령이 완료되었습니다
                </p>
                <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80">
                  다른 참여자의 수령이 모두 마무리되면 정산이 완료됩니다.
                </p>
              </div>
            </div>
          ) : myParticipant.status === 'NO_SHOW' ? (
            <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-900/50 dark:bg-rose-950/30">
              <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-rose-800 dark:text-rose-300">
                  15분 미수령으로 노쇼 확정되었습니다
                </p>
                <p className="text-xs text-rose-700/80 dark:text-rose-400/80">
                  환불액은 0원이며 음식은 현장의 다른 참여자에게 귀속되었습니다.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  void actions.verifyPickup(order.id, 'QR', verification.qrPayload)
                }
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#FF6B35] px-4 py-3.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#E85B28]"
              >
                <QrCode className="h-4 w-4" />
                <span>QR 스캔 시뮬레이션</span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void actions.verifyPickup(order.id, 'CODE', codeInput);
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8077]" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="4자리 코드 입력"
                    className="w-full rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] py-3 pl-9 pr-3 text-sm font-bold tracking-widest text-[#1F1A17] outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#FAF5F0]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={codeInput.length !== 4}
                  className="shrink-0 rounded-2xl bg-[#1F1A17] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#362E29] disabled:opacity-40 dark:bg-[#FF8A5B]"
                >
                  인증
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
