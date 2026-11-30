import { strict as assert } from "node:assert";
import { test } from "node:test";
import { parseRequest } from "../src/features/recommendation/parseRequest";

test("예시 문장에서 세 가지 추천 조건을 읽는다", () => {
  assert.deepEqual(parseRequest("8천 원으로 CLC 앞에서 혼자 먹고 싶어"), {
    budget: 8000, pickupZone: "CLC 앞", mealStyle: "따로 먹어요",
  });
});
test("쉼표가 있는 금액과 함께 식사를 읽는다", () => {
  assert.deepEqual(parseRequest("9,000원으로 기숙사 앞에서 함께 먹고 싶어요"), {
    budget: 9000, pickupZone: "기숙사", mealStyle: "같이 먹어요",
  });
});
test("한글 금액, 픽업존 별칭, 자유 식사 방식을 읽는다", () => {
  assert.deepEqual(parseRequest("만 이천오백 원으로 학관에서 식사 방식은 상관없어요"), {
    budget: 12500, pickupZone: "학생회관", mealStyle: "상관없어요",
  });
});
test("누락되거나 여러 후보가 있는 필드에는 값을 주지 않는다", () => {
  assert.deepEqual(parseRequest("기숙사에서 픽업하고 싶어요"), { pickupZone: "기숙사" });
  assert.deepEqual(parseRequest("8000원 또는 9000원, 기숙사나 CLC 앞, 같이 먹거나 따로 먹기"), {});
  assert.deepEqual(parseRequest("저녁 먹고 싶어요"), {});
});
test("같이 주문한다는 문장을 함께 식사한다는 뜻으로 처리하지 않는다", () => {
  assert.deepEqual(parseRequest("기숙사에서 같이 주문하고 각자 먹어요"), {
    pickupZone: "기숙사", mealStyle: "따로 먹어요",
  });
});

test("서울 날짜 경계에서 오늘 저녁 시각을 읽는다", () => {
  const now = Date.parse("2026-11-29T16:00:00Z");
  assert.deepEqual(parseRequest("오늘 저녁 7시쯤 CLC 앞에서 8천 원으로 혼자 먹고 싶어요", now), {
    budget: 8000, pickupZone: "CLC 앞", mealStyle: "따로 먹어요",
    targetPickupTime: Date.parse("2026-11-30T19:00:00+09:00"),
  });
  assert.equal(parseRequest("내일 오후 7시 반", now).targetPickupTime, Date.parse("2026-12-01T19:30:00+09:00"));
  assert.equal(parseRequest("오늘 19:15", now).targetPickupTime, Date.parse("2026-11-30T19:15:00+09:00"));
});

test("모호하거나 유효하지 않은 시간은 채우지 않는다", () => {
  for (const text of ["7시", "오늘 또는 내일 오후 7시", "오후 7시 또는 8시", "오후 7시 60분", "2시간 뒤"]) {
    assert.equal(parseRequest(text).targetPickupTime, undefined, text);
  }
});

test("오전·오후가 생략돼도 여러 시각 후보를 구분한다", async () => {
  const { hasMultiplePickupTimes } = await import("../src/features/recommendation/pickupTime");
  assert.equal(hasMultiplePickupTimes("7시나 8시"), true);
  assert.equal(hasMultiplePickupTimes("저녁 7시 반"), false);
  assert.equal(parseRequest("저녁 7시나 8시").targetPickupTime, undefined);
});
