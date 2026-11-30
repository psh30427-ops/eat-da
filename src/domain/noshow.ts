import { NotificationDraft, Order } from './types';
import { calculateSettlement, getActiveParticipants } from './settlement';
import { DomainRuleError, OrderMutationResult } from './refund';

export const PICKUP_WINDOW_MINUTES = 15;
export const PICKUP_WINDOW_MS = PICKUP_WINDOW_MINUTES * 60 * 1000;
export const NO_SHOW_TRUST_PENALTY = -20;
export const DEADLINE_SOON_THRESHOLD_SECONDS = 180;

function generate4DigitCode(orderId: string, now: Date): string {
  let hash = now.getMinutes() * 73 + now.getSeconds() * 19;
  for (let i = 0; i < orderId.length; i += 1) {
    hash = (hash * 31 + orderId.charCodeAt(i)) % 9000;
  }
  return String(1000 + (Math.abs(hash) % 9000));
}

/**
 * 대표자 픽업존 도착 선언 (COOKING -> ARRIVED_PICKUP):
 * - 대표자 본인은 자동 PICKED_UP 처리
 * - 15분 수령 마감 타이머 시작
 * - QR 코드 payload + 4자리 인증코드 생성
 */
export function declarePickupArrival(
  order: Order,
  now: Date,
  codeOverride?: string,
): OrderMutationResult {
  if (order.status !== 'COOKING') {
    throw new DomainRuleError('INVALID_STATUS_FOR_ARRIVAL', '조리 중 상태에서만 픽업존 도착을 선언할 수 있습니다.');
  }

  const nowIso = now.toISOString();
  const deadlineIso = new Date(now.getTime() + PICKUP_WINDOW_MS).toISOString();
  const code4 = codeOverride && /^\d{4}$/.test(codeOverride)
    ? codeOverride
    : generate4DigitCode(order.id, now);
  const qrPayload = `eatda://pickup/${order.id}/${code4}`;

  const updatedParticipants = order.participants.map((p) => {
    if (p.status === 'CANCELLED') return p;
    if (p.isLeader) {
      return {
        ...p,
        status: 'PICKED_UP' as const,
        pickedUpAt: nowIso,
      };
    }
    return p;
  });

  const updatedOrder: Order = {
    ...order,
    status: 'ARRIVED_PICKUP',
    pickupVerification: {
      code4,
      qrPayload,
      arrivedAt: nowIso,
      deadlineAt: deadlineIso,
    },
    participants: updatedParticipants,
  };

  const waitingRecipients = updatedParticipants
    .filter((p) => p.status === 'JOINED' && !p.isLeader)
    .map((p) => p.userId);

  return {
    order: updatedOrder,
    trustScoreUpdates: [],
    refundedUsers: [],
    notifications: [
      {
        type: 'ARRIVED_PICKUP',
        orderId: order.id,
        orderTitle: order.title,
        title: '대표자 픽업존 도착 · 15분 수령 시작',
        message: `${order.leaderName}님이 픽업존에 도착했습니다. 15분 내에 QR 스캔 또는 4자리 인증코드(${code4})로 수령을 완료해 주세요.`,
        recipientUserIds: waitingRecipients,
        createdAt: nowIso,
      },
    ],
  };
}

/**
 * 참여자 수령 인증 (QR 스캔 시뮬레이션 또는 4자리 코드 입력 -> 즉시 PICKED_UP)
 */
