import {
  CancelReason,
  NotificationDraft,
  Order,
} from './types';
import {
  calculateSettlement,
  getActiveParticipants,
  getTotalFoodAmount,
} from './settlement';

export const LEADER_CANCEL_TRUST_PENALTY = -10;

export class DomainRuleError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'DomainRuleError';
    this.code = code;
  }
}

export interface FormationCheckResult {
  isValid: boolean;
  activeCount: number;
  totalFoodAmount: number;
  failureReason?: CancelReason;
  failureMessage?: string;
}

export interface OrderMutationResult {
  order: Order;
  notifications: NotificationDraft[];
  trustScoreUpdates: Array<{ userId: string; delta: number }>;
  refundedUsers: Array<{ userId: string; amount: number }>;
}

/**
 * 공동배달 성립 조건 검증:
 * - 공통: 활성 참여자 2명 이상
 * - 최소금액 채우기형 / 개별식사형: 총 음식값 >= minOrderAmount
 * - 음식 나눔형: 활성 참여자 >= targetParticipantCount
 */
export function checkFormationCriteria(order: Order): FormationCheckResult {
  const active = getActiveParticipants(order);
  const activeCount = active.length;
  const totalFoodAmount = getTotalFoodAmount(order, active);

  if (order.orderType === 'FOOD_SHARE') {
    if (activeCount < 2 || activeCount < order.targetParticipantCount) {
      return {
        isValid: false,
        activeCount,
        totalFoodAmount,
        failureReason: 'AUTO_CANCEL_TARGET_UNMET',
        failureMessage: `목표 인원(${order.targetParticipantCount}명) 미달로 음식 나눔 팟이 성립하지 않았습니다.`,
      };
    }
    return { isValid: true, activeCount, totalFoodAmount };
  }

  if (activeCount < 2) {
    return {
      isValid: false,
      activeCount,
      totalFoodAmount,
      failureReason: 'AUTO_CANCEL_CONDITION_UNMET',
      failureMessage: '참여자가 1명만 남아 공동배달이 자동 취소되었습니다.',
    };
  }

  if (totalFoodAmount < order.minOrderAmount) {
    return {
      isValid: false,
      activeCount,
      totalFoodAmount,
      failureReason: 'AUTO_CANCEL_CONDITION_UNMET',
      failureMessage: `최소주문금액(${order.minOrderAmount.toLocaleString()}원) 미달로 공동배달이 자동 취소되었습니다.`,
    };
  }

  return { isValid: true, activeCount, totalFoodAmount };
}

function buildAllRefundedOrder(
  order: Order,
  cancelReason: CancelReason,
  nowIso: string,
): { updatedOrder: Order; refundedUsers: Array<{ userId: string; amount: number }> } {
  const preBreakdown = calculateSettlement(order);
  const chargeMap = new Map(
    preBreakdown.participants.map((p) => [p.userId, p.initialPaid]),
  );
  const refundedUsers: Array<{ userId: string; amount: number }> = [];

  const updatedParticipants = order.participants.map((p) => {
    if (p.status === 'CANCELLED') {
      return p;
    }
    const refundAmount = chargeMap.get(p.userId) ?? 0;
    refundedUsers.push({ userId: p.userId, amount: refundAmount });
    return {
      ...p,
      status: 'CANCELLED' as const,
      cancelledAt: nowIso,
      refundAmount,
    };
  });

  return {
    updatedOrder: {
      ...order,
      status: 'CANCELLED',
      cancelReason,
      cancelledAt: nowIso,
      participants: updatedParticipants,
    },
    refundedUsers,
  };
}

/**
 * 참여자 개인 취소:
 * - RECRUITING: 100% 환불 + 남은 인원 기준 예상 분담 배달비 실시간 재계산 및 알림 (모집 유지)
 * - ORDER_CONFIRMED: 100% 환불 + 직후 성립 조건 미달 시 즉시 자동 취소·전원 100% 환불
 * - ORDERED: 1인 부분 취소 차단
 * - COOKING / ARRIVED_PICKUP 이후: 원칙적 환불 불가(0%)
 */
