import { describe, expect, it } from 'vitest';
import {
  canConfirmNoShow,
  canSettleOrder,
  confirmNoShow,
  declarePickupArrival,
  DomainRuleError,
  getPickupRemainingSeconds,
  NO_SHOW_TRUST_PENALTY,
  Order,
  settleOrder,
  verifyPickup,
} from '@/domain';

const ARRIVED_AT = new Date('2026-11-29T12:00:00.000Z');

function createCookingOrder(): Order {
  return {
    id: 'ord-noshow-1',
    title: '메가커피 개별식사',
    storeName: '메가MGC커피 한림대점',
    storeCategory: '카페',
    orderType: 'INDIVIDUAL',
    status: 'COOKING',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'DORM_2',
    minOrderAmount: 10000,
    targetParticipantCount: 3,
    totalDeliveryFee: 2400,
    soloDeliveryFee: 3000,
    recruitDeadlineAt: '2026-11-29T11:30:00.000Z',
    createdAt: '2026-11-29T11:10:00.000Z',
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'JOINED',
        items: [{ id: 'm1', name: '아이스 아메리카노', price: 2000, quantity: 1 }],
        menuSubtotal: 2000,
        joinedAt: '2026-11-29T11:10:00.000Z',
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'm2', name: '딸기라떼', price: 3700, quantity: 1 }],
        menuSubtotal: 3700,
        joinedAt: '2026-11-29T11:12:00.000Z',
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'm3', name: '바닐라라떼 + 크로플', price: 6500, quantity: 1 }],
        menuSubtotal: 6500,
        joinedAt: '2026-11-29T11:15:00.000Z',
      },
    ],
    issues: [],
  };
}

describe('pickup verification & 15-minute no-show engine', () => {
  it('marks leader as PICKED_UP automatically and starts 15-min timer with QR and 4-digit code', () => {
    const cooking = createCookingOrder();
    const res = declarePickupArrival(cooking, ARRIVED_AT, '4829');

    expect(res.order.status).toBe('ARRIVED_PICKUP');
    expect(res.order.pickupVerification?.code4).toBe('4829');
    expect(res.order.pickupVerification?.qrPayload).toBe('eatda://pickup/ord-noshow-1/4829');

    const leader = res.order.participants.find((p) => p.isLeader)!;
    const jaehoon = res.order.participants.find((p) => p.userId === 'u-jaehoon')!;
    expect(leader.status).toBe('PICKED_UP');
    expect(jaehoon.status).toBe('JOINED');
    expect(getPickupRemainingSeconds(res.order, ARRIVED_AT)).toBe(900);
  });

  it('verifies pickup via QR payload or 4-digit code and rejects wrong codes', () => {
    const arrived = declarePickupArrival(createCookingOrder(), ARRIVED_AT, '4829').order;

    expect(() =>
      verifyPickup(arrived, 'u-jaehoon', 'CODE', '0000', ARRIVED_AT),
    ).toThrowError(DomainRuleError);

    const afterCode = verifyPickup(
      arrived,
      'u-jaehoon',
      'CODE',
      '4829',
      new Date(ARRIVED_AT.getTime() + 60_000),
    ).order;
    expect(afterCode.participants.find((p) => p.userId === 'u-jaehoon')?.status).toBe('PICKED_UP');

    const afterQr = verifyPickup(
      afterCode,
      'u-yijin',
      'QR',
      'eatda://pickup/ord-noshow-1/4829',
      new Date(ARRIVED_AT.getTime() + 120_000),
    ).order;
    expect(afterQr.participants.find((p) => p.userId === 'u-yijin')?.status).toBe('PICKED_UP');
    expect(canSettleOrder(afterQr).allowed).toBe(true);
  });

  it('enforces exact 15-minute boundary before leader can confirm NO_SHOW', () => {
    const arrived = declarePickupArrival(createCookingOrder(), ARRIVED_AT, '4829').order;
    const at14m59s = new Date(ARRIVED_AT.getTime() + (15 * 60 - 1) * 1000);
    const at15m00s = new Date(ARRIVED_AT.getTime() + 15 * 60 * 1000);

    expect(canConfirmNoShow(arrived, 'u-jaehoon', at14m59s)).toBe(false);
    expect(() =>
      confirmNoShow(arrived, 'u-jaehoon', 'u-mingyu', at14m59s),
    ).toThrowError(DomainRuleError);

    expect(canConfirmNoShow(arrived, 'u-jaehoon', at15m00s)).toBe(true);
    // 비주도자가 노쇼 확정 시도 시 차단
    expect(() =>
      confirmNoShow(arrived, 'u-jaehoon', 'u-yijin', at15m00s),
    ).toThrowError(DomainRuleError);

    const noShowRes = confirmNoShow(arrived, 'u-jaehoon', 'u-mingyu', at15m00s);
    const jaehoon = noShowRes.order.participants.find((p) => p.userId === 'u-jaehoon')!;
    expect(jaehoon.status).toBe('NO_SHOW');
    expect(jaehoon.refundAmount).toBe(0);
    expect(jaehoon.foodReassignedToOthers).toBe(true);
    expect(noShowRes.trustScoreUpdates).toEqual([
      { userId: 'u-jaehoon', delta: NO_SHOW_TRUST_PENALTY },
    ]);

    // 한이진이 아직 JOINED 상태이므로 정산 차단
    expect(canSettleOrder(noShowRes.order).allowed).toBe(false);

    // 한이진 수령 완료 후 정산 가능 및 SETTLED 전이
    const yijinPicked = verifyPickup(
      noShowRes.order,
      'u-yijin',
      'CODE',
      '4829',
      at15m00s,
    ).order;
    const settled = settleOrder(yijinPicked, at15m00s);
    expect(settled.order.status).toBe('SETTLED');
    expect(settled.order.settlement?.leaderNetPayout).toBe(
      3700 + 800 + 6500 + 800 - 300,
    );
  });
});
