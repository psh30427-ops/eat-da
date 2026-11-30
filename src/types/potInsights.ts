import type { Pot } from "./pot";

export const potInsightsPath = "/api/pot-insights";
export const weekdays = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"] as const;
export const periods = [
  { label: "아침 (06~10시)", from: 6, until: 11 },
  { label: "점심 (11~14시)", from: 11, until: 15 },
  { label: "오후 (15~16시)", from: 15, until: 17 },
  { label: "저녁 (17~20시)", from: 17, until: 21 },
  { label: "야식 (21~05시)", from: 21, until: 6 },
] as const;

export type OrderCount = { menu: string; orderedAt: string; count: number };
export type PotInsights = { openPots: Pot[]; popularMenus: { menu: string; count: number }[]; sampleHistory: boolean };
