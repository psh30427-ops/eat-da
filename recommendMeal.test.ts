import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { Pot } from "../src/types/pot";
import { parseInsightsQuestion } from "../src/features/recommendation/parseInsightsQuestion";
import { recommendMeal } from "../src/features/recommendation/recommendMeal";

test("요일, 시간대, 픽업존, 예상 총액이 맞는 팟만 추천한다", () => {
  const now = Date.parse("2026-11-30T10:00:00+09:00");
  const question = parseInsightsQuestion("금요일 저녁에 기숙사에서 9천 원 안으로 뭐 먹을까?");
  assert.ok(question?.intent === "meal");
  const pot: Pot = {
    id: "pizza", restaurant: "동네 피자", menu: "페퍼로니 피자", foodPrice: 6900,
    deliveryFee: 3000, serviceFee: 300, participants: 2, capacity: 4,
    pickupZone: "기숙사", mealStyle: "같이 먹어요", status: "recruiting",
    deadline: Date.parse("2026-12-04T18:30:00+09:00"),
    pickupTime: Date.parse("2026-12-04T19:00:00+09:00"),
  };
  const others: Pot[] = [
    { ...pot, id: "too-expensive", foodPrice: 8000 },
    { ...pot, id: "other-zone", pickupZone: "CLC 앞" },
    { ...pot, id: "later-friday", pickupTime: pot.pickupTime + 7 * 86_400_000 },
    { ...pot, id: "wrong-period", pickupTime: pot.pickupTime + 3 * 3_600_000 },
    { ...pot, id: "full", participants: 4 },
  ];
  assert.deepEqual(recommendMeal(question, [pot, ...others], now).map(result => result.total), [8200]);
  assert.deepEqual(recommendMeal(question, others, now), []);
});
