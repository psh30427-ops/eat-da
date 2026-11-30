import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createRecommendationHandler } from "../server/recommendations";
import type { Pot } from "../src/types/pot";

const now = Date.now();
const pot: Pot = {
  id: "team-pot", restaurant: "캠퍼스 토스트", menu: "햄치즈 토스트", foodPrice: 4800,
  deliveryFee: 3000, serviceFee: 300, participants: 2, capacity: 4,
  pickupZone: "CLC 앞", mealStyle: "따로 먹어요", status: "recruiting",
  deadline: now + 3_600_000, pickupTime: now + 7_200_000,
};
const query = () => new URLSearchParams({ budget: "8000", pickupZone: pot.pickupZone, mealStyle: pot.mealStyle });

test("주입된 팟 목록으로 JSON 추천 결과를 반환한다", async () => {
  const handler = createRecommendationHandler(async () => [pot]);
  const response = await handler("GET", query());
  assert.equal(response.status, 200);
  const { results } = await response.json();
  assert.equal(results[0].pot.id, "team-pot");
  assert.equal(results[0].total, 6100);
});

test("예산과 픽업 시간에 맞는 팟이 없으면 빈 목록을 반환한다", async () => {
  const handler = createRecommendationHandler(() => [pot]);
  const params = query();
  params.set("targetPickupTime", String(pot.pickupTime + 31 * 60_000));
  assert.deepEqual(await (await handler("GET", params)).json(), { results: [] });
});

test("잘못된 조건은 팟 목록을 조회하기 전에 거절한다", async () => {
  const handler = createRecommendationHandler(() => assert.fail("unexpected data fetch"));
  const invalid = query();
  invalid.set("budget", "-1");
  assert.equal((await handler("GET", invalid)).status, 400);
  const response = await handler("POST", query());
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("Allow"), "GET");
});

test("팟 목록 조회가 실패하면 503을 반환한다", async () => {
  const handler = createRecommendationHandler(async () => { throw new Error("data source unavailable"); });
  assert.equal((await handler("GET", query())).status, 503);
});
