import {
  Order,
  OrderParticipant,
  ParticipantSettlement,
  SettlementBreakdown,
} from './types';

export const PLATFORM_FEE_PER_PERSON = 300;

/**
 * 10원 단위 내림 함수 (예: 1,166 -> 1,160)
 */
export function floorTo10(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }
  return Math.floor(amount / 10) * 10;
}

/**
 * 취소되지 않은 활성 참여자 목록 반환 (JOINED, PICKED_UP, NO_SHOW 포함)
 */
export function getActiveParticipants(order: Order): OrderParticipant[] {
  return order.participants.filter((p) => p.status !== 'CANCELLED');
}

/**
 * 총 음식 금액 계산 (음식 나눔형은 sharedTotalFoodAmount 우선, 그 외는 참여자 메뉴 합계)
 */
export function getTotalFoodAmount(order: Order, activeParticipants = getActiveParticipants(order)): number {
  if (order.orderType === 'FOOD_SHARE') {
    if (typeof order.sharedTotalFoodAmount === 'number' && order.sharedTotalFoodAmount >= 0) {
      return order.sharedTotalFoodAmount;
    }
  }
  return activeParticipants.reduce((sum, p) => sum + p.menuSubtotal, 0);
}

/**
 * 현재 주문 상태를 기준으로 정산 내역을 계산한다.
 * - 배달비 & 주문별 1인 플랫폼 이용료(기본 300원): 참여자 전원(주도자 포함) 균등(1/N)
 * - 음식값: MIN_ORDER / INDIVIDUAL = 각자 메뉴, FOOD_SHARE = 총액 1/N
 * - 1/N 단수 10원 미만 내림 차액은 플랫폼 흡수 (주도자 손해 0원)
 * - NO_SHOW 참여자도 정산금 분담에 포함됨
 * - 해결된 오주문(RESOLVED_LEADER_FAULT) / 가게 누락(RESOLVED_STORE_MISSING) 차감 반영
 */
export function calculateSettlement(order: Order, settledAt?: string): SettlementBreakdown {
  const platformFeePerPerson = order.platformFeePerPerson ?? PLATFORM_FEE_PER_PERSON;
  const active = getActiveParticipants(order);
  const count = active.length;

  if (count === 0) {
    return {
      activeParticipantCount: 0,
      orderType: order.orderType,
      totalFoodAmount: 0,
      totalDeliveryFee: order.totalDeliveryFee,
      deliveryFeeShare: 0,
      foodSharePerPerson: order.orderType === 'FOOD_SHARE' ? 0 : null,
      deliveryRoundingAbsorption: 0,
      foodRoundingAbsorption: 0,
      totalPlatformAbsorption: 0,
      platformFeePerPerson,
      totalPlatformFeeCollected: 0,
      disputeRefundTotal: 0,
      disputeLeaderDeduction: 0,
      disputePlatformFeeRefund: 0,
      leaderGrossPayout: 0,
      leaderNetPayout: 0,
      participants: [],
      settledAt,
    };
  }

  const totalFoodAmount = getTotalFoodAmount(order, active);
  const deliveryFeeShare = floorTo10(order.totalDeliveryFee / count);
  const deliveryRoundingAbsorption = Math.max(0, order.totalDeliveryFee - deliveryFeeShare * count);

  const isFoodShare = order.orderType === 'FOOD_SHARE';
  const foodSharePerPerson = isFoodShare ? floorTo10(totalFoodAmount / count) : null;
  const foodRoundingAbsorption =
    isFoodShare && foodSharePerPerson !== null
      ? Math.max(0, totalFoodAmount - foodSharePerPerson * count)
      : 0;

  const totalPlatformAbsorption = deliveryRoundingAbsorption + foodRoundingAbsorption;

  let disputeRefundTotal = 0;
  let disputeLeaderDeduction = 0;
  let disputePlatformFeeRefund = 0;

  const participants: ParticipantSettlement[] = active.map((p) => {
    const foodAmount = isFoodShare && foodSharePerPerson !== null ? foodSharePerPerson : p.menuSubtotal;
    const platformFee = platformFeePerPerson;
    const initialPaid = foodAmount + deliveryFeeShare + platformFee;

    const resolvedIssues = order.issues.filter(
      (issue) =>
        issue.reporterId === p.userId &&
        (issue.status === 'RESOLVED_LEADER_FAULT' || issue.status === 'RESOLVED_STORE_MISSING'),
    );

    let refundAmount = 0;
    const hasLeaderFault = resolvedIssues.some((i) => i.status === 'RESOLVED_LEADER_FAULT');

    if (hasLeaderFault) {
      refundAmount = initialPaid;
      disputeLeaderDeduction += foodAmount + deliveryFeeShare;
      disputePlatformFeeRefund += platformFee;
    } else {
      const missingSum = resolvedIssues.reduce((sum, i) => sum + (i.missingAmount ?? 0), 0);
      const boundedMissing = Math.min(foodAmount, Math.max(0, missingSum));
      refundAmount = boundedMissing;
      disputeLeaderDeduction += boundedMissing;
    }

    disputeRefundTotal += refundAmount;

    return {
      userId: p.userId,
      userName: p.userName,
      isLeader: p.isLeader,
      status: p.status,
      foodAmount,
      deliveryFeeShare,
      platformFee,
      initialPaid,
      refundAmount,
      finalCharged: initialPaid - refundAmount,
    };
  });

  const nonLeaderShareSum = participants
    .filter((p) => !p.isLeader)
    .reduce((sum, p) => sum + p.foodAmount + p.deliveryFeeShare, 0);

  const leaderGrossPayout = nonLeaderShareSum + totalPlatformAbsorption;
  const hasLeaderInActive = participants.some((p) => p.isLeader);
  const leaderOwnPlatformFee = hasLeaderInActive ? platformFeePerPerson : 0;

  const leaderNetPayout = leaderGrossPayout - leaderOwnPlatformFee - disputeLeaderDeduction;
  const totalPlatformFeeCollected = count * platformFeePerPerson - disputePlatformFeeRefund;

  return {
    activeParticipantCount: count,
    orderType: order.orderType,
    totalFoodAmount,
    totalDeliveryFee: order.totalDeliveryFee,
    deliveryFeeShare,
    foodSharePerPerson,
    deliveryRoundingAbsorption,
    foodRoundingAbsorption,
    totalPlatformAbsorption,
    platformFeePerPerson,
    totalPlatformFeeCollected,
    disputeRefundTotal,
    disputeLeaderDeduction,
    disputePlatformFeeRefund,
    leaderGrossPayout,
    leaderNetPayout,
    participants,
    settledAt,
  };
}
