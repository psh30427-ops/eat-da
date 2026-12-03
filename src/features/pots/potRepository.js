// 현재는 화면 개발을 위한 localStorage 기반 임시 API입니다.
// 실제 백엔드가 준비되면 이 파일의 함수 내부를 fetch 요청으로 교체하면 됩니다.
import { initialPots } from './seedPots'
import { isPotCapacity, POT_PICKUP_ZONES, SOCIAL_MANAGEMENT_PICKUP } from '@/domain/potPolicy'
import { deadlineTimestamp } from '@/domain/pickupTime'

export function isPotOpen(pot, now = Date.now()) {
  const deadline = deadlineTimestamp(pot.deadline)
  return !pot.orderId && ['모집 중', '마감 임박'].includes(pot.status) && pot.people < pot.maxPeople &&
    (deadline === undefined || deadline > now)
}

const STORAGE_KEY = 'itda-pots-v1'
const read = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialPots))
      return initialPots
    }
    const pots = JSON.parse(saved)
    if (!Array.isArray(pots)) return initialPots
    const migrated = pots.map(pot => {
      const canonicalPlace = pot.place === '창의관' ? SOCIAL_MANAGEMENT_PICKUP : pot.place === '기숙사 정문' ? '기숙사 1관' : pot.place === 'CLC' ? 'CLC 앞' : pot.place
      const seed = initialPots.find(item => item.id === pot.id)
      if (!seed || pot.pickupTime) return canonicalPlace === pot.place ? pot : { ...pot, place: canonicalPlace }
      const participants = (pot.participants?.length ? pot.participants : seed.participants)
        .map(participant => ({
          ...participant,
          menu: participant.menu || pot.menu,
          foodPrice: participant.foodPrice || pot.foodPrice,
        }))
      return {
        ...pot, host: seed.host, hostId: seed.hostId, orderType: seed.orderType,
        place: canonicalPlace,
        deadline: seed.deadline, pickupTime: seed.pickupTime, participants,
        people: participants.length,
        currentAmount: participants.reduce((sum, participant) => sum + participant.foodPrice, 0),
      }
    })
    if (migrated.some((pot, index) => pot !== pots[index])) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated))
    }
    return migrated
  } catch {
    return initialPots
  }
}
const write = (pots) => localStorage.setItem(STORAGE_KEY, JSON.stringify(pots))

export async function getPots() {
  return read()
}
export async function getPot(id) {
  return read().find((pot) => pot.id === Number(id))
}
export async function createPot(payload, user) {
  if (!user?.id) throw new Error('로그인 후 팟을 만들 수 있어요.')
  if (!isPotCapacity(payload.maxPeople) || !Object.hasOwn(POT_PICKUP_ZONES, payload.place)) {
    throw new Error('픽업 장소와 모집 인원(2~8명)을 확인해 주세요.')
  }
  if (!['INDIVIDUAL', 'MIN_ORDER', 'FOOD_SHARE'].includes(payload.orderType)) {
    throw new Error('공동배달 방식을 선택해 주세요.')
  }
  const deadline = deadlineTimestamp(payload.deadline)
  const pickupTime = deadlineTimestamp(payload.pickupTime)
  if (!Number.isFinite(deadline) || !Number.isFinite(pickupTime) || deadline <= Date.now() || pickupTime <= deadline) {
    throw new Error('모집 마감은 현재 이후, 픽업은 모집 마감 이후로 설정해 주세요.')
  }
  if (!Number.isSafeInteger(payload.foodPrice) || payload.foodPrice <= 0 ||
      ![payload.deliveryFee, payload.serviceFee].every(price => Number.isSafeInteger(price) && price >= 0)) {
    throw new Error('음식값, 배달비, 이용료를 확인해 주세요.')
  }
  const pots = read()
  const pot = {
    ...payload,
    id: Date.now(),
    people: 1,
    currentAmount: payload.foodPrice,
    status: '모집 중',
    host: user.name,
    hostId: user.id,
    participants: [{ userId: user.id, userName: user.name, menu: payload.menu, foodPrice: payload.foodPrice }],
    emoji: payload.emoji || '🍱',
    color: 'lavender',
  }
  write([pot, ...pots])
  return pot
}
export async function joinPot(id, user, selection = {}) {
  if (!user?.id) throw new Error('로그인 후 참여할 수 있어요.')
  const pots = read()
  const target = pots.find(pot => pot.id === Number(id))
  if (!target) throw new Error('팟을 찾을 수 없습니다.')
  const participants = target.participants ?? []
  if (participants.some(participant => participant.userId === user.id)) return target
  if (target.people >= target.maxPeople) throw new Error('모집 인원이 모두 찼습니다.')
  if (!isPotOpen(target)) throw new Error('모집이 마감된 팟입니다.')

  const isShared = target.orderType === 'FOOD_SHARE'
  const menu = isShared ? target.menu : selection.menu?.trim()
  const foodPrice = isShared ? target.foodPrice : Number(selection.foodPrice)
  if (!menu || !Number.isSafeInteger(foodPrice) || foodPrice <= 0) {
    throw new Error('참여할 메뉴와 음식값을 입력해 주세요.')
  }

  const people = target.people + 1
  const next = {
    ...target,
    people,
    participants: [...participants, { userId: user.id, userName: user.name, menu, foodPrice }],
    currentAmount: target.currentAmount + foodPrice,
    status: people >= target.maxPeople ? '모집 완료' : target.status,
  }
  write(pots.map(pot => pot.id === target.id ? next : pot))
  return next
}

export function linkPotToOrder(id, orderId) {
  const pots = read()
  write(pots.map(pot => pot.id === Number(id) ? { ...pot, orderId, status: '모집 완료' } : pot))
}
