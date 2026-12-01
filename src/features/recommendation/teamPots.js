import { parseSeoulDateTime, seoulDateTime } from './pickupTime'

export function formatSchedule(value) {
  return value?.replace('T', ' ')
}

export function defaultSchedule() {
  const now = Date.now()
  return {
    deadline: seoulDateTime(now + 60 * 60_000),
    pickupTime: seoulDateTime(now + 90 * 60_000),
  }
}

export function deadlineTimestamp(value) {
  return /^\d{4}-\d{2}-\d{2}T/.test(value ?? '') ? parseSeoulDateTime(value) : undefined
}

export function toRecommendationPot(pot) {
  const deadline = deadlineTimestamp(pot.deadline)
  const pickupTime = deadlineTimestamp(pot.pickupTime)
  const prices = [pot.foodPrice, pot.deliveryFee, pot.serviceFee]
  if (!Number.isFinite(deadline) || !Number.isFinite(pickupTime) ||
      !prices.every(price => Number.isSafeInteger(price) && price >= 0)) return null

  const pickupZone = { CLC: 'CLC 앞', '기숙사 정문': '기숙사' }[pot.place] ?? pot.place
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
