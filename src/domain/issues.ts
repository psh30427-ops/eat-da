import {
  IssueType,
  Order,
  OrderIssue,
} from './types';
import {
  calculateSettlement,
  getActiveParticipants,
} from './settlement';
import { DomainRuleError, OrderMutationResult } from './refund';

export type IssueResolutionAction =
  | 'ADMIT_WRONG_MENU'
  | 'CONFIRM_MISSING_ITEM'
  | 'REJECT';

/**
 * 배달 지연 알림 (COOKING 상태에서 실시간 알림만 발송, 정산 보류 안 함)
 */
export function reportDeliveryDelay(
  order: Order,
  delayMinutes: number,
  note: string,
  now: Date,
): OrderMutationResult {
  if (order.status !== 'COOKING') {
    throw new DomainRuleError('DELAY_ONLY_IN_COOKING', '조리 중 상태에서만 배달 지연을 알릴 수 있습니다.');
  }
  if (!Number.isFinite(delayMinutes) || delayMinutes <= 0) {
    throw new DomainRuleError('INVALID_DELAY_MINUTES', '지연 시간은 1분 이상이어야 합니다.');
  }

  const nowIso = now.toISOString();
  const cleanNote = note.trim() || '가게 조리 및 배달 상황으로 도착이 다소 지연되고 있습니다.';
  const updatedOrder: Order = {
    ...order,
    deliveryDelayMinutes: (order.deliveryDelayMinutes ?? 0) + delayMinutes,
    deliveryDelayNote: cleanNote,
  };

  const activeIds = getActiveParticipants(updatedOrder).map((p) => p.userId);

  return {
    order: updatedOrder,
    trustScoreUpdates: [],
    refundedUsers: [],
    notifications: [
      {
        type: 'DELIVERY_DELAY',
        orderId: order.id,
        orderTitle: order.title,
        title: `배달 지연 안내 (+${delayMinutes}분)`,
        message: `${order.storeName} 배달이 약 ${delayMinutes}분 지연될 예정입니다. (${cleanNote})`,
        recipientUserIds: activeIds,
        createdAt: nowIso,
      },
    ],
  };
}

/**
 * 오주문 / 일부 누락 신고 (ARRIVED_PICKUP에서 접수 -> DISPUTE_HOLD 전환 및 정산 보류)
 */
export function reportOrderIssue(
  order: Order,
  reporterId: string,
  type: IssueType,
  description: string,
  missingAmount: number | undefined,
  now: Date,
): OrderMutationResult {
  if (order.status !== 'ARRIVED_PICKUP' && order.status !== 'DISPUTE_HOLD') {
    throw new DomainRuleError('ISSUE_ONLY_IN_ARRIVED', '픽업존 도착 이후에만 오주문/누락 신고가 가능합니다.');
  }

  const reporter = order.participants.find((p) => p.userId === reporterId);
  if (!reporter || reporter.status === 'CANCELLED') {
    throw new DomainRuleError('REPORTER_NOT_ACTIVE', '활성 참여자만 주문 이슈를 신고할 수 있습니다.');
  }
  if (reporter.isLeader) {
    throw new DomainRuleError('LEADER_CANNOT_REPORT_SELF', '참여자가 오주문 또는 누락을 신고할 수 있습니다.');
  }

  const breakdown = calculateSettlement(order);
  const reporterSettlement = breakdown.participants.find((p) => p.userId === reporterId);
  const maxFood = reporterSettlement?.foodAmount ?? reporter.menuSubtotal;

  if (type === 'MISSING_ITEM') {
    if (typeof missingAmount !== 'number' || missingAmount <= 0 || missingAmount > maxFood) {
      throw new DomainRuleError(
        'INVALID_MISSING_AMOUNT',
        `누락 금액은 1원 이상 ${maxFood.toLocaleString()}원 이하로 입력해야 합니다.`,
      );
    }
  }

  const nowIso = now.toISOString();
  const issue: OrderIssue = {
    id: `issue-${order.id}-${order.issues.length + 1}-${now.getTime()}`,
    orderId: order.id,
    reporterId,
    reporterName: reporter.userName,
    type,
    status: 'OPEN',
    description: description.trim() || (type === 'WRONG_MENU' ? '주문한 메뉴와 다른 음식이 도착했습니다.' : '일부 메뉴가 누락되었습니다.'),
    missingAmount: type === 'MISSING_ITEM' ? missingAmount : undefined,
    refundAmount: 0,
    leaderDeduction: 0,
    platformFeeRefund: 0,
    createdAt: nowIso,
  };

  const updatedOrder: Order = {
    ...order,
    status: 'DISPUTE_HOLD',
    issues: [...order.issues, issue],
  };

  const activeIds = getActiveParticipants(updatedOrder).map((p) => p.userId);
  const label = type === 'WRONG_MENU' ? '대표자 오주문 의심' : '가게 일부 누락';

  return {
    order: updatedOrder,
    trustScoreUpdates: [],
    refundedUsers: [],
    notifications: [
      {
        type: 'ORDER_ISSUE',
        orderId: order.id,
        orderTitle: order.title,
        title: `주문 이슈 접수 · 정산 보류 (${label})`,
        message: `${reporter.userName}님이 ${label}을 신고하여 정산이 일시 보류되었습니다.`,
        recipientUserIds: activeIds,
        createdAt: nowIso,
      },
    ],
  };
}

