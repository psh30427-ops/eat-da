import { strict as assert } from "node:assert";
import { test } from "node:test";
import { parseInsightsQuestion } from "../src/features/recommendation/parseInsightsQuestion";

test("인기 메뉴 질문에서 요일과 시간대를 추출한다", () => {
  assert.deepEqual(parseInsightsQuestion("금요일 저녁에 뭐가 인기야?"), { intent: "popular", day: 5, period: 3 });
});

test("현재 참여할 수 있는 팟을 묻는 질문을 구분한다", () => {
  assert.deepEqual(parseInsightsQuestion("지금 참여할 수 있는 팟 있어?"), { intent: "open" });
});

test("여러 요일이나 시간대를 지정하면 직접 선택하도록 안내할 수 있다", () => {
  assert.equal(parseInsightsQuestion("금요일이나 토요일 저녁에 뭐가 인기야?"), undefined);
  assert.equal(parseInsightsQuestion("금요일 점심이나 저녁에 뭐가 인기야?"), undefined);
});

test("식사 추천 질문에서 요일, 시간대, 장소와 예산을 추출한다", () => {
  assert.deepEqual(parseInsightsQuestion("금요일 저녁에 기숙사에서 9천 원 안으로 뭐 먹을까?"), {
    intent: "meal", day: 5, period: 3, criteria: { pickupZone: "기숙사", budget: 9000 },
  });
});
