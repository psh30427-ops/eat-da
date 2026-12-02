import { deadlineTimestamp } from '@/domain/pickupTime'

export function toRecommendationPot(pot) {
  const deadline = deadlineTimestamp(pot.deadline)
  const pickupTime = deadlineTimestamp(pot.pickupTime)
  const prices = [pot.foodPrice, pot.deliveryFee, pot.serviceFee]
  if (!Number.isFinite(deadline) || !Number.isFinite(pickupTime) ||
      !prices.every(price => Number.isSafeInteger(price) && price >= 0)) return null

  const pickupZone = pot.place.startsWith('기숙사') ? '기숙사' : pot.place === 'CLC' ? 'CLC 앞' : pot.place
  return {
    id: String(pot.id),
    restaurant: pot.store,
    menu: pot.menu,
    foodPrice: pot.foodPrice,
    deliveryFee: pot.deliveryFee,
    serviceFee: pot.serviceFee,
    participants: pot.people,
    capacity: pot.maxPeople,
    pickupZone,
    mealStyle: pot.type === '같이 먹기' ? '같이 먹어요' : '따로 먹어요',
    deadline,
    pickupTime,
    status: pot.status === '모집 중' || pot.status === '마감 임박' ? 'recruiting' : 'closed',
  }
}
