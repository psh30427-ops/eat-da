import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPot, joinPot, getPot } from '../potRepository'
import { seoulDateTime } from '@/domain/pickupTime'

const host = { id: 'host', name: '팟장' }
const guest = { id: 'guest', name: '참여자' }

beforeEach(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

function payload(orderType: 'INDIVIDUAL' | 'FOOD_SHARE') {
  const now = Date.now()
  return {
    store: '테스트 식당', menu: '팟장 메뉴', category: '한식', type: '같이 먹기',
    orderType, place: 'CLC', maxPeople: 3, minOrder: 15000,
    foodPrice: 7000, deliveryFee: 3000, serviceFee: 300,
    deadline: seoulDateTime(now + 60 * 60_000),
    pickupTime: seoulDateTime(now + 90 * 60_000),
  }
}

describe('팟 참여 메뉴와 가격', () => {
  it('식사 방식과 관계없이 각자 메뉴 주문에서는 참여자의 실제 메뉴와 금액을 저장한다', async () => {
    const pot = await createPot(payload('INDIVIDUAL'), host)
    await expect(joinPot(pot.id, guest)).rejects.toThrow('참여할 메뉴')
    const joined = await joinPot(pot.id, guest, { menu: '참여자 메뉴', foodPrice: 11000 })
    expect(joined.participants[1]).toMatchObject({ menu: '참여자 메뉴', foodPrice: 11000 })
    expect(joined.currentAmount).toBe(18000)
    expect((await getPot(pot.id)).orderType).toBe('INDIVIDUAL')
  })

  it('한 메뉴 나눔형은 공통 메뉴와 기준 금액으로 참여시킨다', async () => {
    const pot = await createPot(payload('FOOD_SHARE'), host)
    const joined = await joinPot(pot.id, guest)
    expect(joined.participants[1]).toMatchObject({ menu: '팟장 메뉴', foodPrice: 7000 })
    expect(joined.currentAmount).toBe(14000)
  })
})