export function verifyPickup(
  order: Order,
  userId: string,
  method: 'QR' | 'CODE',
  input: string,
  now: Date,
): OrderMutationResult {
  if (order.status !== 'ARRIVED_PICKUP' && order.status !== 'DISPUTE_HOLD') {
    throw new DomainRuleError('PICKUP_NOT_OPEN', '픽업 도착 상태에서만 수령 인증이 가능합니다.');
  }
  if (!order.pickupVerification) {
    throw new DomainRuleError('VERIFICATION_MISSING', '수령 인증 정보가 생성되지 않았습니다.');
  }

  const participant = order.participants.find((p) => p.userId === userId);
  if (!participant || participant.status === 'CANCELLED') {
    throw new DomainRuleError('PARTICIPANT_NOT_ACTIVE', '해당 주문의 활성 참여자가 아닙니다.');
  }
  if (participant.status === 'PICKED_UP') {
    throw new DomainRuleError('ALREADY_PICKED_UP', '이미 수령 완료 처리된 참여자입니다.');
  }
  if (participant.status === 'NO_SHOW') {
    throw new DomainRuleError('ALREADY_NO_SHOW', '이미 노쇼로 확정된 참여자입니다.');
  }

  const trimmed = input.trim();
  const isValid =
    method === 'QR'
      ? trimmed === order.pickupVerification.qrPayload || trimmed === order.pickupVerification.code4
      : trimmed === order.pickupVerification.code4;

  if (!isValid) {
    throw new DomainRuleError('INVALID_PICKUP_CODE', '인증코드 또는 QR 정보가 일치하지 않습니다.');
  }

  const nowIso = now.toISOString();
  const updatedOrder: Order = {
    ...order,
    participants: order.participants.map((p) =>
      p.userId === userId
        ? {
            ...p,
            status: 'PICKED_UP',
            pickedUpAt: nowIso,
          }
        : p,
    ),
  };

  return {
    order: updatedOrder,
    notifications: [],
    trustScoreUpdates: [],
    refundedUsers: [],
  };
}

/**
 * 수령 마감까지 남은 초(seconds) 반환 (0 이하면 마감 경과)
 */
export function getPickupRemainingSeconds(order: Order, now: Date): number {
  if (!order.pickupVerification) return 0;
  const diffMs = new Date(order.pickupVerification.deadlineAt).getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / 1000));
}

export function isPickupDeadlineExpired(order: Order, now: Date): boolean {
  if (!order.pickupVerification) return false;
  return now.getTime() >= new Date(order.pickupVerification.deadlineAt).getTime();
}

export function isPickupDeadlineSoon(order: Order, now: Date): boolean {
  if (order.status !== 'ARRIVED_PICKUP' || !order.pickupVerification) return false;
  const remaining = getPickupRemainingSeconds(order, now);
  return remaining > 0 && remaining <= DEADLINE_SOON_THRESHOLD_SECONDS;
}

export function canConfirmNoShow(order: Order, targetUserId: string, now: Date): boolean {
  if (order.status !== 'ARRIVED_PICKUP' && order.status !== 'DISPUTE_HOLD') {
    return false;
  }
  if (!isPickupDeadlineExpired(order, now)) {
    return false;
  }
  const target = order.participants.find((p) => p.userId === targetUserId);
  return Boolean(target && !target.isLeader && target.status === 'JOINED');
}

/**
 * 15분 경과 미수령자 노쇼 확정 (대표자 수동 실행):
 * - 환불 0원
 * - 음식 타 참여자 귀속
 * - 신뢰도 -20
 */
