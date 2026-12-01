'use client';

import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Receipt,
  UserPlus,
  X,
} from 'lucide-react';
import { NotificationType } from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import { formatDateTimeKR } from '@/features/orders/utils/orderLabels';

function NotificationIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case 'ORDER_CONFIRMED':
      return <CheckCircle2 className="h-4 w-4 text-orange-500" />;
    case 'PARTICIPANT_JOINED':
      return <UserPlus className="h-4 w-4 text-[#FF6B35]" />;
    case 'ARRIVED_PICKUP':
      return <MapPin className="h-4 w-4 text-emerald-500" />;
    case 'PICKUP_DEADLINE_SOON':
    case 'DELIVERY_DELAY':
      return <Clock className="h-4 w-4 text-amber-500" />;
    case 'CANCEL_REFUND':
    case 'ORDER_ISSUE':
      return <AlertTriangle className="h-4 w-4 text-rose-500" />;
    case 'SETTLED':
      return <Receipt className="h-4 w-4 text-[#FF6B35]" />;
  }
}

export function NotificationDrawer() {
  const {
    notifications,
    currentUserId,
    isNotificationOpen,
    setIsNotificationOpen,
    markNotificationRead,
    markAllNotificationsRead,
    unreadCount,
  } = useEatda();

  if (!isNotificationOpen) return null;

  const myNotifications = currentUserId
    ? notifications.filter((n) => n.recipientUserIds.includes(currentUserId))
    : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
      <div
        className="absolute inset-0"
        onClick={() => setIsNotificationOpen(false)}
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#F3E8DF] bg-[#FFFBF7] shadow-2xl dark:border-[#2F2925] dark:bg-[#131110]">
        <div className="flex items-center justify-between border-b border-[#F3E8DF] bg-white px-5 py-4 dark:border-[#2F2925] dark:bg-[#1E1A17]">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#FF6B35]" />
            <h2 className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
              알림함
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#FF6B35] px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#FF6B35] hover:bg-orange-50 dark:hover:bg-[#2A2420]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                모두 읽음
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsNotificationOpen(false)}
              aria-label="알림함 닫기"
              className="rounded-lg p-1.5 text-[#786B63] hover:bg-orange-50 dark:text-[#B8ABA3] dark:hover:bg-[#2A2420]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {myNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Bell className="h-10 w-10 text-[#D4C5BA] dark:text-[#3D3530]" />
              <p className="mt-3 text-sm font-medium text-[#786B63] dark:text-[#B8ABA3]">
                아직 도착한 알림이 없습니다.
              </p>
            </div>
          ) : (
            myNotifications.map((item) => {
              const isRead = currentUserId ? item.readByUserIds.includes(currentUserId) : true;
              return (
                <Link
                  key={item.id}
                  to={`/orders/${item.orderId}`}
                  onClick={() => {
                    if (!isRead) void markNotificationRead(item.id);
                    setIsNotificationOpen(false);
                  }}
                  className={`block rounded-2xl border p-4 transition-colors ${
                    isRead
                      ? 'border-[#F3E8DF] bg-white/70 dark:border-[#2F2925] dark:bg-[#1E1A17]/60'
                      : 'border-[#FF8A5B]/50 bg-orange-50/70 dark:border-[#FF7A45]/40 dark:bg-[#261D18]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-xs dark:bg-[#2A2420]">
                        <NotificationIcon type={item.type} />
                      </span>
                      <span className="text-xs font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                        {item.title}
                      </span>
                    </div>
                    {!isRead && (
                      <span className="mt-1 h-2 w-2 rounded-full bg-[#FF6B35]" />
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C514A] dark:text-[#C9BCB4]">
                    {item.message}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#8E8077] dark:text-[#8E8077]">
                    <span className="truncate font-medium">{item.orderTitle}</span>
                    <span className="shrink-0">{formatDateTimeKR(item.createdAt)}</span>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
