import { SOCIAL_MANAGEMENT_PICKUP } from "@/domain/potPolicy"
import { seoulDateTime } from '@/domain/pickupTime'

export const initialPots = [
  { id: 1, foodPrice: 7600, deliveryFee: 3600, serviceFee: 300, store: '마라공방', menu: '마라탕 · 꿔바로우', category: '중식', type: '따로 먹기', place: '일송기념도서관', people: 2, maxPeople: 4, minOrder: 18000, currentAmount: 12500, deadline: '15:40', host: '마라러버', status: '모집 중', emoji: '🥘', color: 'peach', description: '마라탕 같이 주문해요! 각자 먹을 메뉴는 따로 담고 픽업존에서 받아가면 됩니다.' },
  { id: 2, foodPrice: 6700, deliveryFee: 2400, serviceFee: 300, store: '샐러디', menu: '우삼겹 웜볼 · 샐러드', category: '샐러드', type: '따로 먹기', place: SOCIAL_MANAGEMENT_PICKUP, people: 1, maxPeople: 3, minOrder: 15000, currentAmount: 9800, deadline: '16:00', host: '건강한한끼', status: '모집 중', emoji: '🥗', color: 'green', description: '가볍게 한 끼 먹을 분! 메뉴는 각자 선택해요.' },
  { id: 3, foodPrice: 6900, deliveryFee: 3200, serviceFee: 300, store: '맘스터치', menu: '싸이버거 세트', category: '패스트푸드', type: '같이 먹기', place: '학생회관', people: 3, maxPeople: 4, minOrder: 20000, currentAmount: 17400, deadline: '15:25', host: '버거킹아님', status: '마감 임박', emoji: '🍔', color: 'yellow', description: '학생회관에서 같이 먹어요. 한 자리 남았습니다!' },
  { id: 4, foodPrice: 6800, deliveryFee: 2800, serviceFee: 300, store: '역전우동', menu: '우동 · 돈까스', category: '일식', type: '따로 먹기', place: '기숙사 1관', people: 1, maxPeople: 4, minOrder: 16000, currentAmount: 7200, deadline: '17:10', host: '우동좋아', status: '모집 중', emoji: '🍜', color: 'cream', description: '저녁 메뉴 같이 주문하실 분 구합니다.' },
  { id: 5, foodPrice: 7200, deliveryFee: 3000, serviceFee: 300, store: '청년다방', menu: '차돌떡볶이', category: '분식', type: '같이 먹기', place: '일송기념도서관', people: 2, maxPeople: 4, minOrder: 22000, currentAmount: 14000, deadline: '17:30', host: '떡볶이수혈', status: '모집 중', emoji: '🍲', color: 'pink', description: '떡볶이 함께 나눠 먹어요. 편하게 참여해 주세요!' },
].map((pot, index) => ({
  ...pot,
  orderType: pot.type === '같이 먹기' ? 'FOOD_SHARE' : 'INDIVIDUAL',
  status: '모집 중',
  people: 1,
  currentAmount: pot.foodPrice,
  host: '전민규',
  hostId: 'u-mingyu',
  participants: [{ userId: 'u-mingyu', userName: '전민규', menu: pot.menu, foodPrice: pot.foodPrice }],
  deadline: seoulDateTime(Date.now() + (index + 2) * 60 * 60_000),
  pickupTime: seoulDateTime(Date.now() + (index + 2) * 60 * 60_000 + 30 * 60_000),
}))

export const categories = ['전체', '한식', '중식', '일식', '분식', '패스트푸드', '샐러드', '카페']
export const pickupPlaces = ['일송기념도서관', '학생회관', SOCIAL_MANAGEMENT_PICKUP, '기숙사 1관', '기숙사 2관', 'CLC 앞']
