import { SOCIAL_MANAGEMENT_PICKUP } from "./potPolicy"
import {
  MonthlySavingsPoint,
  Order,
  OrderType,
  OrderTypeBreakdown,
  PickupZoneBreakdown,
  PickupZoneComparison,
  PickupZoneId,
  PickupZoneInfo,
  SavingsEntry,
  SavingsReport,
} from './types';
import { calculateSettlement } from './settlement';

export const CAMPUS_PICKUP_ZONES: Record<PickupZoneId, PickupZoneInfo> = {
  CLC_FRONT: {
    id: 'CLC_FRONT',
    name: '캠퍼스 라이프 센터(CLC) 앞',
    shortName: 'CLC 앞',
    landmark: '1층 로비 정문 배리어프리존',
    avgMonthlyGroupCount: 14,
    avgDeliveryFeeShare: 1100,
    avgSoloDeliveryFee: 3800,
  },
  DORM_1: {
    id: 'DORM_1',
    name: '학생생활관 1관 앞',
    shortName: '기숙사 1관',
    landmark: '1관 출입구 택배보관함 옆',
    avgMonthlyGroupCount: 18,
    avgDeliveryFeeShare: 1000,
    avgSoloDeliveryFee: 4000,
  },
  DORM_2: {
    id: 'DORM_2',
    name: '학생생활관 2관 앞',
    shortName: '기숙사 2관',
    landmark: '2관 B동 앞 벤치',
    avgMonthlyGroupCount: 16,
    avgDeliveryFeeShare: 1050,
    avgSoloDeliveryFee: 4000,
  },
  STUDENT_UNION: {
    id: 'STUDENT_UNION',
    name: '학생회관 광장',
    shortName: '학생회관',
    landmark: '학식당 계단 앞 쉼터',
    avgMonthlyGroupCount: 11,
    avgDeliveryFeeShare: 1200,
    avgSoloDeliveryFee: 3700,
  },
  ILSUNG_LIBRARY: {
    id: 'ILSUNG_LIBRARY', name: '일송기념도서관', shortName: '일송기념도서관', landmark: '일송기념도서관',
    avgMonthlyGroupCount: 0, avgDeliveryFeeShare: 0, avgSoloDeliveryFee: 0,
  },
  CHANGUI_HALL: {
    id: 'CHANGUI_HALL', name: SOCIAL_MANAGEMENT_PICKUP, shortName: SOCIAL_MANAGEMENT_PICKUP, landmark: SOCIAL_MANAGEMENT_PICKUP,
    avgMonthlyGroupCount: 0, avgDeliveryFeeShare: 0, avgSoloDeliveryFee: 0,
  },
};

const ZONE_DISTANCE_METERS: Partial<Record<PickupZoneId, Partial<Record<PickupZoneId, number>>>> = {
  CLC_FRONT: { CLC_FRONT: 0, DORM_1: 310, DORM_2: 390, STUDENT_UNION: 160 },
  DORM_1: { CLC_FRONT: 310, DORM_1: 0, DORM_2: 120, STUDENT_UNION: 340 },
  DORM_2: { CLC_FRONT: 390, DORM_1: 120, DORM_2: 0, STUDENT_UNION: 410 },
  STUDENT_UNION: { CLC_FRONT: 160, DORM_1: 340, DORM_2: 410, STUDENT_UNION: 0 },
};

const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  MIN_ORDER: '최소금액 채우기형',
  INDIVIDUAL: '개별식사형',
  FOOD_SHARE: '음식 나눔형',
};

