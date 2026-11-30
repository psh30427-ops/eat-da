import { parseRequest } from "./parseRequest";

const koreanCounts = new Map(
  ["한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"]
    .map((word, index) => [word, index + 1]),
);

export function parseRecruitment(text: string, now = Date.now()) {
  const { pickupZone, mealStyle, targetPickupTime } = parseRequest(text, now);
  const counts = new Set(
    Array.from(
      text.normalize("NFKC").matchAll(/((?<![\d.,+\-])\d+|(?<![가-힣])(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열))\s*명/g),
      ([, count]) => koreanCounts.get(count) ?? Number(count),
    ),
  );
  const [count] = counts;
  const people = counts.size === 1 && Number.isSafeInteger(count) && count > 0 ? count : undefined;
  return { pickupZone, mealStyle, targetPickupTime, people };
}
