import type { Criteria } from "../../types/pot";
import { recommendationsPath, type RecommendationResults } from "../../types/recommendations";

export async function fetchRecommendations(criteria: Criteria, signal: AbortSignal): Promise<RecommendationResults> {
  const query = new URLSearchParams({
    budget: String(criteria.budget),
    pickupZone: criteria.pickupZone,
    mealStyle: criteria.mealStyle,
  });
  if (criteria.targetPickupTime !== undefined) query.set("targetPickupTime", String(criteria.targetPickupTime));

  const response = await fetch(recommendationsPath + "?" + query, { signal });
  if (!response.ok) throw new Error("Recommendation request failed: " + response.status);
  const data: { results: RecommendationResults } = await response.json();
  return data.results;
}
