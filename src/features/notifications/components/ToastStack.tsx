'use client';

import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Info,
  X,
} from 'lucide-react';
import { useEatda, ToastItem } from '@/features/orders/context/EatdaProvider';

function getToastAccent(type: ToastItem['type']) {
  switch (type) {
    case 'SETTLED':
    case 'ORDER_CONFIRMED':
      return {
        border: 'border-emerald-200 dark:border-emerald-800/60',
        icon: <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />,
      };
    case 'PARTICIPANT_JOINED':
      return {
        border: 'border-orange-200 dark:border-orange-800/60',
        icon: <Bell className="h-5 w-5 text-[#FF6B35] shrink-0" />,
      };
    case 'ERROR':
    case 'ORDER_ISSUE':
    case 'CANCEL_REFUND':
      return {
        border: 'border-rose-200 dark:border-rose-800/60',
        icon: <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />,
      };
    case 'PICKUP_DEADLINE_SOON':
    case 'DELIVERY_DELAY':
      return {
        border: 'border-amber-200 dark:border-amber-800/60',
        icon: <Clock className="h-5 w-5 text-amber-500 shrink-0" />,
      };
    case 'ARRIVED_PICKUP':
      return {
        border: 'border-orange-200 dark:border-orange-800/60',
        icon: <Bell className="h-5 w-5 text-[#FF6B35] shrink-0" />,
      };
    default:
      return {
        border: 'border-[#F3E8DF] dark:border-[#2F2925]',
        icon: <Info className="h-5 w-5 text-[#FF6B35] shrink-0" />,
      };
  }
}

export function ToastStack() {
  const { toasts, dismissToast } = useEatda();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 md:bottom-6">
      {toasts.map((toast) => {
        const accent = getToastAccent(toast.type);
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-2xl border bg-white/95 p-4 shadow-lg backdrop-blur-md transition-all dark:bg-[#1E1A17]/95 ${accent.border}`}
          >
            {accent.icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#1F1A17] dark:text-[#FAF5F0]">
                {toast.title}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#786B63] dark:text-[#B8ABA3]">
                {toast.message}
              </p>
              {toast.orderId && (
                <Link
                  to={`/orders/${toast.orderId}`}
                  onClick={() => dismissToast(toast.id)}
                  className="mt-1.5 inline-block text-xs font-semibold text-[#FF6B35] hover:underline"
                >
                  주문 상세 보기 →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="토스트 닫기"
              className="rounded-lg p-1 text-[#786B63] hover:bg-orange-50 dark:text-[#A3958D] dark:hover:bg-[#2A2420]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