export function confirmNoShow(
  order: Order,
  targetUserId: string,
  leaderId: string,
  now: Date,
): OrderMutationResult {
  if (order.leaderId !== leaderId) {
    throw new DomainRuleError('ONLY_LEADER_CAN_CONFIRM_NOSHOW', '대표자만 노쇼를 최종 확정할 수 있습니다.');
  }
  if (order.status !== 'ARRIVED_PICKUP' && order.status !== 'DISPUTE_HOLD') {
    throw new DomainRuleError('INVALID_STATUS_FOR_NOSHOW', '픽업 도착 상태에서만 노쇼를 확정할 수 있습니다.');
  }
  if (!isPickupDeadlineExpired(order, now)) {
    throw new DomainRuleError(
      'PICKUP_WINDOW_NOT_EXPIRED',
      '수령 마감 15분이 경과한 후에만 노쇼를 확정할 수 있습니다.',
    );
  }

  const target = order.participants.find((p) => p.userId === targetUserId);
  if (!target || target.status !== 'JOINED' || target.isLeader) {
    throw new DomainRuleError('INVALID_NOSHOW_TARGET', '노쇼 확정 가능한 미수령 참여자가 아닙니다.');
  }

  const nowIso = now.toISOString();
  const updatedOrder: Order = {
    ...order,
    participants: order.participants.map((p) =>
      p.userId === targetUserId
        ? {
            ...p,
            status: 'NO_SHOW',
            noShowConfirmedAt: nowIso,
            refundAmount: 0,
            foodReassignedToOthers: true,
          }
        : p,
    ),
  };

  const activeIds = getActiveParticipants(updatedOrder).map((p) => p.userId);

  const notifications: NotificationDraft[] = [
    {
      type: 'CANCEL_REFUND',
      orderId: order.id,
      orderTitle: order.title,
      title: '15분 초과 노쇼 확정 안내',
      message: `${target.userName}님이 수령 마감 15분 초과로 노쇼 확정되었습니다. 환불액은 0원이며 음식은 현장의 타 참여자에게 귀속됩니다 (신뢰도 -20).`,
      recipientUserIds: activeIds,
      createdAt: nowIso,
    },
  ];

  return {
    order: updatedOrder,
    notifications,
    trustScoreUpdates: [{ userId: targetUserId, delta: NO_SHOW_TRUST_PENALTY }],
    refundedUsers: [],
  };
}

/**
 * 정산 가능 여부 확인:
 * - 상태가 ARRIVED_PICKUP이어야 함 (DISPUTE_HOLD 불가)
 * - 미해결(OPEN) 분쟁이 0건이어야 함
 * - 모든 활성 참여자가 PICKED_UP 또는 NO_SHOW로 종결되어야 함
 */
export function canSettleOrder(order: Order): { allowed: boolean; reason?: string } {
  if (order.status === 'DISPUTE_HOLD') {
    return { allowed: false, reason: '오주문/누락 분쟁이 해결될 때까지 정산이 보류됩니다.' };
  }
  if (order.status !== 'ARRIVED_PICKUP') {
    return { allowed: false, reason: '픽업존 도착 상태에서만 정산을 완료할 수 있습니다.' };
  }
  const hasOpenIssue = order.issues.some((i) => i.status === 'OPEN');
  if (hasOpenIssue) {
    return { allowed: false, reason: '미해결 주문 이슈가 있어 정산을 완료할 수 없습니다.' };
  }
  const active = getActiveParticipants(order);
  const allClosed = active.every((p) => p.status === 'PICKED_UP' || p.status === 'NO_SHOW');
  if (!allClosed) {
    return {
      allowed: false,
      reason: '모든 참여자가 수령 완료 또는 노쇼 확정으로 종결되어야 정산할 수 있습니다.',
    };
  }
  return { allowed: true };
}

/**
 * 최종 정산 완료 (ARRIVED_PICKUP -> SETTLED)
 */
export function settleOrder(order: Order, now: Date): OrderMutationResult {
  const check = canSettleOrder(order);
  if (!check.allowed) {
    throw new DomainRuleError('SETTLEMENT_BLOCKED', check.reason ?? '정산할 수 없는 상태입니다.');
  }

  const nowIso = now.toISOString();
  const breakdown = calculateSettlement(order, nowIso);
  const settledOrder: Order = {
    ...order,
    status: 'SETTLED',
    settledAt: nowIso,
    settlement: breakdown,
  };

  const activeIds = getActiveParticipants(settledOrder).map((p) => p.userId);

  return {
    order: settledOrder,
    trustScoreUpdates: [],
    refundedUsers: [],
    notifications: [
      {
        type: 'SETTLED',
        orderId: order.id,
        orderTitle: order.title,
        title: '공동배달 정산 완료',
        message: `${order.storeName} 주문 정산이 완료되었습니다. 대표자 최종 정산금은 ${breakdown.leaderNetPayout.toLocaleString()}원입니다.`,
        recipientUserIds: activeIds,
        createdAt: nowIso,
      },
    ],
  };
}
