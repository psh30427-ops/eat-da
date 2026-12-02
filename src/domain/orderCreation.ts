import {
  CreateOrderInput,
  MenuItem,
  Order,
  OrderParticipant,
} from './types';
import {
  calculateSettlement,
  getActiveParticipants,
} from './settlement';
import {
  DomainRuleError,
  OrderMutationResult,
} from './refund';

function computeMenuSubtotal(items: MenuItem[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

/**
 * 새 공동배달 주문 생성 (초기 상태: RECRUITING)
 * - 매장/픽업존/유형/배달비/초기 참여자·메뉴 구성 검증
 */
export function createOrder(
  input: CreateOrderInput,
  now: Date,
): OrderMutationResult {
  const storeName = input.storeName.trim();
  if (!storeName) {
    throw new DomainRuleError('STORE_NAME_REQUIRED', '매장명을 입력해 주세요.');
  }

  if (!Number.isFinite(input.totalDeliveryFee) || input.totalDeliveryFee < 0) {
    throw new DomainRuleError('INVALID_DELIVERY_FEE', '배달비는 0원 이상이어야 합니다.');
  }
  if (!Number.isFinite(input.soloDeliveryFee) || input.soloDeliveryFee < 0) {
    throw new DomainRuleError('INVALID_SOLO_DELIVERY_FEE', '단독 배달비는 0원 이상이어야 합니다.');
  }

  if (input.platformFeePerPerson !== undefined &&
      (!Number.isSafeInteger(input.platformFeePerPerson) || input.platformFeePerPerson < 0)) {
    throw new DomainRuleError('INVALID_PLATFORM_FEE', '1인 이용료는 0원 이상의 정수여야 합니다.');
  }

  const isFoodShare = input.orderType === 'FOOD_SHARE';
  const targetParticipantCount = Math.max(2, Math.floor(input.targetParticipantCount || 2));

  if (isFoodShare) {
    if (
      typeof input.sharedTotalFoodAmount !== 'number' ||
      !Number.isFinite(input.sharedTotalFoodAmount) ||
      input.sharedTotalFoodAmount <= 0
    ) {
      throw new DomainRuleError(
        'INVALID_SHARED_FOOD_AMOUNT',
        '음식 나눔형은 총 음식 금액을 1원 이상 입력해야 합니다.',
      );
    }
  }

  const nowIso = now.toISOString();
  const recruitMinutes = Math.max(5, Math.floor(input.recruitMinutes ?? 30));
  const recruitDeadlineAt = input.recruitDeadlineAt ?? new Date(now.getTime() + recruitMinutes * 60_000).toISOString();
  if (!Number.isFinite(Date.parse(recruitDeadlineAt)) || Date.parse(recruitDeadlineAt) <= now.getTime()) {
    throw new DomainRuleError('INVALID_RECRUIT_DEADLINE', '모집 마감은 현재 이후여야 합니다.');
  }
  if (input.plannedPickupAt && (!Number.isFinite(Date.parse(input.plannedPickupAt)) || Date.parse(input.plannedPickupAt) <= Date.parse(recruitDeadlineAt))) {
    throw new DomainRuleError('INVALID_PICKUP_TIME', '픽업 예정은 모집 마감 이후여야 합니다.');
  }

  const rawParticipants = [
    { ...input.leader, isLeader: true },
    ...(input.initialParticipants ?? [])
      .filter((p) => p.userId !== input.leader.userId)
      .map((p) => ({ ...p, isLeader: false })),
  ];

  // 중복 유저 제거
  const seen = new Set<string>();
  const uniqueParticipants = rawParticipants.filter((p) => {
    if (seen.has(p.userId)) return false;
    seen.add(p.userId);
    return true;
  });

  if (isFoodShare && uniqueParticipants.length > targetParticipantCount) {
    throw new DomainRuleError(
      'TOO_MANY_INITIAL_PARTICIPANTS',
      `음식 나눔형 목표 인원(${targetParticipantCount}명)을 초과해 참여자를 추가할 수 없습니다.`,
    );
  }

  const perPersonShareDisplay =
    isFoodShare && input.sharedTotalFoodAmount
      ? Math.round(input.sharedTotalFoodAmount / targetParticipantCount)
      : 0;

  const participants: OrderParticipant[] = uniqueParticipants.map((p, idx) => {
    let items: MenuItem[] = p.items.map((item, itemIdx) => ({
      ...item,
      id: item.id || `item-${now.getTime()}-${idx}-${itemIdx}`,
      quantity: Math.max(1, Math.floor(item.quantity || 1)),
    }));
    let menuSubtotal = computeMenuSubtotal(items);

    if (isFoodShare) {
      if (items.length === 0 || menuSubtotal <= 0) {
        items = [
          {
            id: `share-${now.getTime()}-${idx}`,
            name: `${storeName} 나눔 1/${targetParticipantCount}`,
            price: perPersonShareDisplay,
            quantity: 1,
          },
        ];
        menuSubtotal = perPersonShareDisplay;
      }
    } else if (menuSubtotal <= 0) {
      throw new DomainRuleError(
        'INVALID_MENU_SUBTOTAL',
        `${p.userName}님의 메뉴 금액은 1원 이상이어야 합니다.`,
      );
    }

    return {
      userId: p.userId,
      userName: p.userName,
      isLeader: p.isLeader,
      status: 'JOINED',
      items,
      menuSubtotal,
      joinedAt: nowIso,
    };
  });

  const typeDefaultTitle =
    input.orderType === 'MIN_ORDER'
      ? `${storeName} 최소금액 채우기 팟`
      : input.orderType === 'INDIVIDUAL'
        ? `${storeName} 개별식사 공동배달`
        : `${storeName} ${targetParticipantCount}인 음식 나눔 팟`;

  const orderId = `ord-custom-${now.getTime()}`;
  const order: Order = {
    id: orderId,
    ...(input.sourcePotId ? { sourcePotId: input.sourcePotId } : {}),
    ...(input.plannedPickupAt ? { plannedPickupAt: input.plannedPickupAt } : {}),
    ...(input.platformFeePerPerson !== undefined ? { platformFeePerPerson: input.platformFeePerPerson } : {}),
    title: input.title?.trim() || typeDefaultTitle,
    storeName,
    storeCategory: input.storeCategory.trim() || '캠퍼스 배달',
    orderType: input.orderType,
    status: 'RECRUITING',
    leaderId: input.leader.userId,
    leaderName: input.leader.userName,
    pickupZoneId: input.pickupZoneId,
    minOrderAmount: isFoodShare ? 0 : Math.max(0, Math.floor(input.minOrderAmount || 0)),
    targetParticipantCount,
    totalDeliveryFee: Math.floor(input.totalDeliveryFee),
    soloDeliveryFee: Math.floor(input.soloDeliveryFee),
    sharedTotalFoodAmount: isFoodShare ? Math.floor(input.sharedTotalFoodAmount!) : undefined,
    recruitDeadlineAt,
    estimatedMinutes: 35,
    createdAt: nowIso,
    participants,
    issues: [],
  };

  const breakdown = calculateSettlement(order);
  const recipientUserIds = participants.map((p) => p.userId);

  return {
    order,
    refundedUsers: [],
    trustScoreUpdates: [],
    notifications: [
      {
        type: 'PARTICIPANT_JOINED',
        orderId: order.id,
        orderTitle: order.title,
        title: '새 공동배달 팟 생성',
        message: `${order.leaderName}님이 ${order.storeName} 팟을 열었습니다. (현재 ${breakdown.activeParticipantCount}명 · 예상 분담 배달비 ${breakdown.deliveryFeeShare.toLocaleString()}원)`,
        recipientUserIds,
        createdAt: nowIso,
      },
    ],
  };
}

/**
 * 모집 중(RECRUITING)인 공동배달 팟에 참여 (과거 취소 이력이 있으면 재참여 허용)
 */
export function joinOrder(
  order: Order,
  user: { userId: string; userName: string },
  items: MenuItem[],
  now: Date,
): OrderMutationResult {
  if (order.status !== 'RECRUITING') {
    throw new DomainRuleError('JOIN_ONLY_IN_RECRUITING', '모집 중인 팟에만 참여할 수 있습니다.');
  }
  if (order.sourcePotId) {
    throw new DomainRuleError('POT_ORDER_ALREADY_STARTED', '팟에서 주문이 시작되어 추가 참여할 수 없습니다.');
  }

  const existing = order.participants.find((p) => p.userId === user.userId);
  if (existing && existing.status !== 'CANCELLED') {
    throw new DomainRuleError('ALREADY_JOINED', '이미 참여 중인 공동배달 팟입니다.');
  }

  const active = getActiveParticipants(order);
  if (order.orderType === 'FOOD_SHARE' && active.length >= order.targetParticipantCount) {
    throw new DomainRuleError(
      'POT_FULL',
      `음식 나눔 목표 인원(${order.targetParticipantCount}명)이 모두 찼습니다.`,
    );
  }

  const nowIso = now.toISOString();
  const isFoodShare = order.orderType === 'FOOD_SHARE';
  const sharePrice =
    isFoodShare && order.sharedTotalFoodAmount
      ? Math.round(order.sharedTotalFoodAmount / Math.max(1, order.targetParticipantCount))
      : 0;

  let normalizedItems: MenuItem[] = items.map((item, idx) => ({
    ...item,
    id: item.id || `join-${now.getTime()}-${idx}`,
    quantity: Math.max(1, Math.floor(item.quantity || 1)),
  }));
  let menuSubtotal = computeMenuSubtotal(normalizedItems);

  if (isFoodShare) {
    if (normalizedItems.length === 0 || menuSubtotal <= 0) {
      normalizedItems = [
        {
          id: `share-join-${now.getTime()}`,
          name: `${order.storeName} 나눔 1/${order.targetParticipantCount}`,
          price: sharePrice,
          quantity: 1,
        },
      ];
      menuSubtotal = sharePrice;
    }
  } else if (menuSubtotal <= 0) {
    throw new DomainRuleError('INVALID_MENU_SUBTOTAL', '주문할 메뉴와 금액(1원 이상)을 입력해 주세요.');
  }

  const nextParticipant: OrderParticipant = {
    userId: user.userId,
    userName: user.userName,
    isLeader: false,
    status: 'JOINED',
    items: normalizedItems,
    menuSubtotal,
    joinedAt: nowIso,
  };

  const updatedParticipants = existing
    ? order.participants.map((p) => (p.userId === user.userId ? nextParticipant : p))
    : [...order.participants, nextParticipant];

  const updatedOrder: Order = {
    ...order,
    participants: updatedParticipants,
  };

  const breakdown = calculateSettlement(updatedOrder);
  const recipientUserIds = getActiveParticipants(updatedOrder).map((p) => p.userId);

  return {
    order: updatedOrder,
    refundedUsers: [],
    trustScoreUpdates: [],
    notifications: [
      {
        type: 'PARTICIPANT_JOINED',
        orderId: order.id,
        orderTitle: order.title,
        title: '새 참여자 합류 · 분담 배달비 업데이트',
        message: `${user.userName}님이 합류하여 현재 ${breakdown.activeParticipantCount}명입니다. 예상 분담 배달비는 ${breakdown.deliveryFeeShare.toLocaleString()}원으로 낮아졌습니다.`,
        recipientUserIds,
        createdAt: nowIso,
      },
    ],
  };
}
