import { describe, expect, it } from 'vitest';
import {
  canSettleOrder,
  DomainRuleError,
  Order,
  reportDeliveryDelay,
  reportOrderIssue,
  resolveOrderIssue,
  settleOrder,
} from '@/domain';

const NOW = new Date('2026-11-29T12:10:00.000Z');

function createArrivedOrder(): Order {
  return {
    id: 'ord-issue-1',
    title: '맘스터치 점심 공동배달',
    storeName: '맘스터치 한림대점',
    storeCategory: '버거',
    orderType: 'INDIVIDUAL',
    status: 'ARRIVED_PICKUP',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'STUDENT_UNION',
    minOrderAmount: 14000,
    targetParticipantCount: 2,
    totalDeliveryFee: 3000,
    soloDeliveryFee: 3500,
    recruitDeadlineAt: '2026-11-29T11:30:00.000Z',
    createdAt: '2026-11-29T11:00:00.000Z',
    pickupVerification: {
      code4: '7712',
      qrPayload: 'eatda://pickup/ord-issue-1/7712',
      arrivedAt: '2026-11-29T12:00:00.000Z',
      deadlineAt: '2026-11-29T12:15:00.000Z',
    },
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'PICKED_UP',
        items: [{ id: 'm1', name: '싸이버거 세트', price: 7300, quantity: 1 }],
        menuSubtotal: 7300,
        joinedAt: '2026-11-29T11:00:00.000Z',
        pickedUpAt: '2026-11-29T12:00:00.000Z',
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'm2', name: '딥치즈버거 세트', price: 7900, quantity: 1 }],
        menuSubtotal: 7900,
        joinedAt: '2026-11-29T11:05:00.000Z',
        pickedUpAt: '2026-11-29T12:04:00.000Z',
      },
    ],
    issues: [],
  };
}

describe('delivery delay & order issues (WRONG_MENU / MISSING_ITEM)', () => {
  it('sends real-time notification on DELIVERY_DELAY in COOKING without holding settlement', () => {
    const cookingOrder = createArrivedOrder();
    cookingOrder.status = 'COOKING';

    const res = reportDeliveryDelay(cookingOrder, 10, '우천으로 배달이 10분 지연됩니다.', NOW);
    expect(res.order.status).toBe('COOKING');
    expect(res.order.deliveryDelayMinutes).toBe(10);
    expect(res.notifications[0].type).toBe('DELIVERY_DELAY');
  });

  it('transitions to DISPUTE_HOLD on WRONG_MENU, blocks settlement, and refunds full amount when leader admits fault', () => {
    const order = createArrivedOrder();
    const reported = reportOrderIssue(
      order,
      'u-jaehoon',
      'WRONG_MENU',
      '딥치즈버거 대신 불싸이버거가 주문되었습니다.',
      undefined,
      NOW,
    );

    expect(reported.order.status).toBe('DISPUTE_HOLD');
    expect(canSettleOrder(reported.order).allowed).toBe(false);
    expect(() => settleOrder(reported.order, NOW)).toThrowError(DomainRuleError);

    const issueId = reported.order.issues[0].id;
    const resolved = resolveOrderIssue(
      reported.order,
      issueId,
      'ADMIT_WRONG_MENU',
      { actorId: 'u-mingyu' },
      NOW,
    );

    expect(resolved.order.status).toBe('ARRIVED_PICKUP');
    expect(resolved.order.issues[0].status).toBe('RESOLVED_LEADER_FAULT');
    // 전액 환불 = 메뉴(7900) + 분담배달비(1500) + 이용료(300) = 9700
    expect(resolved.refundedUsers).toEqual([{ userId: 'u-jaehoon', amount: 9700 }]);
    expect(resolved.order.issues[0].leaderDeduction).toBe(9400);
    expect(resolved.order.issues[0].platformFeeRefund).toBe(300);

    const settled = settleOrder(resolved.order, NOW);
    expect(settled.order.status).toBe('SETTLED');
    // 주도자 원래 수령예정(9400 - 300 = 9100) - 오주문차감(9400) = -300
    expect(settled.order.settlement?.leaderNetPayout).toBe(-300);
    expect(settled.order.settlement?.disputePlatformFeeRefund).toBe(300);
  });

  it('processes partial refund on MISSING_ITEM and resumes settlement', () => {
    const order = createArrivedOrder();
    const reported = reportOrderIssue(
      order,
      'u-jaehoon',
      'MISSING_ITEM',
      '감자튀김(2,200원)이 누락되었습니다.',
      2200,
      NOW,
    );

    expect(reported.order.status).toBe('DISPUTE_HOLD');

    const issueId = reported.order.issues[0].id;
    const resolved = resolveOrderIssue(
      reported.order,
      issueId,
      'CONFIRM_MISSING_ITEM',
      { actorId: 'u-mingyu', missingAmount: 2200 },
      NOW,
    );

    expect(resolved.order.status).toBe('ARRIVED_PICKUP');
    expect(resolved.refundedUsers).toEqual([{ userId: 'u-jaehoon', amount: 2200 }]);

    const settled = settleOrder(resolved.order, NOW);
    // 9400 - 300 - 2200 = 6900
    expect(settled.order.settlement?.leaderNetPayout).toBe(6900);
  });
});
