import { strict as assert } from "node:assert";
import { test } from "node:test";
import { parseRecruitment } from "../src/features/recommendation/parseRecruitment";

test("모집 조건 네 가지를 추출한다", () => {
  const now = Date.parse("2026-11-30T10:00:00+09:00");
  assert.deepEqual(parseRecruitment("내일 저녁 7시 CLC 앞에서 3명, 각자 먹기", now), {
    pickupZone: "CLC 앞",
    mealStyle: "따로 먹어요",
    targetPickupTime: Date.parse("2026-12-01T19:00:00+09:00"),
    people: 3,
  });
});

test("모호하거나 유효하지 않은 모집 인원을 비워 둔다", () => {
  for (const query of ["3명 또는 4명", "0명", "1.5명", "-2명", "기숙사"]) {
    assert.equal(parseRecruitment(query).people, undefined, query);
  }
});

test("한글로 쓴 모집 인원을 읽고 서로 다른 후보는 비워 둔다", () => {
  assert.equal(parseRecruitment("세 명 모집").people, 3);
  assert.equal(parseRecruitment("총3명 또는 세 명").people, 3);
  assert.equal(parseRecruitment("세 명이나 4명").people, undefined);
});