function toYearMonth(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function toMonthLabel(yearMonth: string): string {
  const [, m] = yearMonth.split('-');
  return `${Number(m)}월`;
}

/**
 * 사용자 절약 리포트 집계:
 * - 정산 완료(SETTLED)된 주문만 실시간 반영
 * - 메인 지표: 순수 배달비 절감액(단독 배달비 - 분담 배달비), 이용료 300원은 리포트 지표에서 미차감
 * - NO_SHOW 참여자는 정산금 분담엔 포함되나 본인의 절약 리포트(횟수·절약액)에서는 제외
 */
export function calculateUserSavingsReport(
  orders: Order[],
  userId: string,
  now: Date,
): SavingsReport {
  const thisMonthKey = toYearMonth(now);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = toYearMonth(lastMonthDate);

  let excludedNoShowCount = 0;
  const entries: SavingsEntry[] = [];

  for (const order of orders) {
    if (order.status !== 'SETTLED') continue;

    const participant = order.participants.find((p) => p.userId === userId);
    if (!participant || participant.status === 'CANCELLED') continue;

    if (participant.status === 'NO_SHOW') {
      excludedNoShowCount += 1;
      continue;
    }

    if (participant.status !== 'PICKED_UP') continue;

    const settlement = order.settlement ?? calculateSettlement(order, order.settledAt);
    const participantSettlement = settlement.participants.find((p) => p.userId === userId);
    if (!participantSettlement) continue;

    const netDeliverySavings = Math.max(
      0,
      order.soloDeliveryFee - participantSettlement.deliveryFeeShare,
    );

    entries.push({
      orderId: order.id,
      storeName: order.storeName,
      title: order.title,
      orderType: order.orderType,
      pickupZoneId: order.pickupZoneId,
      settledAt: order.settledAt ?? order.createdAt,
      soloDeliveryFee: order.soloDeliveryFee,
      deliveryFeeShare: participantSettlement.deliveryFeeShare,
      netDeliverySavings,
      platformFeePaid: participantSettlement.platformFee,
    });
  }

  entries.sort((a, b) => new Date(b.settledAt).getTime() - new Date(a.settledAt).getTime());

  const totalSavings = entries.reduce((sum, e) => sum + e.netDeliverySavings, 0);
  const totalOrderCount = entries.length;
  const avgSavingsPerOrder = totalOrderCount > 0 ? Math.round(totalSavings / totalOrderCount) : 0;

  let thisMonthSavings = 0;
  let thisMonthOrderCount = 0;
  let lastMonthSavings = 0;

  const monthlyMap = new Map<string, { savings: number; orderCount: number }>();
  monthlyMap.set(lastMonthKey, { savings: 0, orderCount: 0 });
  monthlyMap.set(thisMonthKey, { savings: 0, orderCount: 0 });

  const typeMap = new Map<OrderType, { savings: number; count: number }>([
    ['MIN_ORDER', { savings: 0, count: 0 }],
    ['INDIVIDUAL', { savings: 0, count: 0 }],
    ['FOOD_SHARE', { savings: 0, count: 0 }],
  ]);

  const zoneMap = new Map<PickupZoneId, { savings: number; count: number }>(
    (Object.keys(CAMPUS_PICKUP_ZONES) as PickupZoneId[]).map(id => [id, { savings: 0, count: 0 }]),
  );

  for (const entry of entries) {
    const ym = toYearMonth(new Date(entry.settledAt));
    if (ym === thisMonthKey) {
      thisMonthSavings += entry.netDeliverySavings;
      thisMonthOrderCount += 1;
    } else if (ym === lastMonthKey) {
      lastMonthSavings += entry.netDeliverySavings;
    }

    const prevMonth = monthlyMap.get(ym) ?? { savings: 0, orderCount: 0 };
    monthlyMap.set(ym, {
      savings: prevMonth.savings + entry.netDeliverySavings,
      orderCount: prevMonth.orderCount + 1,
    });

    const prevType = typeMap.get(entry.orderType)!;
    typeMap.set(entry.orderType, {
      savings: prevType.savings + entry.netDeliverySavings,
      count: prevType.count + 1,
    });

    const prevZone = zoneMap.get(entry.pickupZoneId)!;
    zoneMap.set(entry.pickupZoneId, {
      savings: prevZone.savings + entry.netDeliverySavings,
      count: prevZone.count + 1,
    });
  }

  const monthlySeries: MonthlySavingsPoint[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => ({
      month,
      label: toMonthLabel(month),
      savings: val.savings,
      orderCount: val.orderCount,
    }));

  const byOrderType: OrderTypeBreakdown[] = Array.from(typeMap.entries()).map(
    ([orderType, val]) => ({
      orderType,
      label: ORDER_TYPE_LABELS[orderType],
      savings: val.savings,
      count: val.count,
    }),
  );

  const byPickupZone: PickupZoneBreakdown[] = Array.from(zoneMap.entries()).map(
    ([pickupZoneId, val]) => ({
      pickupZoneId,
      label: CAMPUS_PICKUP_ZONES[pickupZoneId].shortName,
      savings: val.savings,
      count: val.count,
    }),
  );

  return {
    userId,
    totalSavings,
    thisMonthSavings,
    lastMonthSavings,
    totalOrderCount,
    thisMonthOrderCount,
    avgSavingsPerOrder,
    excludedNoShowCount,
    monthlySeries,
    byOrderType,
    byPickupZone,
    entries,
  };
}

/**
 * 기준 픽업존 선택 시 인근 캠퍼스 픽업존의 이동거리, 추가시간, 예상 절감액 비교 계산
 */
export function compareNearbyPickupZones(
  baseZoneId: PickupZoneId,
  orders: Order[],
): PickupZoneComparison[] {
  const allZoneIds = Object.keys(CAMPUS_PICKUP_ZONES) as PickupZoneId[];
  const distances = ZONE_DISTANCE_METERS[baseZoneId];

  return allZoneIds.flatMap((zoneId) => {
    const zone = CAMPUS_PICKUP_ZONES[zoneId];
    const distanceMeters = distances?.[zoneId];
    if (zoneId === baseZoneId || distanceMeters === undefined) return [];
    // 도보 시속 약 4.5km/h (분당 75m) 기준 추가 소요 시간(최소 2분)
    const extraWalkMinutes = Math.max(2, Math.round(distanceMeters / 75));

    const settledInZone = orders.filter(
      (o) => o.status === 'SETTLED' && o.pickupZoneId === zoneId,
    );

    let estimatedSavingsPerOrder = zone.avgSoloDeliveryFee - zone.avgDeliveryFeeShare;
    if (settledInZone.length > 0) {
      const avgFromOrders = Math.round(
        settledInZone.reduce((sum, o) => {
          const share = o.settlement?.deliveryFeeShare ?? calculateSettlement(o).deliveryFeeShare;
          return sum + Math.max(0, o.soloDeliveryFee - share);
        }, 0) / settledInZone.length,
      );
      estimatedSavingsPerOrder = Math.round((estimatedSavingsPerOrder + avgFromOrders) / 2);
    }

    const estimatedMonthlySavings = estimatedSavingsPerOrder * zone.avgMonthlyGroupCount;

    return {
      zone,
      distanceMeters,
      extraWalkMinutes,
      estimatedSavingsPerOrder,
      estimatedMonthlySavings,
    };
  });
}
