import { describe, expect, it } from 'vitest';
import {
  calculateUserSavingsReport,
  cancelByParticipant,
  closeRecruitment,
  createOrder,
  declarePickupArrival,
  DomainRuleError,
  joinOrder,
  markOrderPlaced,
  settleOrder,
  startCooking,
  verifyPickup,
} from '@/domain';

const T0 = new Date('2026-11-29T12:00:00.000Z');

describe('orderCreation & joinOrder domain engine', () => {
  it('keeps the pot pickup schedule and distinct participant menus in its order', () => {
    const deadline = new Date(T0.getTime() + 60 * 60_000).toISOString();
    const pickup = new Date(T0.getTime() + 90 * 60_000).toISOString();
    const input = {
      sourcePotId: 'pot-1', storeName: '테스트 식당', storeCategory: '한식',
      orderType: 'INDIVIDUAL' as const, pickupZoneId: 'CLC_FRONT' as const,
      leader: { userId: 'host', userName: '팟장', items: [{ id: 'a', name: '비빔밥', price: 7000, quantity: 1 }] },
      initialParticipants: [{ userId: 'guest', userName: '참여자', items: [{ id: 'b', name: '김치찌개', price: 11000, quantity: 1 }] }],
      totalDeliveryFee: 3000, soloDeliveryFee: 3000, minOrderAmount: 15000,
      targetParticipantCount: 3, recruitDeadlineAt: deadline, plannedPickupAt: pickup,
    };
    const order = createOrder(input, T0).order;
    expect(order.recruitDeadlineAt).toBe(deadline);
    expect(order.plannedPickupAt).toBe(pickup);
    expect(order.participants.map(p => p.items[0].name)).toEqual(['비빔밥', '김치찌개']);
    expect(() => createOrder({ ...input, plannedPickupAt: deadline }, T0)).toThrowError(DomainRuleError);
    expect(() => joinOrder(order, { userId: 'late', userName: '늦은 참여자' }, [
      { id: 'c', name: '추가 메뉴', price: 8000, quantity: 1 },
    ], T0)).toThrowError(DomainRuleError);
  });
  it('creates MIN_ORDER, INDIVIDUAL, and FOOD_SHARE orders cleanly', () => {
    const minRes = createOrder(
      {
        storeName: '한솥도시락 한림대점',
        storeCategory: '도시락',
        orderType: 'MIN_ORDER',
        pickupZoneId: 'CLC_FRONT',
        leader: {
          userId: 'u-yijin',
          userName: '한이진',
          items: [{ id: 'm1', name: '치킨마요 덮밥', price: 5900, quantity: 1 }],
        },
        initialParticipants: [
          {
            userId: 'u-sanghyuk',
            userName: '박상혁',
            items: [{ id: 'm2', name: '돈까스 도련님', price: 6500, quantity: 1 }],
          },
        ],
        totalDeliveryFee: 3000,
        soloDeliveryFee: 3500,
        minOrderAmount: 12000,
        targetParticipantCount: 3,
      },
      T0,
    );

    expect(minRes.order.status).toBe('RECRUITING');
    expect(minRes.order.participants).toHaveLength(2);
    expect(minRes.order.pickupZoneId).toBe('CLC_FRONT');

    const shareRes = createOrder(
      {
        storeName: 'BHC치킨',
        storeCategory: '치킨',
        orderType: 'FOOD_SHARE',
        pickupZoneId: 'DORM_1',
        leader: {
          userId: 'u-sanghyuk',
          userName: '박상혁',
          items: [],
        },
        totalDeliveryFee: 3800,
        soloDeliveryFee: 4000,
        minOrderAmount: 0,
        targetParticipantCount: 3,
        sharedTotalFoodAmount: 42000,
      },
      T0,
    );

    expect(shareRes.order.orderType).toBe('FOOD_SHARE');
    expect(shareRes.order.sharedTotalFoodAmount).toBe(42000);
    expect(shareRes.order.participants[0].menuSubtotal).toBe(14000);
  });

  it('allows joining & re-joining after cancel, and blocks duplicate join, closed pot, and full FOOD_SHARE', () => {
    const created = createOrder(
      {
        storeName: '교촌치킨',
        storeCategory: '치킨',
        orderType: 'FOOD_SHARE',
        pickupZoneId: 'DORM_2',
        leader: { userId: 'u-mingyu', userName: '전민규', items: [] },
        totalDeliveryFee: 3000,
        soloDeliveryFee: 4000,
        minOrderAmount: 0,
        targetParticipantCount: 2,
        sharedTotalFoodAmount: 24000,
      },
      T0,
    ).order;

    // 이미 참여 중인 주도자 중복 참여 차단
    expect(() =>
      joinOrder(created, { userId: 'u-mingyu', userName: '전민규' }, [], T0),
    ).toThrowError(DomainRuleError);

    // 한이진 합류 -> 정원 2/2 도달
    const joined = joinOrder(
      created,
      { userId: 'u-yijin', userName: '한이진' },
      [],
      new Date(T0.getTime() + 60_000),
    ).order;
    expect(joined.participants).toHaveLength(2);

    // 정원 초과 시 박상혁 참여 차단
    expect(() =>
      joinOrder(joined, { userId: 'u-sanghyuk', userName: '박상혁' }, [], T0),
    ).toThrowError(DomainRuleError);

    // 한이진 취소 후 재참여 허용
    const cancelled = cancelByParticipant(joined, 'u-yijin', new Date(T0.getTime() + 120_000)).order;
    const rejoined = joinOrder(
      cancelled,
      { userId: 'u-yijin', userName: '한이진' },
      [],
      new Date(T0.getTime() + 180_000),
    ).order;
    expect(rejoined.participants.find((p) => p.userId === 'u-yijin')?.status).toBe('JOINED');

    // 모집 마감 후 추가 참여 차단
    const confirmed = closeRecruitment(rejoined, new Date(T0.getTime() + 240_000)).order;
    expect(() =>
      joinOrder(confirmed, { userId: 'u-sanghyuk', userName: '박상혁' }, [], T0),
    ).toThrowError(DomainRuleError);
  });

  it('flows end-to-end from custom order creation and join through settlement into savings report', () => {
    const created = createOrder(
      {
        storeName: '한림 마라탕',
        storeCategory: '중식',
        orderType: 'INDIVIDUAL',
        pickupZoneId: 'STUDENT_UNION',
        leader: {
          userId: 'u-sanghyuk',
          userName: '박상혁',
          items: [{ id: 'a1', name: '마라탕', price: 11000, quantity: 1 }],
        },
        totalDeliveryFee: 3000,
        soloDeliveryFee: 3800,
        minOrderAmount: 18000,
        targetParticipantCount: 2,
      },
      T0,
    ).order;

    const joined = joinOrder(
      created,
      { userId: 'u-yijin', userName: '한이진' },
      [{ id: 'a2', name: '꿔바로우', price: 9500, quantity: 1 }],
      T0,
    ).order;

    const confirmed = closeRecruitment(joined, T0).order;
    const ordered = markOrderPlaced(confirmed, 'BM-9999', T0).order;
    const cooking = startCooking(ordered, T0).order;
    const arrived = declarePickupArrival(cooking, T0, '1234').order;
    const picked = verifyPickup(arrived, 'u-yijin', 'CODE', '1234', T0).order;
    const settled = settleOrder(picked, T0).order;

    expect(settled.status).toBe('SETTLED');
    // 분담 배달비 3000/2 = 1500원, 단독 3800원 -> 순수 절약 2300원
    const report = calculateUserSavingsReport([settled], 'u-yijin', T0);
    expect(report.totalOrderCount).toBe(1);
    expect(report.totalSavings).toBe(2300);
  });
});
