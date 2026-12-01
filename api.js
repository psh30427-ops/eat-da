// 현재는 화면 개발을 위한 localStorage 기반 임시 API입니다.
// 실제 백엔드가 준비되면 이 파일의 함수 내부를 fetch 요청으로 교체하면 됩니다.
import { initialPots } from './data'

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
export async function createPot(payload) {
  const pots = read()
  const pot = {
    ...payload,
    id: Date.now(),
    people: 1,
    currentAmount: Number(payload.currentAmount || 0),
    status: '모집 중',
    host: '나',
    emoji: payload.emoji || '🍱',
    color: 'lavender',
  }
  write([pot, ...pots])
  return pot
}
export async function joinPot(id) {
  const pots = read()
  const target = pots.find((pot) => pot.id === Number(id))
  if (!target) throw new Error('팟을 찾을 수 없습니다.')
  if (target.people >= target.maxPeople) throw new Error('모집 인원이 모두 찼습니다.')
  if (target.status === '모집 완료') throw new Error('모집이 마감된 팟입니다.')
  const updated = pots.map((pot) => pot.id === target.id
    ? { ...pot, people: pot.people + 1, status: pot.people + 1 >= pot.maxPeople ? '모집 완료' : pot.status }
    : pot)
  write(updated)
  return updated.find((pot) => pot.id === Number(id))
}
