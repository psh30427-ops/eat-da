import { recommendPots } from "../src/features/recommendation/recommend";
import { mealStyles, pickupZones, type Criteria, type Pot } from "../src/types/pot";

export type PotSource = () => readonly Pot[] | Promise<readonly Pot[]>;

const headers = { "Cache-Control": "no-store" };

function matches<T extends string>(value: string | null, options: readonly T[]): value is T {
  return options.some(option => value === option);
}

function positiveInteger(value: string | null): number | undefined {
  if (value === null || !/^\d+$/.test(value)) return undefined;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

export function createRecommendationHandler(loadPots: PotSource) {
  return async (method: string, query: URLSearchParams): Promise<Response> => {
    if (method !== "GET") {
      return Response.json({ error: "GET 요청만 지원합니다." }, {
        status: 405, headers: { ...headers, Allow: "GET" },
      });
    }

    const budget = positiveInteger(query.get("budget"));
    const pickupZone = query.get("pickupZone");
    const mealStyle = query.get("mealStyle");
    const targetPickupTime = positiveInteger(query.get("targetPickupTime"));
    if (
      budget === undefined || !matches(pickupZone, pickupZones) || !matches(mealStyle, mealStyles) ||
      (query.has("targetPickupTime") && (targetPickupTime === undefined || targetPickupTime > 8.64e15)) ||
      ["budget", "pickupZone", "mealStyle", "targetPickupTime"].some(key => query.getAll(key).length > 1)
    ) {
      return Response.json({ error: "추천 조건을 확인해 주세요." }, { status: 400, headers });
    }

    const criteria: Criteria = { budget, pickupZone, mealStyle, targetPickupTime };
    try {
      const pots = await loadPots();
      return Response.json({ results: recommendPots(criteria, pots) }, { headers });
    } catch {
      return Response.json({ error: "팟 목록을 불러오지 못했어요." }, { status: 503, headers });
    }
  };
}
