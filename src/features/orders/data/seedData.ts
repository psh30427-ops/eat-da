import {
  AppNotification,
  calculateSettlement,
  Order,
  User,
} from '@/domain';

export function createSeedUsers(): User[] {
  return [
    {
      id: 'u-mingyu',
      studentId: '20245101',
      name: '전민규',
      department: '컴퓨터공학과 3학년',
      trustScore: 98,
      defaultPickupZoneId: 'CLC_FRONT',
      avatarEmoji: '🦁',
    },
    {
      id: 'u-jaehoon',
      studentId: '20245102',
      name: '김재훈',
      department: '소프트웨어학부 3학년',
      trustScore: 95,
      defaultPickupZoneId: 'DORM_2',
      avatarEmoji: '🐻',
    },
    {
      id: 'u-yijin',
      studentId: '20245103',
      name: '한이진',
      department: 'AI융합학부 3학년',
      trustScore: 97,
      defaultPickupZoneId: 'CLC_FRONT',
      avatarEmoji: '🐰',
    },
    {
      id: 'u-sanghyuk',
      studentId: '20245104',
      name: '박상혁',
      department: '데이터사이언스학과 3학년',
      trustScore: 94,
      defaultPickupZoneId: 'DORM_1',
      avatarEmoji: '🦊',
    },
  ];
}

/**
 * 한림대 캠퍼스 시드 주문 8건:
 * 1) 모집중 최소금액 채우기형 1건 (CLC 앞, 배달비 3,500원 -> 10원 단수 20원 플랫폼 흡수 확인)
 * 2) 모집중 음식 나눔형 1건 (기숙사 1관, 목표 3명, 42,000원 1/N)
 * 3) 조리중 1건 (학생회관, 개별식사형)
 * 4) 픽업도착 1건 (기숙사 2관, 주도자 전민규 자동 수령완료, 4자리 코드 4829, 도착 3분 경과)
 * 5~8) 과거 정산완료 4건 (이번 달 2건 + 지난 달 2건, 유형/픽업존 분산)
 */