export function cancelByParticipant(
  order: Order,
  userId: string,
  now: Date,
): OrderMutationResult {
  const nowIso = now.toISOString();
  const participant = order.participants.find((p) => p.userId === userId);

  if (!participant || participant.status === 'CANCELLED') {
    throw new DomainRuleError('PARTICIPANT_NOT_ACTIVE', '취소할 수 있는 참여 내역이 없습니다.');
  }

  if (participant.isLeader) {
    throw new DomainRuleError('LEADER_USE_LEADER_CANCEL', '주도자는 대표자 취소 기능을 이용해야 합니다.');
  }

  if (order.status === 'ORDERED') {
    throw new DomainRuleError(
      'PARTIAL_CANCEL_BLOCKED_AFTER_ORDER',
      '음식점 주문 완료 후에는 1인 부분 취소가 불가합니다. 가게 취소 가능 시 주도자가 팟 전체 취소만 진행할 수 있습니다.',
    );
  }

  if (
    order.status === 'COOKING' ||
    order.status === 'ARRIVED_PICKUP' ||
    order.status === 'DISPUTE_HOLD' ||
    order.status === 'SETTLED' ||
    order.status === 'CANCELLED'
  ) {
    throw new DomainRuleError(
      'REFUND_NOT_ALLOWED',
      '조리 중 이후 단계에서는 원칙적으로 취소 및 환불이 불가합니다 (환불액 0원).',
    );
  }

  const beforeSettlement = calculateSettlement(order);
  const participantCharge =
    beforeSettlement.participants.find((p) => p.userId === userId)?.initialPaid ?? 0;

  const afterParticipantCancel: Order = {
    ...order,
    participants: order.participants.map((p) =>
      p.userId === userId
        ? {
            ...p,
            status: 'CANCELLED',
            cancelledAt: nowIso,
            refundAmount: participantCharge,
          }
        : p,
    ),
  };

  if (order.status === 'ORDER_CONFIRMED') {
    const check = checkFormationCriteria(afterParticipantCancel);
    if (!check.isValid && check.failureReason) {
      const { updatedOrder, refundedUsers } = buildAllRefundedOrder(
        afterParticipantCancel,
        check.failureReason,
        nowIso,
      );
      const allRefunds = [
        { userId, amount: participantCharge },
        ...refundedUsers,
      ];
      const allRecipients = updatedOrder.participants.map((p) => p.userId);
      return {
        order: updatedOrder,
        refundedUsers: allRefunds,
        trustScoreUpdates: [],
        notifications: [
          {
            type: 'CANCEL_REFUND',
            orderId: order.id,
            orderTitle: order.title,
            title: '공동배달 자동 취소 및 전원 100% 환불',
            message: `${participant.userName}님의 취소로 ${check.failureMessage} 전원 100% 환불되었습니다.`,
            recipientUserIds: allRecipients,
            createdAt: nowIso,
          },
        ],
      };
    }
  }

  const nextSettlement = calculateSettlement(afterParticipantCancel);
  const remainingRecipients = getActiveParticipants(afterParticipantCancel).map((p) => p.userId);
  const allRecipients = Array.from(new Set([...remainingRecipients, userId]));

  return {
    order: afterParticipantCancel,
    refundedUsers: [{ userId, amount: participantCharge }],
    trustScoreUpdates: [],
    notifications: [
      {
        type: 'CANCEL_REFUND',
        orderId: order.id,
        orderTitle: order.title,
        title: '참여자 취소 · 예상 분담 배달비 재계산',
        message: `${participant.userName}님이 취소하여 100% 환불(${participantCharge.toLocaleString()}원)되었습니다. 남은 ${nextSettlement.activeParticipantCount}명 기준 예상 분담 배달비는 ${nextSettlement.deliveryFeeShare.toLocaleString()}원입니다.`,
        recipientUserIds: allRecipients,
        createdAt: nowIso,
      },
    ],
  };
}

/**
 * 모집 마감 처리 (RECRUITING -> ORDER_CONFIRMED 또는 AUTO CANCELLED):
 * - 최소주문금액 미달 / 1명 남음 / 음식 나눔형 목표 인원 미달 시 자동 취소 및 전원 100% 환불
 */
export function closeRecruitment(order: Order, now: Date): OrderMutationResult {
  if (order.status !== 'RECRUITING') {
    throw new DomainRuleError('INVALID_STATUS_FOR_CLOSE', '모집 중인 주문만 마감할 수 있습니다.');
  }

  const nowIso = now.toISOString();
  const check = checkFormationCriteria(order);

  if (!check.isValid && check.failureReason) {
    const { updatedOrder, refundedUsers } = buildAllRefundedOrder(
      order,
      check.failureReason,
      nowIso,
    );
    return {
      order: updatedOrder,
      refundedUsers,
      trustScoreUpdates: [],
      notifications: [
        {
          type: 'CANCEL_REFUND',
          orderId: order.id,
          orderTitle: order.title,
          title: '모집 마감 · 공동배달 미성립 자동 취소',
          message: `${check.failureMessage} 참여자 전원에게 100% 환불되었습니다.`,
          recipientUserIds: updatedOrder.participants.map((p) => p.userId),
          createdAt: nowIso,
        },
      ],
    };
  }

  const confirmedOrder: Order = {
    ...order,
    status: 'ORDER_CONFIRMED',
    confirmedAt: nowIso,
  };
  const breakdown = calculateSettlement(confirmedOrder);
  const activeIds = getActiveParticipants(confirmedOrder).map((p) => p.userId);

  return {
    order: confirmedOrder,
    refundedUsers: [],
    trustScoreUpdates: [],
    notifications: [
      {
        type: 'ORDER_CONFIRMED',
        orderId: order.id,
        orderTitle: order.title,
        title: '공동배달 주문 확정',
        message: `${order.storeName} 팟이 ${breakdown.activeParticipantCount}명으로 확정되었습니다. 분담 배달비는 ${breakdown.deliveryFeeShare.toLocaleString()}원입니다.`,
        recipientUserIds: activeIds,
        createdAt: nowIso,
      },
    ],
  };
}

