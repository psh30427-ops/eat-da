import { describe, expect, it } from 'vitest';
import {
  calculateSettlement,
  calculateUserSavingsReport,
  compareNearbyPickupZones,
  Order,
} from '@/domain';

const NOW = new Date('2026-11-29T12:00:00.000Z');

function makeSettledOrder(params: {
  id: string;
  settledAt: string;
  soloDeliveryFee: number;
  totalDeliveryFee: number;
  jaehoonStatus: 'PICKED_UP' | 'NO_SHOW' | 'CANCELLED';
  pickupZoneId?: Order['pickupZoneId'];
  orderType?: Order['orderType'];
}): Order {
  const base: Order = {
    id: params.id,
    title: `주문-${params.id}`,
    storeName: '한림분식',
    storeCategory: '분식',
    orderType: params.orderType ?? 'MIN_ORDER',
    status: 'SETTLED',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: params.pickupZoneId ?? 'CLC_FRONT',
    minOrderAmount: 15000,
    targetParticipantCount: 3,
    totalDeliveryFee: params.totalDeliveryFee,
    soloDeliveryFee: params.soloDeliveryFee,
    recruitDeadlineAt: params.settledAt,
    createdAt: params.settledAt,
    settledAt: params.settledAt,
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'PICKED_UP',
        items: [],
        menuSubtotal: 12000,
        joinedAt: params.settledAt,
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: params.jaehoonStatus,
        items: [],
        menuSubtotal: 8000,
        joinedAt: params.settledAt,
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'PICKED_UP',
        items: [],
        menuSubtotal: 7000,
        joinedAt: params.settledAt,
      },
    ],
    issues: [],
  };

  base.settlement = calculateSettlement(base, params.settledAt);
  return base;
}

describe('savings report & campus pickup zone comparison', () => {
  it('calculates pure delivery savings (solo - share) without subtracting 300 platform fee and excludes NO_SHOW', () => {
    const orders: Order[] = [
      // 이번 달 정상 수령: 단독 4,000 - 분담 1,000(3000/3) = 3,000원 절약
      makeSettledOrder({
        id: 's1',
        settledAt: '2026-11-20T12:00:00.000Z',
        soloDeliveryFee: 4000,
        totalDeliveryFee: 3000,
        jaehoonStatus: 'PICKED_UP',
        pickupZoneId: 'CLC_FRONT',
      }),
      // 지난 달 정상 수령: 단독 3,500 - 분담 1,160(3500/3 내림) = 2,340원 절약
      makeSettledOrder({
        id: 's2',
        settledAt: '2026-10-15T12:00:00.000Z',
        soloDeliveryFee: 3500,
        totalDeliveryFee: 3500,
        jaehoonStatus: 'PICKED_UP',
        pickupZoneId: 'DORM_1',
        orderType: 'FOOD_SHARE',
      }),
      // 이번 달 NO_SHOW: 리포트(횟수·절약액)에서 제외되어야 함
      makeSettledOrder({
        id: 's3',
        settledAt: '2026-11-25T12:00:00.000Z',
        soloDeliveryFee: 4000,
        totalDeliveryFee: 3000,
        jaehoonStatus: 'NO_SHOW',
      }),
      // 정산 미완료 주문은 리포트에 미반영
      {
        ...makeSettledOrder({
          id: 's4',
          settledAt: '2026-11-28T12:00:00.000Z',
          soloDeliveryFee: 4000,
          totalDeliveryFee: 3000,
          jaehoonStatus: 'PICKED_UP',
        }),
        status: 'ARRIVED_PICKUP',
        settledAt: undefined,
        settlement: undefined,
      },
    ];

    const report = calculateUserSavingsReport(orders, 'u-jaehoon', NOW);

    expect(report.totalOrderCount).toBe(2);
    expect(report.thisMonthOrderCount).toBe(1);
    expect(report.thisMonthSavings).toBe(3000);
    expect(report.lastMonthSavings).toBe(2340);
    expect(report.totalSavings).toBe(5340);
    expect(report.excludedNoShowCount).toBe(1);
    expect(report.entries[0].platformFeePaid).toBe(300);
    expect(report.entries[0].netDeliverySavings).toBe(3000);
  });

  it('compares nearby campus pickup zones excluding the selected base zone', () => {
    const comparisons = compareNearbyPickupZones('CLC_FRONT', []);
    expect(comparisons).toHaveLength(3);
    expect(comparisons.every((c) => c.zone.id !== 'CLC_FRONT')).toBe(true);
    expect(comparisons.every((c) => c.distanceMeters > 0 && c.extraWalkMinutes >= 2)).toBe(true);
  });
});
