import { SOCIAL_MANAGEMENT_PICKUP } from "@/domain/potPolicy"
export const pickupZones = ["CLC 앞", "기숙사", "학생회관", "일송기념도서관", SOCIAL_MANAGEMENT_PICKUP] as const;
export const mealStyles = ["따로 먹어요", "같이 먹어요", "상관없어요"] as const;

export type Pot = {
  id: string;
  restaurant: string;
  menu: string;
  foodPrice: number;
  deliveryFee: number;
  serviceFee: number;
  participants: number;
  capacity: number;
  pickupZone: typeof pickupZones[number];
  mealStyle: typeof mealStyles[number];
  deadline: number;
  pickupTime: number;
  status: "recruiting" | "closed";
};

export type Criteria = {
  budget: number;
  targetPickupTime?: number;
  pickupZone: Pot["pickupZone"];
  mealStyle: Pot["mealStyle"];
};
