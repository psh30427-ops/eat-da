export interface StoreMenuOption {
  id: string;
  name: string;
  price: number;
}

export interface StorePreset {
  name: string;
  category: string;
  deliveryFee: number;
  soloDeliveryFee: number;
  minOrderAmount: number;
  menus: StoreMenuOption[];
}

export const HALLYM_STORE_PRESETS: StorePreset[] = [
  {
    name: '동대문엽기떡볶이 춘천한림점',
    category: '분식 · 떡볶이',
    deliveryFee: 3500,
    soloDeliveryFee: 3500,
    minOrderAmount: 18000,
    menus: [
      { id: 'yupdduk-1', name: '엽기떡볶이 (착한맛/초보맛)', price: 14000 },
      { id: 'yupdduk-2', name: '엽기 로제떡볶이', price: 16000 },
      { id: 'yupdduk-3', name: '주먹김밥 + 계란찜 세트', price: 4500 },
      { id: 'yupdduk-4', name: '모듬튀김 (김말이·오징어·야채)', price: 3500 },
      { id: 'yupdduk-5', name: '중국당면 사리 + 쿨피스', price: 4500 },
    ],
  },
  {
    name: 'BHC치킨 춘천교동점',
    category: '치킨',
    deliveryFee: 3800,
    soloDeliveryFee: 4000,
    minOrderAmount: 20000,
    menus: [
      { id: 'bhc-1', name: '뿌링클 한마리', price: 21000 },
      { id: 'bhc-2', name: '맛초킹 한마리', price: 21000 },
      { id: 'bhc-3', name: '골드킹 콤보', price: 23000 },
      { id: 'bhc-4', name: '달콤바삭 치즈볼 (5개)', price: 5500 },
      { id: 'bhc-5', name: '뿌링소떡 + 콜라 1.25L', price: 6500 },
    ],
  },
  {
    name: '맘스터치 한림대점',
    category: '버거 · 패스트푸드',
    deliveryFee: 3300,
    soloDeliveryFee: 3800,
    minOrderAmount: 14000,
    menus: [
      { id: 'moms-1', name: '싸이버거 세트', price: 7300 },
      { id: 'moms-2', name: '딥치즈버거 세트', price: 7900 },
      { id: 'moms-3', name: '화이트갈릭버거 세트', price: 8100 },
      { id: 'moms-4', name: '후라이드 싸이순살 (중)', price: 11900 },
      { id: 'moms-5', name: '케이준양념감자 (L) + 치즈스틱', price: 4900 },
    ],
  },
  {
    name: '메가MGC커피 한림대점',
    category: '카페 · 디저트',
    deliveryFee: 2400,
    soloDeliveryFee: 3200,
    minOrderAmount: 12000,
    menus: [
      { id: 'mega-1', name: '아이스 아메리카노 (L) 2잔', price: 4000 },
      { id: 'mega-2', name: '딸기라떼 + 플레인 크로플', price: 6700 },
      { id: 'mega-3', name: '바닐라라떼 + 감자빵', price: 6900 },
      { id: 'mega-4', name: '큐브라떼', price: 4200 },
      { id: 'mega-5', name: '메가초코 + 허니브레드', price: 8300 },
    ],
  },
  {
    name: '탕화쿵푸 마라탕 강원대점',
    category: '중식 · 마라탕',
    deliveryFee: 3500,
    soloDeliveryFee: 3800,
    minOrderAmount: 16000,
    menus: [
      { id: 'mala-1', name: '마라탕 1인 (2단계)', price: 11500 },
      { id: 'mala-2', name: '마라샹궈 1인', price: 14000 },
      { id: 'mala-3', name: '꿔바로우 (소)', price: 9000 },
      { id: 'mala-4', name: '계란볶음밥', price: 7500 },
      { id: 'mala-5', name: '연유 꽃빵 튀김 (4개)', price: 4500 },
    ],
  },
  {
    name: '한솥도시락 한림대점',
    category: '한식 · 도시락',
    deliveryFee: 2800,
    soloDeliveryFee: 3300,
    minOrderAmount: 12000,
    menus: [
      { id: 'hansot-1', name: '진달래 도시락', price: 7800 },
      { id: 'hansot-2', name: '돈까스 도련님 고기고기', price: 6500 },
      { id: 'hansot-3', name: '빅 치킨마요 덮밥', price: 4700 },
      { id: 'hansot-4', name: '메가 돈까스 제육', price: 8900 },
      { id: 'hansot-5', name: '미니 찹쌀탕수육 + 콜라', price: 4200 },
    ],
  },
  {
    name: '본죽&비빔밥 춘천명동점',
    category: '한식 · 죽',
    deliveryFee: 3000,
    soloDeliveryFee: 3700,
    minOrderAmount: 15000,
    menus: [
      { id: 'bon-1', name: '불고기낙지죽', price: 12000 },
      { id: 'bon-2', name: '전복죽', price: 13000 },
      { id: 'bon-3', name: '참치야채죽', price: 10500 },
      { id: 'bon-4', name: '차돌강된장비빔밥', price: 11000 },
      { id: 'bon-5', name: '단호박죽', price: 9500 },
    ],
  },
  {
    name: '교촌치킨 교동점',
    category: '치킨',
    deliveryFee: 4000,
    soloDeliveryFee: 4000,
    minOrderAmount: 20000,
    menus: [
      { id: 'kyochon-1', name: '허니콤보', price: 23000 },
      { id: 'kyochon-2', name: '레드콤보', price: 23000 },
      { id: 'kyochon-3', name: '반반오리지날', price: 20000 },
      { id: 'kyochon-4', name: '웨지감자 + 퐁듀치즈볼', price: 8500 },
      { id: 'kyochon-5', name: '레드시크릿 윙 (S)', price: 11000 },
    ],
  },
];

export function findStorePresetByName(storeName: string): StorePreset | undefined {
  const trimmed = storeName.trim();
  return HALLYM_STORE_PRESETS.find((preset) => preset.name === trimmed);
}
