'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { IssueType, Order } from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import { formatWon } from '@/features/orders/utils/orderLabels';

export function IssueDisputePanel({ order }: { order: Order }) {
  const { currentUserId, actions } = useEatda();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [issueType, setIssueType] = useState<IssueType>('WRONG_MENU');
  const [description, setDescription] = useState('');
  const [missingAmount, setMissingAmount] = useState('2000');

  const isLeader = order.leaderId === currentUserId;
  const myParticipant = order.participants.find((p) => p.userId === currentUserId);
  const canReport =
    !isLeader &&
    Boolean(myParticipant && myParticipant.status !== 'CANCELLED') &&
    (order.status === 'ARRIVED_PICKUP' || order.status === 'DISPUTE_HOLD');

  if (order.issues.length === 0 && !canReport) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMissing =
      issueType === 'MISSING_ITEM' ? Number(missingAmount.replace(/\D/g, '')) : undefined;
    const res = await actions.reportOrderIssue(order.id, issueType, description, parsedMissing);
    if (res) {
      setIsFormOpen(false);
      setDescription('');
    }
  };

  return (
    <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              주문 확인 · 오주문/누락 문의
            </h2>
            <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
              메뉴가 다르거나 일부 누락된 경우 바로 접수할 수 있습니다
            </p>
          </div>
        </div>

        {canReport && (
          <button
            type="button"
            onClick={() => setIsFormOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{isFormOpen ? '작성 닫기' : '오주문 · 누락 신고'}</span>
          </button>
        )}
      </div>

      {isFormOpen && canReport && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIssueType('WRONG_MENU')}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                issueType === 'WRONG_MENU'
                  ? 'border-[#FF6B35] bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]'
                  : 'border-[#F3E8DF] bg-white text-[#786B63] dark:border-[#2F2925] dark:bg-[#1E1A17] dark:text-[#B8ABA3]'
              }`}
            >
              메뉴 오주문 (다른 메뉴)
            </button>
            <button
              type="button"
              onClick={() => setIssueType('MISSING_ITEM')}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                issueType === 'MISSING_ITEM'
                  ? 'border-[#FF6B35] bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]'
                  : 'border-[#F3E8DF] bg-white text-[#786B63] dark:border-[#2F2925] dark:bg-[#1E1A17] dark:text-[#B8ABA3]'
              }`}
            >
              가게 일부 누락
            </button>
          </div>

          {issueType === 'MISSING_ITEM' && (
            <div>
              <label className="block text-xs font-semibold text-[#5C514A] dark:text-[#C9BCB4]">
                누락된 메뉴 금액 (원)
              </label>
              <input
                type="number"
                min={100}
                step={100}
                value={missingAmount}
                onChange={(e) => setMissingAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-sm text-[#1F1A17] outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#FAF5F0]"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#5C514A] dark:text-[#C9BCB4]">
              상세 내용
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="예: 딥치즈버거 세트 대신 다른 버거가 왔어요."
              className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-sm text-[#1F1A17] outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#FAF5F0]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
            >
              신고 접수 및 확인 요청
            </button>
          </div>
        </form>
      )}

      {order.issues.length > 0 && (
        <div className="mt-4 space-y-3">
          {order.issues.map((issue) => (
            <div
              key={issue.id}
              className="rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      issue.status === 'OPEN'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {issue.status === 'OPEN' ? '확인 대기 (정산 보류)' : '처리 완료'}
                  </span>
                  <span className="text-xs font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                    {issue.reporterName} ·{' '}
                    {issue.type === 'WRONG_MENU' ? '메뉴 오주문' : '일부 누락'}
                  </span>
                </div>

                {issue.refundAmount > 0 && (
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    환불 {formatWon(issue.refundAmount)}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs text-[#5C514A] dark:text-[#C9BCB4]">
                {issue.description}
              </p>

              {issue.resolutionNote && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {issue.resolutionNote}
                </p>
              )}

              {isLeader && issue.status === 'OPEN' && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-[#F3E8DF] pt-3 dark:border-[#2F2925]">
                  {issue.type === 'WRONG_MENU' ? (
                    <button
                      type="button"
                      onClick={() =>
                        void actions.resolveOrderIssue(order.id, issue.id, 'ADMIT_WRONG_MENU')
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B35] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E85B28]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      오주문 인정 · 전액 환불
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void actions.resolveOrderIssue(
                          order.id,
                          issue.id,
                          'CONFIRM_MISSING_ITEM',
                          { missingAmount: issue.missingAmount },
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-[#FF6B35] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E85B28]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      누락 확인 · {formatWon(issue.missingAmount ?? 0)} 부분 환불
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void actions.resolveOrderIssue(order.id, issue.id, 'REJECT')
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#F3E8DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C514A] hover:bg-orange-50 dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#C9BCB4]"
                  >
                    <X className="h-3.5 w-3.5" />
                    정상 주문 확인 (반려)
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