export function createSeedOrders(baseNow: Date = new Date()): Order[] {
  const nowMs = baseNow.getTime();
  const min = (m: number) => new Date(nowMs + m * 60_000).toISOString();
  const daysAgo = (d: number, hour = 19) => {
    const dt = new Date(baseNow.getFullYear(), baseNow.getMonth(), baseNow.getDate() - d, hour, 20, 0);
    return dt.toISOString();
  };
  const lastMonthDay = (day: number, hour = 18) => {
    const dt = new Date(baseNow.getFullYear(), baseNow.getMonth() - 1, day, hour, 15, 0);
    return dt.toISOString();
  };

  // 1. 모집중 최소금액 채우기형
  const ord1: Order = {
    id: 'ord-hallym-001',
    title: '엽기떡볶이 최소금액 같이 채워요',
    storeName: '동대문엽기떡볶이 춘천한림점',
    storeCategory: '분식 · 떡볶이',
    orderType: 'MIN_ORDER',
    status: 'RECRUITING',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'CLC_FRONT',
    minOrderAmount: 18000,
    targetParticipantCount: 4,
    totalDeliveryFee: 3500,
    soloDeliveryFee: 3500,
    recruitDeadlineAt: min(25),
    estimatedMinutes: 35,
    createdAt: min(-15),
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'JOINED',
        items: [{ id: 'i-1', name: '엽기떡볶이 착한맛', price: 14000, quantity: 1 }],
        menuSubtotal: 14000,
        joinedAt: min(-15),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [
          { id: 'i-2', name: '주먹김밥', price: 2500, quantity: 1 },
          { id: 'i-3', name: '모듬튀김', price: 2500, quantity: 1 },
        ],
        menuSubtotal: 5000,
        joinedAt: min(-10),
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-4', name: '계란찜 + 쿨피스', price: 4000, quantity: 1 }],
        menuSubtotal: 4000,
        joinedAt: min(-5),
      },
    ],
    issues: [],
  };

  // 2. 모집중 음식 나눔형
  const ord2: Order = {
    id: 'ord-hallym-002',
    title: 'BHC 뿌링클+맛초킹 두마리 세트 3인 나눔',
    storeName: 'BHC치킨 춘천교동점',
    storeCategory: '치킨',
    orderType: 'FOOD_SHARE',
    status: 'RECRUITING',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'DORM_1',
    minOrderAmount: 20000,
    targetParticipantCount: 3,
    totalDeliveryFee: 3800,
    soloDeliveryFee: 4000,
    sharedTotalFoodAmount: 42000,
    recruitDeadlineAt: min(20),
    estimatedMinutes: 40,
    createdAt: min(-18),
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'JOINED',
        items: [{ id: 'i-21', name: '두마리 세트(나눔 1/3)', price: 14000, quantity: 1 }],
        menuSubtotal: 14000,
        joinedAt: min(-18),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-22', name: '두마리 세트(나눔 1/3)', price: 14000, quantity: 1 }],
        menuSubtotal: 14000,
        joinedAt: min(-12),
      },
      {
        userId: 'u-sanghyuk',
        userName: '박상혁',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-23', name: '두마리 세트(나눔 1/3)', price: 14000, quantity: 1 }],
        menuSubtotal: 14000,
        joinedAt: min(-6),
      },
    ],
    issues: [],
  };

  // 3. 조리중 (학생회관, 개별식사형)
  const ord3: Order = {
    id: 'ord-hallym-003',
    title: '본죽 & 비빔밥 점심 개별식사 팟',
    storeName: '본죽&비빔밥 춘천명동점',
    storeCategory: '한식 · 죽',
    orderType: 'INDIVIDUAL',
    status: 'COOKING',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'STUDENT_UNION',
    minOrderAmount: 15000,
    targetParticipantCount: 3,
    totalDeliveryFee: 3000,
    soloDeliveryFee: 3700,
    recruitDeadlineAt: min(-30),
    confirmedAt: min(-28),
    orderedAt: min(-25),
    cookingStartedAt: min(-18),
    externalOrderNumber: 'BM-261129-4092',
    estimatedMinutes: 25,
    createdAt: min(-45),
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'JOINED',
        items: [{ id: 'i-31', name: '불고기낙지죽', price: 12000, quantity: 1 }],
        menuSubtotal: 12000,
        joinedAt: min(-45),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-32', name: '전복죽', price: 13000, quantity: 1 }],
        menuSubtotal: 13000,
        joinedAt: min(-40),
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-33', name: '참치야채죽', price: 10500, quantity: 1 }],
        menuSubtotal: 10500,
        joinedAt: min(-35),
      },
    ],
    issues: [],
  };

  // 4. 픽업도착 (기숙사 2관, 3분 전 도착 선언 상태 -> +15분 경과 시뮬레이션 바로 시연 가능)
  const ord4: Order = {
    id: 'ord-hallym-004',
    title: '맘스터치 저녁 버거 세트 팟',
    storeName: '맘스터치 한림대점',
    storeCategory: '버거 · 패스트푸드',
    orderType: 'INDIVIDUAL',
    status: 'ARRIVED_PICKUP',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'DORM_2',
    minOrderAmount: 14000,
    targetParticipantCount: 3,
    totalDeliveryFee: 3300,
    soloDeliveryFee: 3800,
    recruitDeadlineAt: min(-40),
    confirmedAt: min(-38),
    orderedAt: min(-35),
    cookingStartedAt: min(-25),
    externalOrderNumber: 'BM-261129-7712',
    createdAt: min(-55),
    pickupVerification: {
      code4: '4829',
      qrPayload: 'eatda://pickup/ord-hallym-004/4829',
      arrivedAt: min(-3),
      deadlineAt: min(12),
    },
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'PICKED_UP',
        items: [{ id: 'i-41', name: '싸이버거 세트', price: 7300, quantity: 1 }],
        menuSubtotal: 7300,
        joinedAt: min(-55),
        pickedUpAt: min(-3),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-42', name: '딥치즈버거 세트', price: 7900, quantity: 1 }],
        menuSubtotal: 7900,
        joinedAt: min(-50),
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'JOINED',
        items: [{ id: 'i-43', name: '화이트갈릭버거 세트', price: 8100, quantity: 1 }],
        menuSubtotal: 8100,
        joinedAt: min(-45),
      },
    ],
    issues: [],
  };

  // 5~8. 과거 정산완료 4건 (이번 달 2건 + 지난 달 2건)
  const buildSettled = (
    raw: Omit<Order, 'status' | 'settlement'> & { settledAt: string },
  ): Order => {
    const base: Order = {
      ...raw,
      status: 'SETTLED',
    };
    base.settlement = calculateSettlement(base, raw.settledAt);
    return base;
  };

  const ord5 = buildSettled({
    id: 'ord-hallym-005',
    title: '메가MGC커피 시험기간 카페인 수혈',
    storeName: '메가MGC커피 한림대점',
    storeCategory: '카페 · 디저트',
    orderType: 'MIN_ORDER',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'CLC_FRONT',
    minOrderAmount: 12000,
    targetParticipantCount: 4,
    totalDeliveryFee: 2400,
    soloDeliveryFee: 3200,
    recruitDeadlineAt: daysAgo(3, 14),
    confirmedAt: daysAgo(3, 14),
    orderedAt: daysAgo(3, 14),
    cookingStartedAt: daysAgo(3, 14),
    createdAt: daysAgo(3, 13),
    settledAt: daysAgo(3, 15),
    externalOrderNumber: 'BM-261126-1120',
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'PICKED_UP',
        items: [{ id: 'i-51', name: '아이스 아메리카노 L', price: 2000, quantity: 2 }],
        menuSubtotal: 4000,
        joinedAt: daysAgo(3, 13),
        pickedUpAt: daysAgo(3, 15),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-52', name: '딸기라떼 + 감자빵', price: 6500, quantity: 1 }],
        menuSubtotal: 6500,
        joinedAt: daysAgo(3, 13),
        pickedUpAt: daysAgo(3, 15),
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-53', name: '큐브라떼', price: 4200, quantity: 1 }],
        menuSubtotal: 4200,
        joinedAt: daysAgo(3, 13),
        pickedUpAt: daysAgo(3, 15),
      },
    ],
    issues: [],
  });

  const ord6 = buildSettled({
    id: 'ord-hallym-006',
    title: '도미노피자 L사이즈 4인 셰어',
    storeName: '도미노피자 춘천점',
    storeCategory: '피자',
    orderType: 'FOOD_SHARE',
    leaderId: 'u-sanghyuk',
    leaderName: '박상혁',
    pickupZoneId: 'DORM_1',
    minOrderAmount: 25000,
    targetParticipantCount: 4,
    totalDeliveryFee: 3600,
    soloDeliveryFee: 4000,
    sharedTotalFoodAmount: 35900,
    recruitDeadlineAt: daysAgo(7, 19),
    confirmedAt: daysAgo(7, 19),
    orderedAt: daysAgo(7, 19),
    cookingStartedAt: daysAgo(7, 19),
    createdAt: daysAgo(7, 18),
    settledAt: daysAgo(7, 20),
    externalOrderNumber: 'BM-261122-8831',
    participants: [
      {
        userId: 'u-sanghyuk',
        userName: '박상혁',
        isLeader: true,
        status: 'PICKED_UP',
        items: [{ id: 'i-61', name: '블랙타이거 슈림프 L (1/4)', price: 8975, quantity: 1 }],
        menuSubtotal: 8975,
        joinedAt: daysAgo(7, 18),
        pickedUpAt: daysAgo(7, 20),
      },
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-62', name: '블랙타이거 슈림프 L (1/4)', price: 8975, quantity: 1 }],
        menuSubtotal: 8975,
        joinedAt: daysAgo(7, 18),
        pickedUpAt: daysAgo(7, 20),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-63', name: '블랙타이거 슈림프 L (1/4)', price: 8975, quantity: 1 }],
        menuSubtotal: 8975,
        joinedAt: daysAgo(7, 18),
        pickedUpAt: daysAgo(7, 20),
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-64', name: '블랙타이거 슈림프 L (1/4)', price: 8975, quantity: 1 }],
        menuSubtotal: 8975,
        joinedAt: daysAgo(7, 18),
        pickedUpAt: daysAgo(7, 20),
      },
    ],
    issues: [],
  });

  const ord7 = buildSettled({
    id: 'ord-hallym-007',
    title: '탕화쿵푸 마라탕 공강 점심 팟',
    storeName: '탕화쿵푸 마라탕 강원대점',
    storeCategory: '중식 · 마라탕',
    orderType: 'INDIVIDUAL',
    leaderId: 'u-mingyu',
    leaderName: '전민규',
    pickupZoneId: 'STUDENT_UNION',
    minOrderAmount: 16000,
    targetParticipantCount: 3,
    totalDeliveryFee: 3500,
    soloDeliveryFee: 3800,
    recruitDeadlineAt: lastMonthDay(22, 12),
    confirmedAt: lastMonthDay(22, 12),
    orderedAt: lastMonthDay(22, 12),
    cookingStartedAt: lastMonthDay(22, 12),
    createdAt: lastMonthDay(22, 11),
    settledAt: lastMonthDay(22, 13),
    externalOrderNumber: 'BM-261022-3310',
    participants: [
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: true,
        status: 'PICKED_UP',
        items: [{ id: 'i-71', name: '마라탕 2단계', price: 11500, quantity: 1 }],
        menuSubtotal: 11500,
        joinedAt: lastMonthDay(22, 11),
        pickedUpAt: lastMonthDay(22, 13),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-72', name: '마라샹궈 1인', price: 14000, quantity: 1 }],
        menuSubtotal: 14000,
        joinedAt: lastMonthDay(22, 11),
        pickedUpAt: lastMonthDay(22, 13),
      },
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-73', name: '꿔바로우 소', price: 9000, quantity: 1 }],
        menuSubtotal: 9000,
        joinedAt: lastMonthDay(22, 11),
        pickedUpAt: lastMonthDay(22, 13),
      },
    ],
    issues: [],
  });

  const ord8 = buildSettled({
    id: 'ord-hallym-008',
    title: '교촌치킨 허니콤보 야식 팟',
    storeName: '교촌치킨 교동점',
    storeCategory: '치킨',
    orderType: 'MIN_ORDER',
    leaderId: 'u-yijin',
    leaderName: '한이진',
    pickupZoneId: 'DORM_2',
    minOrderAmount: 20000,
    targetParticipantCount: 3,
    totalDeliveryFee: 4000,
    soloDeliveryFee: 4000,
    recruitDeadlineAt: lastMonthDay(10, 21),
    confirmedAt: lastMonthDay(10, 21),
    orderedAt: lastMonthDay(10, 21),
    cookingStartedAt: lastMonthDay(10, 21),
    createdAt: lastMonthDay(10, 20),
    settledAt: lastMonthDay(10, 22),
    externalOrderNumber: 'BM-261010-9045',
    participants: [
      {
        userId: 'u-yijin',
        userName: '한이진',
        isLeader: true,
        status: 'PICKED_UP',
        items: [{ id: 'i-81', name: '허니콤보', price: 23000, quantity: 1 }],
        menuSubtotal: 23000,
        joinedAt: lastMonthDay(10, 20),
        pickedUpAt: lastMonthDay(10, 22),
      },
      {
        userId: 'u-mingyu',
        userName: '전민규',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-82', name: '웨지감자 + 치즈볼', price: 9500, quantity: 1 }],
        menuSubtotal: 9500,
        joinedAt: lastMonthDay(10, 20),
        pickedUpAt: lastMonthDay(10, 22),
      },
      {
        userId: 'u-jaehoon',
        userName: '김재훈',
        isLeader: false,
        status: 'PICKED_UP',
        items: [{ id: 'i-83', name: '레드시크릿 윙', price: 11000, quantity: 1 }],
        menuSubtotal: 11000,
        joinedAt: lastMonthDay(10, 20),
        pickedUpAt: lastMonthDay(10, 22),
      },
    ],
    issues: [],
  });

  return [ord4, ord3, ord1, ord2, ord5, ord6, ord7, ord8];
}

