import { describe, expect, it } from 'vitest';
import {
  calculateSettlement,
  floorTo10,
  Order,
  PLATFORM_FEE_PER_PERSON,
} from '@/domain';

function makeBaseOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'ord-test-1',
    title: '엽기떡볶이 최소금액 채우기',
    storeName: '동대문엽기떡볶이 한림대점',
    storeCategory: '분식',
    orderType: 'MIN_ORDER',
    status: 'ORDER_CONFIRMED',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'CLC_FRONT',
    minOrderAmount: 18000,
    targetParticipantCount: 3,
    totalDeliveryFee: 3500,
    soloDeliveryFee: 3500,
    recruitDeadlineAt: '2026-11-29T12:00:00.000Z',
    createdAt: '2026-11-29T11:30:00.000Z',
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'JOINED',
        items: [{ id: 'm1', name: '엽기떡볶이 착한맛', price: 14000, quantity: 1 }],
        menuSubtotal: 14000,
        joinedAt: '2026-11-29T11:30:00.000Z',
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'm2', name: '주먹김밥 + 계란찜', price: 5000, quantity: 1 }],
        menuSubtotal: 5000,
        joinedAt: '2026-11-29T11:35:00.000Z',
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'm3', name: '모듬튀김', price: 4500, quantity: 1 }],
        menuSubtotal: 4500,
        joinedAt: '2026-11-29T11:40:00.000Z',
      },
    ],
    issues: [],
    ...overrides,
  };
}

