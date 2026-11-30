import type { Criteria } from "../../types/pot";
import { weekdays } from "../../types/potInsights";
import { hasMultiplePickupTimes } from "./pickupTime";
import { parseRequest } from "./parseRequest";

type QuestionScope = { day?: number; period?: number };
export type MealQuestion = QuestionScope & { intent: "meal"; criteria: Partial<Criteria> };
type InsightsQuestion = (QuestionScope & { intent: "popular" | "open" }) | MealQuestion;

export function parseInsightsQuestion(input: string): InsightsQuestion | undefined {
  const text = input.normalize("NFKC").trim();
  const asksForPopularity = /인기|많이\s*(?:주문|시켜|먹)|주문(?:이|량이)?\s*많/.test(text);
  const asksForMeal = /(?:뭐|무엇|뭘|어떤\s*메뉴).*(?:먹|시킬|주문)|추천/.test(text);

  if (asksForPopularity || asksForMeal) {
    const days = weekdays.flatMap((day, index) => text.includes(day) ? [index] : []);
    const periods = [/아침/, /점심/, /낮|오후(?!\s*\d)/, /저녁|석식/, /야식|심야|새벽/]
      .flatMap((pattern, index) => pattern.test(text) ? [index] : []);
    if (days.length > 1 || periods.length > 1 || hasMultiplePickupTimes(text)) return undefined;
    const scope = { day: days[0], period: periods[0] };
    if (asksForPopularity) return { intent: "popular", ...scope };

    const criteria = parseRequest(text);
    if (/원/.test(text) && /\d\s*원|[천만백십]\s*원/.test(text) && criteria.budget === undefined) return undefined;
    return { intent: "meal", ...scope, criteria };
  }

  if (/팟/.test(text) && /지금|현재|모집|참여|열린/.test(text)) return { intent: "open" };
  return undefined;
}