export function createSeedNotifications(baseNow: Date = new Date()): AppNotification[] {
  const min = (m: number) => new Date(baseNow.getTime() + m * 60_000).toISOString();

  return [
    {
      id: 'notif-seed-1',
      type: 'ARRIVED_PICKUP',
      orderId: 'ord-hallym-004',
      orderTitle: '맘스터치 저녁 버거 세트 팟',
      title: '대표자 픽업존 도착 · 15분 수령 시작',
      message:
        '전민규님이 기숙사 2관 픽업존에 도착했습니다. 15분 내에 QR 스캔 또는 인증코드(4829)로 수령해 주세요.',
      recipientUserIds: ['u-jaehoon', 'u-yijin'],
      createdAt: min(-3),
      readByUserIds: [],
    },
    {
      id: 'notif-seed-2',
      type: 'ORDER_CONFIRMED',
      orderId: 'ord-hallym-003',
      orderTitle: '본죽 & 비빔밥 점심 개별식사 팟',
      title: '공동배달 주문 확정 및 조리 시작',
      message: '본죽&비빔밥 춘천명동점 주문이 접수되어 현재 조리 중입니다.',
      recipientUserIds: ['u-mingyu', 'u-jaehoon', 'u-yijin'],
      createdAt: min(-18),
      readByUserIds: ['u-mingyu'],
    },
  ];
}
