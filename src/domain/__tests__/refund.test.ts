import { describe, expect, it } from 'vitest';
import {
  cancelByLeader,
  cancelByParticipant,
  closeRecruitment,
  DomainRuleError,
  LEADER_CANCEL_TRUST_PENALTY,
  Order,
} from '@/domain';

const NOW = new Date('2026-11-29T12:00:00.000Z');

function createOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'ord-refund-1',
    title: '굽네치킨 최소금액 팟',
    storeName: '굽네치킨 춘천후평점',
    storeCategory: '치킨',
    orderType: 'MIN_ORDER',
    status: 'RECRUITING',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'CLC_FRONT',
    minOrderAmount: 20000,
    targetParticipantCount: 3,
    totalDeliveryFee: 3000,
    soloDeliveryFee: 3500,
    recruitDeadlineAt: '2026-11-29T12:30:00.000Z',
    createdAt: '2026-11-29T11:30:00.000Z',
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'JOINED',
        items: [{ id: 'm1', name: '고추바사삭', price: 18000, quantity: 1 }],
        menuSubtotal: 18000,
        joinedAt: '2026-11-29T11:30:00.000Z',
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'm2', name: '치즈볼', price: 5000, quantity: 1 }],
        menuSubtotal: 5000,
        joinedAt: '2026-11-29T11:35:00.000Z',
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'm3', name: '콜라 1.25L', price: 2500, quantity: 1 }],
        menuSubtotal: 2500,
        joinedAt: '2026-11-29T11:40:00.000Z',
      },
    ],
    issues: [],
    ...overrides,
  };
}

