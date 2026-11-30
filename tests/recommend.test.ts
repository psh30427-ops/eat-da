import { strict as assert } from "node:assert";
import { test } from "node:test";
import { recommendPots } from "../src/features/recommendation/recommend";
import type { Criteria, Pot } from "../src/types/pot";

const criteria: Criteria = { budget: 8000, pickupZone: "CLC 앞", mealStyle: "따로 먹어요" };
const pot: Pot = {
  id: "toast", restaurant: "캠퍼스 토스트", menu: "햄치즈 토스트", foodPrice: 4800,
  deliveryFee: 3000, serviceFee: 300, participants: 2, capacity: 4,
  pickupZone: "CLC 앞", mealStyle: "따로 먹어요", deadline: 200, pickupTime: 300,
  status: "recruiting",
};

test("예산을 초과한 팟은 제외한다", () => {
  assert.deepEqual(recommendPots({ ...criteria, budget: 6099 }, [pot], 100), []);
});
test("마감됐거나 정원이 찬 팟은 제외한다", () => {
  assert.deepEqual(recommendPots(criteria, [
    { ...pot, deadline: 100 }, { ...pot, participants: 4 }, { ...pot, status: "closed" },
  ], 100), []);
});
test("식사 방식이 일치하거나 선택 가능하면 추천한다", () => {
  assert.deepEqual(recommendPots(criteria, [
    { ...pot, id: "together", mealStyle: "같이 먹어요" },
    { ...pot, id: "either", mealStyle: "상관없어요" }, pot,
  ], 100).map(result => result.pot.id), ["either", "toast"]);
});
test("픽업존과 맞는 결과가 없으면 빈 배열을 반환한다", () => {
  assert.deepEqual(recommendPots({ ...criteria, pickupZone: "기숙사" }, [pot], 100), []);
});
test("본인을 포함해 배달비를 나누고 음식값과 이용료를 합산한다", () => {
  const [result] = recommendPots({ ...criteria, budget: 6100 }, [pot], 100);
  assert.equal(result.splitCount, 3);
  assert.equal(result.deliveryShare, 1000);
  assert.equal(result.total, 6100);
});
test("예상 총액을 기준으로 최대 3개를 추천한다", () => {
  const candidates = [4, 2, 1, 3].map(price => ({
    ...pot, id: String(price), foodPrice: price * 1000,
  }));
  assert.deepEqual(recommendPots(criteria, candidates, 100).map(result => result.pot.id), ["1", "2", "3"]);
});

test("픽업 희망 시간의 앞뒤 30분 이내만 추천한다", () => {
  const minute = 60_000;
  const targetPickupTime = 60 * minute;
  const candidates = [-31, -30, 0, 30, 31].map(offset => ({
    ...pot, id: String(offset), pickupTime: targetPickupTime + offset * minute,
  }));
  const results = recommendPots({ ...criteria, targetPickupTime }, candidates, 100);
  assert.deepEqual(results.map(result => result.pot.id), ["-30", "0", "30"]);
  assert.ok(results.every(result => result.reasons.includes("픽업 시간 일치")));
});