describe('settlement domain engine', () => {
  it('floors amounts down to nearest 10 won', () => {
    expect(floorTo10(1166.66)).toBe(1160);
    expect(floorTo10(1169)).toBe(1160);
    expect(floorTo10(1170)).toBe(1170);
    expect(floorTo10(0)).toBe(0);
    expect(floorTo10(-50)).toBe(0);
  });

  it('absorbs 10-won rounding remainder on platform side without hurting leader payout', () => {
    // 3,500 / 3 = 1,166.66 -> 1,160 per person, 20원 platform absorption
    const order = makeBaseOrder({ totalDeliveryFee: 3500 });
    const result = calculateSettlement(order);

    expect(result.activeParticipantCount).toBe(3);
    expect(result.deliveryFeeShare).toBe(1160);
    expect(result.deliveryRoundingAbsorption).toBe(20);
    expect(result.foodRoundingAbsorption).toBe(0);
    expect(result.totalPlatformAbsorption).toBe(20);

    // 주도자 포함 전원 300원 이용료 부과
    const leaderRow = result.participants.find((p) => p.isLeader)!;
    const jaehoonRow = result.participants.find((p) => p.userId === 'u-jaehoon')!;

    expect(leaderRow.platformFee).toBe(PLATFORM_FEE_PER_PERSON);
    expect(leaderRow.initialPaid).toBe(14000 + 1160 + 300);
    expect(jaehoonRow.initialPaid).toBe(5000 + 1160 + 300);

    // 비주도자 음식+배달비(5000+1160 + 4500+1160 = 11820) + 플랫폼단수보전(20) - 주도자이용료(300) = 11540
    expect(result.leaderGrossPayout).toBe(11840);
    expect(result.leaderNetPayout).toBe(11540);

    // 주도자 정산금 손해 0원 항등식 검산:
    // 총선결제(23500+3500=27000) == 주도자실수령(11540) + 주도자본인부담(14000+1160+300)
    expect(
      result.leaderNetPayout +
        leaderRow.foodAmount +
        leaderRow.deliveryFeeShare +
        leaderRow.platformFee,
    ).toBe(result.totalFoodAmount + result.totalDeliveryFee);
  });

  it('splits total food amount 1/N in FOOD_SHARE and absorbs both food & delivery rounding', () => {
    // 총 음식 40,000원 / 3명 = 13,330원 (단수 10원 흡수)
    // 총 배달비 3,800원 / 3명 = 1,260원 (단수 20원 흡수)
    const order = makeBaseOrder({
      orderType: 'FOOD_SHARE',
      sharedTotalFoodAmount: 40000,
      totalDeliveryFee: 3800,
    });

    const result = calculateSettlement(order);

    expect(result.foodSharePerPerson).toBe(13330);
    expect(result.foodRoundingAbsorption).toBe(10);
    expect(result.deliveryFeeShare).toBe(1260);
    expect(result.deliveryRoundingAbsorption).toBe(20);
    expect(result.totalPlatformAbsorption).toBe(30);

    for (const p of result.participants) {
      expect(p.foodAmount).toBe(13330);
      expect(p.deliveryFeeShare).toBe(1260);
      expect(p.platformFee).toBe(300);
      expect(p.initialPaid).toBe(14890);
    }

    const leaderRow = result.participants.find((p) => p.isLeader)!;
    // 검산: 총 43,800 == leaderNetPayout + leaderRow(14890)
    expect(
      result.leaderNetPayout +
        leaderRow.foodAmount +
        leaderRow.deliveryFeeShare +
        leaderRow.platformFee,
    ).toBe(43800);
  });

  it('includes NO_SHOW participant in settlement split while excluding CANCELLED participant', () => {
    const order = makeBaseOrder({
      totalDeliveryFee: 3000,
      participants: [
        {
          userId: 'u-mingyu',
          userName: '전민규',
          isLeader: true,
          status: 'PICKED_UP',
          items: [],
          menuSubtotal: 12000,
          joinedAt: '2026-11-29T11:30:00.000Z',
        },
        {
          userId: 'u-jaehoon',
          userName: '김재훈',
          isLeader: false,
          status: 'NO_SHOW',
          items: [],
          menuSubtotal: 8000,
          joinedAt: '2026-11-29T11:31:00.000Z',
        },
        {
          userId: 'u-yijin',
          userName: '한이진',
          isLeader: false,
          status: 'CANCELLED',
          items: [],
          menuSubtotal: 7000,
          joinedAt: '2026-11-29T11:32:00.000Z',
          cancelledAt: '2026-11-29T11:35:00.000Z',
        },
      ],
    });

    const result = calculateSettlement(order);
    expect(result.activeParticipantCount).toBe(2);
    expect(result.deliveryFeeShare).toBe(1500);
    expect(result.participants.some((p) => p.userId === 'u-jaehoon')).toBe(true);
    expect(result.participants.some((p) => p.userId === 'u-yijin')).toBe(false);
    // 비주도자(김재훈 8000+1500=9500) - 주도자이용료(300) = 9200
    expect(result.leaderNetPayout).toBe(9200);
  });

  it('deducts resolved leader fault and store missing disputes accurately', () => {
    const order = makeBaseOrder({
      totalDeliveryFee: 3000,
      issues: [
        {
          id: 'iss-1',
          orderId: 'ord-test-1',
          reporterId: 'u-jaehoon',
          reporterName: '김재훈',
          type: 'WRONG_MENU',
          status: 'RESOLVED_LEADER_FAULT',
          description: '오주문',
          refundAmount: 6300,
          leaderDeduction: 6000,
          platformFeeRefund: 300,
          createdAt: '2026-11-29T12:10:00.000Z',
        },
        {
          id: 'iss-2',
          orderId: 'ord-test-1',
          reporterId: 'u-yijin',
          reporterName: '한이진',
          type: 'MISSING_ITEM',
          status: 'RESOLVED_STORE_MISSING',
          description: '김말이 누락',
          missingAmount: 1500,
          refundAmount: 1500,
          leaderDeduction: 1500,
          platformFeeRefund: 0,
          createdAt: '2026-11-29T12:12:00.000Z',
        },
      ],
    });

    const result = calculateSettlement(order);
    expect(result.disputeLeaderDeduction).toBe(7500); // 6000 + 1500
    expect(result.disputePlatformFeeRefund).toBe(300);
    expect(result.disputeRefundTotal).toBe(7800);
    expect(result.totalPlatformFeeCollected).toBe(600); // 900 - 300

    const jaehoon = result.participants.find((p) => p.userId === 'u-jaehoon')!;
    expect(jaehoon.finalCharged).toBe(0);

    const yijin = result.participants.find((p) => p.userId === 'u-yijin')!;
    expect(yijin.finalCharged).toBe(4500 + 1000 + 300 - 1500);
  });
});