describe('refund & state transition engine', () => {
  it('keeps RECRUITING open on participant cancel, refunds 100%, and recalculates expected delivery share', () => {
    const order = createOrder({ totalDeliveryFee: 3000 });
    const res = cancelByParticipant(order, 'u-yijin', NOW);

    expect(res.order.status).toBe('RECRUITING');
    expect(res.refundedUsers).toEqual([{ userId: 'u-yijin', amount: 2500 + 1000 + 300 }]);
    expect(res.notifications[0].type).toBe('CANCEL_REFUND');
    // 남은 2명 기준 배달비 3000 / 2 = 1500원 알림 포함
    expect(res.notifications[0].message).toContain('1,500원');
  });

  it('auto-cancels with 100% refund at recruitment close when minOrderAmount is unmet', () => {
    const order = createOrder({
      minOrderAmount: 25000,
      participants: [
        {
          userId: 'u-mingyu',
          userName: '전민규',
          isLeader: true,
          status: 'JOINED',
          items: [],
          menuSubtotal: 15000,
          joinedAt: '2026-11-29T11:30:00.000Z',
        },
        {
          userId: 'u-jaehoon',
          userName: '김재훈',
          isLeader: false,
          status: 'JOINED',
          items: [],
          menuSubtotal: 5000,
          joinedAt: '2026-11-29T11:35:00.000Z',
        },
      ],
    });

    const res = closeRecruitment(order, NOW);
    expect(res.order.status).toBe('CANCELLED');
    expect(res.order.cancelReason).toBe('AUTO_CANCEL_CONDITION_UNMET');
    expect(res.refundedUsers).toHaveLength(2);
    expect(res.refundedUsers[0].amount).toBe(15000 + 1500 + 300);
    expect(res.refundedUsers[1].amount).toBe(5000 + 1500 + 300);
  });

  it('auto-cancels at recruitment close when only 1 participant remains', () => {
    const order = createOrder({ minOrderAmount: 10000 });
    const afterCancel = cancelByParticipant(order, 'u-yijin', NOW).order;
    expect(afterCancel.status).toBe('RECRUITING');
    const afterSecondCancel = cancelByParticipant(afterCancel, 'u-jaehoon', NOW).order;
    expect(afterSecondCancel.status).toBe('RECRUITING');

    const closed = closeRecruitment(afterSecondCancel, NOW);
    expect(closed.order.status).toBe('CANCELLED');
    expect(closed.order.cancelReason).toBe('AUTO_CANCEL_CONDITION_UNMET');
    expect(closed.refundedUsers).toEqual([{ userId: 'u-mingyu', amount: 18000 + 3000 + 300 }]);
  });

  it('auto-cancels FOOD_SHARE at recruitment close when target participant count is unmet', () => {
    const order = createOrder({
      orderType: 'FOOD_SHARE',
      targetParticipantCount: 3,
      sharedTotalFoodAmount: 42000,
      participants: [
        {
          userId: 'u-mingyu',
          userName: '전민규',
          isLeader: true,
          status: 'JOINED',
          items: [],
          menuSubtotal: 21000,
          joinedAt: '2026-11-29T11:30:00.000Z',
        },
        {
          userId: 'u-jaehoon',
          userName: '김재훈',
          isLeader: false,
          status: 'JOINED',
          items: [],
          menuSubtotal: 21000,
          joinedAt: '2026-11-29T11:35:00.000Z',
        },
      ],
    });

    const res = closeRecruitment(order, NOW);
    expect(res.order.status).toBe('CANCELLED');
    expect(res.order.cancelReason).toBe('AUTO_CANCEL_TARGET_UNMET');
    expect(res.refundedUsers).toHaveLength(2);
  });

  it('immediately auto-cancels ORDER_CONFIRMED if participant cancel drops below formation criteria', () => {
    const order = createOrder({
      status: 'ORDER_CONFIRMED',
      minOrderAmount: 24000,
    });
    // 총액 25,500원 중 김재훈(5,000원) 취소 시 20,500원 -> 최소주문금액 24,000원 미달
    const res = cancelByParticipant(order, 'u-jaehoon', NOW);
    expect(res.order.status).toBe('CANCELLED');
    expect(res.refundedUsers).toHaveLength(3);
  });

  it('penalizes leader trust score by -10 when leader cancels in RECRUITING or ORDER_CONFIRMED', () => {
    const order = createOrder({ status: 'ORDER_CONFIRMED' });
    const res = cancelByLeader(order, NOW);

    expect(res.order.status).toBe('CANCELLED');
    expect(res.order.cancelReason).toBe('LEADER_CANCELLED');
    expect(res.trustScoreUpdates).toEqual([
      { userId: 'u-mingyu', delta: LEADER_CANCEL_TRUST_PENALTY },
    ]);
    expect(res.refundedUsers).toHaveLength(3);
  });

  it('blocks 1-person partial cancel in ORDERED and only allows store-confirmed full pot cancel by leader', () => {
    const order = createOrder({ status: 'ORDERED', storeCancelAvailable: true });

    expect(() => cancelByParticipant(order, 'u-jaehoon', NOW)).toThrowError(DomainRuleError);
    expect(() => cancelByLeader(order, NOW, { storeConfirmed: false })).toThrowError(
      DomainRuleError,
    );

    const potCancel = cancelByLeader(order, NOW, { storeConfirmed: true });
    expect(potCancel.order.status).toBe('CANCELLED');
    expect(potCancel.order.cancelReason).toBe('STORE_CONFIRMED_POT_CANCEL');
    expect(potCancel.trustScoreUpdates).toEqual([]);
    expect(potCancel.refundedUsers).toHaveLength(3);
  });

  it('blocks participant & leader cancel with 0% refund in COOKING and ARRIVED_PICKUP', () => {
    for (const status of ['COOKING', 'ARRIVED_PICKUP'] as const) {
      const order = createOrder({ status });
      expect(() => cancelByParticipant(order, 'u-jaehoon', NOW)).toThrowError(DomainRuleError);
      expect(() => cancelByLeader(order, NOW, { storeConfirmed: true })).toThrowError(
        DomainRuleError,
      );
    }
  });
});
