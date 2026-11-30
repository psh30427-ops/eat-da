import type { recommendPots } from "../features/recommendation/recommend";

export const recommendationsPath = "/api/recommendations";
export type RecommendationResults = ReturnType<typeof recommendPots>;
