import type { PotSource } from "./recommendations";
import { periods, type OrderCount, type PotInsights } from "../src/types/potInsights";
import { seoulDateTime } from "../src/features/recommendation/pickupTime";

export function createPotInsightsHandler(
  loadPots: PotSource,
  loadOrderCounts: () => readonly OrderCount[] | Promise<readonly OrderCount[]>,
  sampleHistory: boolean,
) {
  return async (method: string, query: URLSearchParams): Promise<Response> => {
    const headers = { "Cache-Control": "no-store" };
    if (method !== "GET") {
      return Response.json({ error: "GET 요청만 지원합니다." }, { status: 405, headers: { ...headers, Allow: "GET" } });
    }
    const day = query.get("day");
    const periodIndex = query.get("period");
    if ((day !== null && !/^[0-6]$/.test(day)) || (periodIndex !== null && !/^[0-4]$/.test(periodIndex))) {
      return Response.json({ error: "요일과 시간대를 확인해 주세요." }, { status: 400, headers });
    }

    try {
      const [pots, orderCounts] = await Promise.all([loadPots(), loadOrderCounts()]);
      const now = Date.now();
      const openPots = pots.filter(pot => pot.status === "recruiting" && pot.deadline > now &&
        pot.pickupTime >= now && pot.participants < pot.capacity).sort((a, b) => a.pickupTime - b.pickupTime);

      const totals = new Map<string, number>();
      const period = periodIndex === null ? undefined : periods[Number(periodIndex)];
      for (const order of orderCounts) {
        const orderedAt = Date.parse(order.orderedAt);
        if (!Number.isFinite(orderedAt) || orderedAt > now) continue;
        const localTime = seoulDateTime(orderedAt);
        const weekday = new Date(localTime + "Z").getUTCDay();
        const hour = Number(localTime.slice(11, 13));
        if (day !== null && weekday !== Number(day)) continue;
        if (period) {
          const withinPeriod = period.from < period.until
            ? hour >= period.from && hour < period.until
            : hour >= period.from || hour < period.until;
          if (!withinPeriod) continue;
        }
        totals.set(order.menu, (totals.get(order.menu) ?? 0) + order.count);
      }
      const popularMenus = [...totals].map(([menu, count]) => ({ menu, count }))
        .sort((a, b) => b.count - a.count || a.menu.localeCompare(b.menu, "ko")).slice(0, 3);
      const result: PotInsights = { openPots, popularMenus, sampleHistory };
      return Response.json(result, { headers });
    } catch {
      return Response.json({ error: "팟과 주문 이력을 불러오지 못했어요." }, { status: 503, headers });
    }
  };
}
