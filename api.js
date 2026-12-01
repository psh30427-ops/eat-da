// 현재는 화면 개발을 위한 localStorage 기반 임시 API입니다.
// 실제 백엔드가 준비되면 이 파일의 함수 내부를 fetch 요청으로 교체하면 됩니다.
import { initialPots } from './data'
import { isPotCapacity, POT_PICKUP_ZONES } from './src/domain/potPolicy'
import { deadlineTimestamp } from './src/features/recommendation/teamPots'

export function isPotOpen(pot, now = Date.now()) {
  const deadline = deadlineTimestamp(pot.deadline)
  return !pot.orderId && ['모집 중', '마감 임박'].includes(pot.status) && pot.people < pot.maxPeople &&
    (deadline === undefined || deadline > now)
}

const STORAGE_KEY = 'itda-pots-v1'
const read = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : initialPots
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
    participants: [{ userId: user.id, userName: user.name }],
    emoji: payload.emoji || '🍱',
    color: 'lavender',
  }
  write([pot, ...pots])
  return pot
}
export async function joinPot(id, user) {
  if (!user?.id) throw new Error('로그인 후 참여할 수 있어요.')
  const pots = read()
  const target = pots.find(pot => pot.id === Number(id))
  if (!target) throw new Error('팟을 찾을 수 없습니다.')
  const participants = target.participants ?? []
  if (participants.some(participant => participant.userId === user.id)) return target
  if (target.people >= target.maxPeople) throw new Error('모집 인원이 모두 찼습니다.')
  if (!isPotOpen(target)) throw new Error('모집이 마감된 팟입니다.')

  const people = target.people + 1
  const next = {
    ...target,
    people,
    participants: [...participants, { userId: user.id, userName: user.name }],
    currentAmount: target.currentAmount + (target.foodPrice ?? 0),
    status: people >= target.maxPeople ? '모집 완료' : target.status,
  }
  write(pots.map(pot => pot.id === target.id ? next : pot))
  return next
}

export function linkPotToOrder(id, orderId) {
  const pots = read()
  write(pots.map(pot => pot.id === Number(id) ? { ...pot, orderId, status: '모집 완료' } : pot))
}
