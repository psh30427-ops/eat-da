import type { Criteria, Pot } from "./types/pot";

import { floorTo10 } from "../../domain/settlement";
import { pickupTolerance } from "@/domain/pickupTime";

export function recommendPots(criteria: Criteria, pots: readonly Pot[], now = Date.now()) {
  return pots
    .filter(pot =>
      pot.status === "recruiting" && pot.deadline > now &&
      (criteria.targetPickupTime === undefined ||
        (pot.pickupTime >= now && Math.abs(pot.pickupTime - criteria.targetPickupTime) <= pickupTolerance)) &&
      pot.participants < pot.capacity && pot.pickupZone === criteria.pickupZone &&
      (criteria.mealStyle === "상관없어요" || pot.mealStyle === "상관없어요" || pot.mealStyle === criteria.mealStyle),
    )
    .map(pot => {
      const splitCount = pot.participants + 1;
      const deliveryShare = floorTo10(pot.deliveryFee / splitCount);
      const total = pot.foodPrice + deliveryShare + pot.serviceFee;
      const reasons = ["예산 이내", "픽업존 일치"];
      if (criteria.mealStyle !== "상관없어요") {
        reasons.push(pot.mealStyle === criteria.mealStyle ? "식사 방식 일치" : "식사 방식 선택 가능");
      }
      if (criteria.targetPickupTime !== undefined) reasons.push("픽업 시간 일치");
      return { pot, splitCount, deliveryShare, total, reasons };
    })
    .filter(result => result.total <= criteria.budget)
    .sort((a, b) => a.total - b.total || a.pot.deadline - b.pot.deadline)
    .slice(0, 3);
}