/**
 * 대표자 분쟁 해결 처리:
 * - ADMIT_WRONG_MENU: 해당 참여자 결제액 전액(메뉴+분담배달비+이용료300원) 환불 (메뉴+분담배달비=주도자 정산액 차감, 300원=플랫폼 환불)
 * - CONFIRM_MISSING_ITEM: 누락 금액만큼 부분 환불 및 주도자 정산액 차감
 * - REJECT: 반려
 * - 미해결 OPEN 이슈 0건이 되면 ARRIVED_PICKUP으로 복귀해 정산 재개
 */
export function resolveOrderIssue(
  order: Order,
  issueId: string,
  action: IssueResolutionAction,
  params: { actorId: string; missingAmount?: number; resolutionNote?: string },
  now: Date,
): OrderMutationResult {
  if (order.leaderId !== params.actorId) {
    throw new DomainRuleError('ONLY_LEADER_CAN_RESOLVE', '대표자만 분쟁을 처리할 수 있습니다.');
  }

  const targetIssue = order.issues.find((i) => i.id === issueId);
  if (!targetIssue) {
    throw new DomainRuleError('ISSUE_NOT_FOUND', '해당 주문 이슈를 찾을 수 없습니다.');
  }
  if (targetIssue.status !== 'OPEN') {
    throw new DomainRuleError('ISSUE_ALREADY_RESOLVED', '이미 처리 완료된 이슈입니다.');
  }

  const preBreakdown = calculateSettlement(order);
  const reporterCharge = preBreakdown.participants.find(
    (p) => p.userId === targetIssue.reporterId,
  );
  if (!reporterCharge) {
    throw new DomainRuleError('REPORTER_SETTLEMENT_NOT_FOUND', '신고자 정산 정보를 찾을 수 없습니다.');
  }

  const nowIso = now.toISOString();
  let updatedIssue: OrderIssue;
  const refundedUsers: Array<{ userId: string; amount: number }> = [];
  let notificationMessage = '';

  if (action === 'ADMIT_WRONG_MENU') {
    const leaderDeduction = reporterCharge.foodAmount + reporterCharge.deliveryFeeShare;
    const platformFeeRefund = reporterCharge.platformFee;
    const totalRefund = leaderDeduction + platformFeeRefund;

    updatedIssue = {
      ...targetIssue,
      status: 'RESOLVED_LEADER_FAULT',
      refundAmount: totalRefund,
      leaderDeduction,
      platformFeeRefund,
      resolvedAt: nowIso,
      resolutionNote: params.resolutionNote?.trim() || '대표자 오주문 인정 · 전액 환불 처리',
    };
    refundedUsers.push({ userId: targetIssue.reporterId, amount: totalRefund });
    notificationMessage = `대표자가 오주문을 인정하여 ${targetIssue.reporterName}님에게 전액 ${totalRefund.toLocaleString()}원이 환불되었습니다.`;
  } else if (action === 'CONFIRM_MISSING_ITEM') {
    const missing = params.missingAmount ?? targetIssue.missingAmount ?? 0;
    if (missing <= 0 || missing > reporterCharge.foodAmount) {
      throw new DomainRuleError(
        'INVALID_MISSING_AMOUNT',
        `부분 환불 금액은 1원 이상 ${reporterCharge.foodAmount.toLocaleString()}원 이하여야 합니다.`,
      );
    }

    updatedIssue = {
      ...targetIssue,
      status: 'RESOLVED_STORE_MISSING',
      missingAmount: missing,
      refundAmount: missing,
      leaderDeduction: missing,
      platformFeeRefund: 0,
      resolvedAt: nowIso,
      resolutionNote: params.resolutionNote?.trim() || `가게 일부 누락 확인 · ${missing.toLocaleString()}원 부분 환불`,
    };
    refundedUsers.push({ userId: targetIssue.reporterId, amount: missing });
    notificationMessage = `가게 일부 누락이 확인되어 ${targetIssue.reporterName}님에게 ${missing.toLocaleString()}원이 부분 환불되었습니다.`;
  } else {
    updatedIssue = {
      ...targetIssue,
      status: 'REJECTED',
      refundAmount: 0,
      leaderDeduction: 0,
      platformFeeRefund: 0,
      resolvedAt: nowIso,
      resolutionNote: params.resolutionNote?.trim() || '확인 결과 정상 주문으로 처리됨',
    };
    notificationMessage = `${targetIssue.reporterName}님의 주문 이슈가 확인 후 정상 주문으로 처리되었습니다.`;
  }

  const nextIssues = order.issues.map((i) => (i.id === issueId ? updatedIssue : i));
  const hasRemainingOpen = nextIssues.some((i) => i.status === 'OPEN');

  const updatedOrder: Order = {
    ...order,
    status: hasRemainingOpen ? 'DISPUTE_HOLD' : 'ARRIVED_PICKUP',
    issues: nextIssues,
  };

  const activeIds = getActiveParticipants(updatedOrder).map((p) => p.userId);

  return {
    order: updatedOrder,
    refundedUsers,
    trustScoreUpdates: [],
    notifications: [
      {
        type: 'ORDER_ISSUE',
        orderId: order.id,
        orderTitle: order.title,
        title: hasRemainingOpen ? '주문 이슈 1건 처리 완료' : '분쟁 해결 완료 · 정산 재개',
        message: notificationMessage,
        recipientUserIds: activeIds,
        createdAt: nowIso,
      },
    ],
  };
}
