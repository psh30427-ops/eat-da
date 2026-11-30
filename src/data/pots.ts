import type { Pot } from "../types/pot";

import { minute, parseSeoulDateTime, seoulDay } from "../features/recommendation/pickupTime";

const now = Date.now();
function schedule(clock: string) {
  const today = parseSeoulDateTime(seoulDay(now) + "T" + clock);
  const pickupTime = today - 20 * minute > now
    ? today
    : parseSeoulDateTime(seoulDay(now, 1) + "T" + clock);
  return { pickupTime, deadline: pickupTime - 20 * minute };
}
const base = {
  deliveryFee: 3000, serviceFee: 300, participants: 2, capacity: 4,
  pickupZone: "CLC 앞", mealStyle: "따로 먹어요", status: "recruiting",
  ...schedule("19:00"),
} satisfies Omit<Pot, "id" | "restaurant" | "menu" | "foodPrice">;
 
export const pots: Pot[] = [
  { ...base, id: "toast", restaurant: "캠퍼스 토스트", menu: "햄치즈 토스트", foodPrice: 4800 },
  { ...base, ...schedule("20:00"), id: "bowl", restaurant: "한 끼 덮밥", menu: "닭고기 덮밥", foodPrice: 6500 },
  { ...base, ...schedule("18:45"), id: "salad", restaurant: "초록 식탁", menu: "닭가슴살 샐러드", foodPrice: 5900, mealStyle: "상관없어요" },
  { ...base, id: "pizza", restaurant: "동네 피자", menu: "페퍼로니 피자 1인분", foodPrice: 6900, pickupZone: "기숙사", mealStyle: "같이 먹어요" },
  { ...base, id: "kimbap", restaurant: "소담분식", menu: "참치김밥", foodPrice: 4600, pickupZone: "학생회관" },
];
