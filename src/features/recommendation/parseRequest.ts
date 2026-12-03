import { SOCIAL_MANAGEMENT_PICKUP } from "@/domain/potPolicy"
import type { Criteria } from "./types/pot";

import { parsePickupTime } from "@/domain/pickupTime";

const koreanDigits = "영일이삼사오육칠팔구";

function amountFromText(amount: string): number {
  if (/^[\d,]+$/.test(amount)) return Number(amount.replaceAll(",", ""));

  const units = { 만: 10000, 천: 1000, 백: 100, 십: 10, "": 1 };
  let value = 0;
  for (const [, digit, unit, remainder] of amount.matchAll(/(\d+|[일이삼사오육칠팔구])?([만천백십])|(\d+|[일이삼사오육칠팔구])$/g)) {
    const quantity = digit ?? remainder;
    const count = !quantity ? 1 : /^\d+$/.test(quantity) ? Number(quantity) : koreanDigits.indexOf(quantity);
    value += count * units[(unit ?? "") as keyof typeof units];
  }
  return value;
}

export function parseRequest(text: string, now = Date.now()): Partial<Criteria> {
  const normalized = text.normalize("NFKC");
  const amounts = new Set(
    [...normalized.matchAll(/(?<![\d,.+\-])((?:\d+|[일이삼사오육칠팔구])?만(?:\s*(?:\d+|[일이삼사오육칠팔구])?[천백십])*|(?:(?:\d+|[일이삼사오육칠팔구])?[천백십]\s*)+(?:[일이삼사오육칠팔구]|\d+)?|\d{1,3}(?:,\d{3})+|\d+)\s*원/g)]
      .map(match => amountFromText(match[1].replace(/\s/g, "")))
      .filter(amount => Number.isSafeInteger(amount) && amount > 0),
  );
  const pickupZones = ([
    ["CLC 앞", /\bclc\b/i],
    ["기숙사", /기숙사/],
    ["일송기념도서관", /일송\s*기념\s*도서관|일송/],
    [SOCIAL_MANAGEMENT_PICKUP, /사회\s*경영관|창의관/],
    ["학생회관", /학생\s*회관|학관/],
  ] as const).filter(([, pattern]) => pattern.test(normalized));

  const mealStyles = ([
    ["따로 먹어요", /혼자|따로|각자|개별\s*식사/],
    ["같이 먹어요", /(?:같이|함께)\s*(?:먹|식사|밥\s*먹)|동반\s*식사/],
    ["상관없어요", /상관\s*없|아무거나|둘\s*다\s*(?:좋|괜찮)/],
  ] as const).filter(([, pattern]) => pattern.test(normalized));

  const conditions: Partial<Criteria> = {};
  if (amounts.size === 1) [conditions.budget] = amounts;
  if (pickupZones.length === 1) conditions.pickupZone = pickupZones[0][0];
  if (mealStyles.length === 1) conditions.mealStyle = mealStyles[0][0];
  const pickupTime = parsePickupTime(normalized, now);
  if (pickupTime !== undefined) conditions.targetPickupTime = pickupTime;
  return conditions;
}
