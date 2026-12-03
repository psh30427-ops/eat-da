import type { PickupZoneId } from './types'

export const SOCIAL_MANAGEMENT_PICKUP = '사회 경영관 앞'

export const POT_PICKUP_ZONES = {
  '일송기념도서관': 'ILSUNG_LIBRARY',
  '학생회관': 'STUDENT_UNION',
  [SOCIAL_MANAGEMENT_PICKUP]: 'CHANGUI_HALL',
  '기숙사 정문': 'DORM_1',
  '기숙사 1관': 'DORM_1',
  '기숙사 2관': 'DORM_2',
  'CLC': 'CLC_FRONT',
  'CLC 앞': 'CLC_FRONT',
} satisfies Record<string, PickupZoneId>

export const MIN_POT_PEOPLE = 2
export const MAX_POT_PEOPLE = 8
export const POT_CAPACITIES = [2, 3, 4, 5, 6, 7, 8]

export function isPotCapacity(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_POT_PEOPLE && value <= MAX_POT_PEOPLE
}