/**
 * 대표자(주도자) 취소:
 * - RECRUITING / ORDER_CONFIRMED: 전원 100% 환불 + 주도자 신뢰도 -10
 * - ORDERED: 가게 취소 가능(storeCancelAvailable !== false) 및 storeConfirmed=true일 때만 팟 전체 취소(전원 100% 환불)
 * - COOKING 이후: 차단
 */
export function cancelByLeader(
  order: Order,
  now: Date,
  options: { storeConfirmed?: boolean } = {},
): OrderMutationResult {
  const nowIso = now.toISOString();

  if (order.status === 'RECRUITING' || order.status === 'ORDER_CONFIRMED') {
    const { updatedOrder, refundedUsers } = buildAllRefundedOrder(
      order,
      'LEADER_CANCELLED',
      nowIso,
    );
    return {
      order: updatedOrder,
      refundedUsers,
      trustScoreUpdates: [{ userId: order.leaderId, delta: LEADER_CANCEL_TRUST_PENALTY }],
      notifications: [
        {
          type: 'CANCEL_REFUND',
          orderId: order.id,
          orderTitle: order.title,
          title: '주도자 주문 취소 · 전원 100% 환불',
          message: `주도자(${order.leaderName})가 팟을 취소하여 전원 100% 환불되었습니다.`,
          recipientUserIds: updatedOrder.participants.map((p) => p.userId),
          createdAt: nowIso,
        },
      ],
    };
  }

  if (order.status === 'ORDERED') {
    if (order.storeCancelAvailable === false || !options.storeConfirmed) {
      throw new DomainRuleError(
        'STORE_CANCEL_CONFIRM_REQUIRED',
        '음식점 주문 완료 후에는 가게 취소 가능 여부를 주도자가 확인한 경우에만 팟 전체 취소가 가능합니다.',
      );
    }

    const { updatedOrder, refundedUsers } = buildAllRefundedOrder(
      order,
      'STORE_CONFIRMED_POT_CANCEL',
      nowIso,
    );
    return {
      order: updatedOrder,
      refundedUsers,
      trustScoreUpdates: [],
      notifications: [
        {
          type: 'CANCEL_REFUND',
          orderId: order.id,
          orderTitle: order.title,
          title: '가게 확인 후 팟 전체 취소 · 전원 100% 환불',
          message: `${order.storeName} 주문 취소 확인이 완료되어 팟 전체 취소 및 전원 100% 환불 처리되었습니다.`,
          recipientUserIds: updatedOrder.participants.map((p) => p.userId),
          createdAt: nowIso,
        },
      ],
    };
  }

  throw new DomainRuleError(
    'LEADER_CANCEL_BLOCKED',
    '조리 중 이후 단계에서는 주문을 취소할 수 없습니다.',
  );
}

/**
 * 주도자 배달앱 실제 주문 완료 처리 (ORDER_CONFIRMED -> ORDERED)
 */
export function markOrderPlaced(
  order: Order,
  externalOrderNumber: string,
  now: Date,
): OrderMutationResult {
  if (order.status !== 'ORDER_CONFIRMED') {
    throw new DomainRuleError('INVALID_STATUS_FOR_ORDER', '주문 확정 상태에서만 주문 완료 처리가 가능합니다.');
  }

  const nowIso = now.toISOString();
  const updated: Order = {
    ...order,
    status: 'ORDERED',
    externalOrderNumber: externalOrderNumber.trim() || `BAEMIN-${order.id.slice(-4).toUpperCase()}`,
    orderedAt: nowIso,
  };

  return {
    order: updated,
    notifications: [],
    trustScoreUpdates: [],
    refundedUsers: [],
  };
}

/**
 * 조리 시작 처리 (ORDERED -> COOKING)
 */
export function startCooking(order: Order, now: Date): OrderMutationResult {
  if (order.status !== 'ORDERED') {
    throw new DomainRuleError('INVALID_STATUS_FOR_COOKING', '주문 완료 상태에서만 조리 중으로 전환할 수 있습니다.');
  }

  const nowIso = now.toISOString();
  const updated: Order = {
    ...order,
    status: 'COOKING',
    cookingStartedAt: nowIso,
  };

  return {
    order: updated,
    notifications: [],
    trustScoreUpdates: [],
    refundedUsers: [],
  };
}
