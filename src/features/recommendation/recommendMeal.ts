import type { Pot } from "../../types/pot";
import { periods } from "../../types/potInsights";
import type { MealQuestion } from "./parseInsightsQuestion";
import { parseSeoulDateTime, seoulDateTime, seoulDay } from "./pickupTime";
import { recommendPots } from "./recommend";

export function mealPickupDate(question: MealQuestion, now = Date.now()): string | undefined {
  if (question.day === undefined) {
    return question.criteria.targetPickupTime === undefined
      ? undefined
      : seoulDateTime(question.criteria.targetPickupTime).slice(0, 10);
  }
  const today = new Date(seoulDay(now) + "T00:00:00Z").getUTCDay();
  return seoulDay(now, (question.day - today + 7) % 7);
}

export function recommendMeal(question: MealQuestion, pots: readonly Pot[], now = Date.now()) {
  const { criteria } = question;
  const targetDay = mealPickupDate(question, now);
  const period = question.period === undefined ? undefined : periods[question.period];

  return pots.flatMap(pot => {
    const localPickup = seoulDateTime(pot.pickupTime);
    if (pot.pickupTime < now || (targetDay && !localPickup.startsWith(targetDay))) return [];
    if (criteria.pickupZone && criteria.pickupZone !== pot.pickupZone) return [];
    if (period) {
      const hour = Number(localPickup.slice(11, 13));
      const matches = period.from < period.until
        ? hour >= period.from && hour < period.until
        : hour >= period.from || hour < period.until;
      if (!matches) return [];
    }
    return recommendPots({
      budget: criteria.budget ?? Number.MAX_SAFE_INTEGER,
      pickupZone: pot.pickupZone,
      mealStyle: criteria.mealStyle ?? "상관없어요",
      targetPickupTime: criteria.targetPickupTime !== undefined && targetDay
        ? parseSeoulDateTime(targetDay + seoulDateTime(criteria.targetPickupTime).slice(10))
        : criteria.targetPickupTime,
    }, [pot], now);
  }).sort((a, b) => a.total - b.total || a.pot.deadline - b.pot.deadline).slice(0, 3);
}
