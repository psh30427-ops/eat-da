import { SOCIAL_MANAGEMENT_PICKUP } from "@/domain/potPolicy"
import { OrderStatus, OrderType, ParticipantStatus, PickupZoneId } from '@/domain';

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  MIN_ORDER: '최소금액 채우기형',
  INDIVIDUAL: '개별식사형',
  FOOD_SHARE: '음식 나눔형',
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  RECRUITING: '모집 중',
  ORDER_CONFIRMED: '주문 확정',
  ORDERED: '주문 완료',
  COOKING: '조리 · 배달 중',
  ARRIVED_PICKUP: '픽업존 도착',
  DISPUTE_HOLD: '이슈 확인 · 정산 보류',
  SETTLED: '정산 완료',
  CANCELLED: '주문 취소',
};

export const ORDER_STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  RECRUITING: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  ORDER_CONFIRMED: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  ORDERED: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  COOKING: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
  ARRIVED_PICKUP: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  DISPUTE_HOLD: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  SETTLED: 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  CANCELLED: 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400',
};

export const PARTICIPANT_STATUS_LABEL: Record<ParticipantStatus, string> = {
  JOINED: '수령 대기',
  PICKED_UP: '수령 완료',
  NO_SHOW: '노쇼 확정',
  CANCELLED: '참여 취소',
};

export const PICKUP_ZONE_SHORT_LABEL: Record<PickupZoneId, string> = {
  CLC_FRONT: 'CLC 앞',
  DORM_1: '기숙사 1관',
  DORM_2: '기숙사 2관',
  ILSUNG_LIBRARY: '일송기념도서관',
  CHANGUI_HALL: SOCIAL_MANAGEMENT_PICKUP,
  STUDENT_UNION: '학생회관',
};

export function formatWon(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTimeKR(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('ko-KR', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
