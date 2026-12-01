# 잇다(EAT-DA) Part 4: 주문 · 수령 · 리포트 팀 연동 명세서 (`SPEC.md`)

> **대상 파트**: 4번 파트 (주문 · 수령 · 정산 · 알림 · 절약 리포트)  
> **연동 대상**: 박상혁님(전체 코드 취합), 김재훈님(공통 DB · 백엔드 서버), 한이진님(팟 탐색 · 모집 인계)

---

> 이 문서는 주문 파트의 최초 인계 명세입니다. 통합 앱은 Vite와 React Router로 실행하며, 현재 파일 위치와 실행 방법은 [README.md](README.md)에 있습니다.

## 1. 아키텍처 & 팀 취합 가이드

### 1.1 디렉터리 모듈 구조
프레임워크 독립 순수 도메인 엔진(`src/domain`)과 Next.js Feature 모듈(`src/features/*`)을 완전히 분리하여 전체 코드 취합 시 충돌 없이 이식할 수 있습니다.

```text
src/
├── domain/                       # 프레임워크 독립 순수 TypeScript 엔진 (React/Browser 의존 0%)
│   ├── types.ts                  # 공통 도메인 모델 (User, Order, Participant, Issue, Settlement 등)
│   ├── auth.ts                   # 한림대 8자리 학번 회원가입 · 로그인 검증 · SHA-256 해시
│   ├── settlement.ts             # 정산 · 10원 내림 단수 플랫폼 흡수 · 분쟁 차감
│   ├── refund.ts                 # 취소 · 환불 · 모집 마감 자동 취소 · 신뢰도 증감
│   ├── noshow.ts                 # 도착 선언 · QR/4자리 코드 · 15분 노쇼 · 최종 정산
│   ├── issues.ts                 # 배달 지연 알림 · 오주문/누락 신고 및 정산 보류 해결
│   ├── savings.ts                # 순수 배달비 절약 리포트 · 캠퍼스 픽업존 비교
│   ├── orderCreation.ts          # 테스트용 주문 생성 · 모집 중 팟 참여/재참여 검증
│   └── __tests__/                # Vitest 경계값 단위 테스트 (7개 스위트)
└── features/
    ├── auth/
    │   ├── repository/
    │   │   ├── AuthRepository.ts         # 인증 저장소 계약 인터페이스
    │   │   ├── LocalStorageAuthAdapter.ts# 독립 MVP 기본 인증 어댑터
    │   │   ├── RestApiAuthAdapter.ts     # 김재훈님 백엔드 인증 API 연동용 어댑터
    │   │   └── index.ts                  # 1줄 교체 포인트
    │   └── components/AuthModal.tsx      # 학번 로그인 · 회원가입 모달 (데모 빠른 입력 포함)
    ├── orders/
    │   ├── repository/
    │   │   ├── OrderRepository.ts         # 비동기 저장소 계약 인터페이스
    │   │   ├── LocalStorageMockAdapter.ts # 독립 MVP 기본 어댑터
    │   │   ├── RestApiAdapter.ts          # 김재훈님 백엔드 서버 연동용 어댑터
    │   │   └── index.ts                   # 1줄 교체 포인트
    │   ├── data/seedData.ts               # 한림대 캠퍼스 시드 유저/주문 8건
    │   ├── context/EatdaProvider.tsx      # 전역 상태 · 인증 세션 · 가상 시계 · 토스트 · 테마
    │   └── components/                    # 통합 헤더/주문 목록/상세/QR수령/분쟁/영수증 UI (+ CreateMockOrderModal.tsx)
    ├── notifications/                     # 알림함(배지) + 실시간 토스트 스택
    └── report/                            # 절약 리포트 + 캠퍼스 픽업존 비교 UI
```

### 1.2 백엔드(REST API) 1줄 전환 방법
`src/features/orders/repository/index.ts`와 `src/features/auth/repository/index.ts`에서 export 줄만 교체하면 전체 UI가 백엔드 API와 통신합니다.

```ts
// orders/repository/index.ts (로컬 → 김재훈님 REST API 연동)
export const orderRepository: OrderRepository = new RestApiAdapter('/api/v1');

// auth/repository/index.ts (로컬 → 김재훈님 인증 REST API 연동)
export const authRepository: AuthRepository = new RestApiAuthAdapter('/api/v1');
```

### 1.3 한이진님(팟 탐색·모집) → Part 4 인계 규격
팟 모집 화면에서 참여자가 모집방에 합류하거나 방이 생성될 때 아래 필드를 채워 `orders` 테이블에 저장하면 Part 4의 주문·수령·정산·리포트가 즉시 동작합니다.
- `orderType`: `'MIN_ORDER' | 'INDIVIDUAL' | 'FOOD_SHARE'`
- `pickupZoneId`: `'CLC_FRONT' | 'DORM_1' | 'DORM_2' | 'STUDENT_UNION'`
- `sharedTotalFoodAmount`: `FOOD_SHARE`일 때 1/N 분할할 총 음식 금액(원)
- `soloDeliveryFee`: 해당 가게의 1인 단독 주문 기준 배달비 (절약 리포트 산출 기준)

> **취합 시 교체 안내**: 독립 데모용 [CreateMockOrderModal.tsx](./src/features/orders/components/CreateMockOrderModal.tsx) 및 헤더 우측 테스트 시뮬레이션 메뉴(`+15분 경과 / 초기화`)는 단독 테스트를 위한 모의 도구이므로, 박상혁님 취합 시 한이진님의 실제 팟 탐색·모집 생성 화면과 팀 공통 헤더·인증 세션(`<EatdaProvider externalUserId={session.user.id}>`)으로 자연스럽게 연결하면 됩니다.

---

## 2. PostgreSQL (Prisma 호환) 데이터베이스 스키마

### 2.1 PostgreSQL DDL

```sql
CREATE TYPE order_type AS ENUM ('MIN_ORDER', 'INDIVIDUAL', 'FOOD_SHARE');
CREATE TYPE order_status AS ENUM (
  'RECRUITING',
  'ORDER_CONFIRMED',
  'ORDERED',
  'COOKING',
  'ARRIVED_PICKUP',
  'DISPUTE_HOLD',
  'SETTLED',
  'CANCELLED'
);
CREATE TYPE participant_status AS ENUM ('JOINED', 'CANCELLED', 'PICKED_UP', 'NO_SHOW');
CREATE TYPE pickup_zone_id AS ENUM ('CLC_FRONT', 'DORM_1', 'DORM_2', 'STUDENT_UNION');
CREATE TYPE issue_type AS ENUM ('WRONG_MENU', 'MISSING_ITEM');
CREATE TYPE issue_status AS ENUM ('OPEN', 'RESOLVED_LEADER_FAULT', 'RESOLVED_STORE_MISSING', 'REJECTED');
CREATE TYPE notification_type AS ENUM (
  'ORDER_CONFIRMED',
  'PARTICIPANT_JOINED',
  'ARRIVED_PICKUP',
  'PICKUP_DEADLINE_SOON',
  'DELIVERY_DELAY',
  'CANCEL_REFUND',
  'ORDER_ISSUE',
  'SETTLED'
);

CREATE TABLE users (
  id                     VARCHAR(64) PRIMARY KEY,
  student_id             VARCHAR(20) UNIQUE NOT NULL,
  password_hash          VARCHAR(255) NOT NULL,
  name                   VARCHAR(50) NOT NULL,
  department             VARCHAR(80) NOT NULL,
  trust_score            INTEGER NOT NULL DEFAULT 100 CHECK (trust_score BETWEEN 0 AND 100),
  default_pickup_zone_id pickup_zone_id NOT NULL DEFAULT 'CLC_FRONT',
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE orders (
  id                       VARCHAR(64) PRIMARY KEY,
  title                    VARCHAR(120) NOT NULL,
  store_name               VARCHAR(100) NOT NULL,
  store_category           VARCHAR(60) NOT NULL,
  order_type               order_type NOT NULL,
  status                   order_status NOT NULL DEFAULT 'RECRUITING',
  leader_id                VARCHAR(64) NOT NULL REFERENCES users(id),
  pickup_zone_id           pickup_zone_id NOT NULL,
  min_order_amount         INTEGER NOT NULL DEFAULT 0,
  target_participant_count INTEGER NOT NULL DEFAULT 2,
  total_delivery_fee       INTEGER NOT NULL,
  solo_delivery_fee        INTEGER NOT NULL,
  shared_total_food_amount INTEGER,
  recruit_deadline_at      TIMESTAMPTZ NOT NULL,
  external_order_number    VARCHAR(80),
  store_cancel_available   BOOLEAN NOT NULL DEFAULT TRUE,
  delivery_delay_minutes   INTEGER NOT NULL DEFAULT 0,
  delivery_delay_note      TEXT,
  cancel_reason            VARCHAR(60),
  pickup_code4             CHAR(4),
  pickup_qr_payload        VARCHAR(200),
  pickup_arrived_at        TIMESTAMPTZ,
  pickup_deadline_at       TIMESTAMPTZ,
  confirmed_at             TIMESTAMPTZ,
  ordered_at               TIMESTAMPTZ,
  cooking_started_at       TIMESTAMPTZ,
  settled_at               TIMESTAMPTZ,
  cancelled_at             TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_participants (
  id                      SERIAL PRIMARY KEY,
  order_id                VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id                 VARCHAR(64) NOT NULL REFERENCES users(id),
  is_leader               BOOLEAN NOT NULL DEFAULT FALSE,
  status                  participant_status NOT NULL DEFAULT 'JOINED',
  items_json              JSONB NOT NULL DEFAULT '[]'::jsonb,
  menu_subtotal           INTEGER NOT NULL DEFAULT 0,
  refund_amount           INTEGER NOT NULL DEFAULT 0,
  food_reassigned_others  BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  cancelled_at            TIMESTAMPTZ,
  picked_up_at            TIMESTAMPTZ,
  no_show_confirmed_at    TIMESTAMPTZ,
  UNIQUE (order_id, user_id)
);

CREATE TABLE order_issues (
  id                  VARCHAR(64) PRIMARY KEY,
  order_id            VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  reporter_id         VARCHAR(64) NOT NULL REFERENCES users(id),
  type                issue_type NOT NULL,
  status              issue_status NOT NULL DEFAULT 'OPEN',
  description         TEXT NOT NULL,
  missing_amount      INTEGER,
  refund_amount       INTEGER NOT NULL DEFAULT 0,
  leader_deduction    INTEGER NOT NULL DEFAULT 0,
  platform_fee_refund INTEGER NOT NULL DEFAULT 0,
  resolution_note     TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at         TIMESTAMPTZ
);

CREATE TABLE order_settlements (
  order_id                   VARCHAR(64) PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
  active_participant_count   INTEGER NOT NULL,
  total_food_amount          INTEGER NOT NULL,
  total_delivery_fee         INTEGER NOT NULL,
  delivery_fee_share         INTEGER NOT NULL,
  food_share_per_person      INTEGER,
  delivery_rounding_absorbed INTEGER NOT NULL DEFAULT 0,
  food_rounding_absorbed     INTEGER NOT NULL DEFAULT 0,
  total_platform_absorption  INTEGER NOT NULL DEFAULT 0,
  platform_fee_per_person    INTEGER NOT NULL DEFAULT 300,
  total_platform_fee         INTEGER NOT NULL,
  dispute_refund_total       INTEGER NOT NULL DEFAULT 0,
  dispute_leader_deduction   INTEGER NOT NULL DEFAULT 0,
  dispute_platform_refund    INTEGER NOT NULL DEFAULT 0,
  leader_gross_payout        INTEGER NOT NULL,
  leader_net_payout          INTEGER NOT NULL,
  breakdown_json             JSONB NOT NULL,
  settled_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id           VARCHAR(64) PRIMARY KEY,
  type         notification_type NOT NULL,
  order_id     VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id      VARCHAR(64) NOT NULL REFERENCES users(id),
  title        VARCHAR(120) NOT NULL,
  message      TEXT NOT NULL,
  is_read      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_participants_user ON order_participants(user_id, status);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);
```

### 2.2 Prisma Schema (`schema.prisma` 발췌)

```prisma
enum OrderType { MIN_ORDER INDIVIDUAL FOOD_SHARE }
enum OrderStatus { RECRUITING ORDER_CONFIRMED ORDERED COOKING ARRIVED_PICKUP DISPUTE_HOLD SETTLED CANCELLED }
enum ParticipantStatus { JOINED CANCELLED PICKED_UP NO_SHOW }
enum PickupZoneId { CLC_FRONT DORM_1 DORM_2 STUDENT_UNION }
enum IssueType { WRONG_MENU MISSING_ITEM }
enum IssueStatus { OPEN RESOLVED_LEADER_FAULT RESOLVED_STORE_MISSING REJECTED }

model Order {
  id                     String             @id
  title                  String
  storeName              String
  storeCategory          String
  orderType              OrderType
  status                 OrderStatus        @default(RECRUITING)
  leaderId               String
  pickupZoneId           PickupZoneId
  minOrderAmount         Int
  targetParticipantCount Int
  totalDeliveryFee       Int
  soloDeliveryFee        Int
  sharedTotalFoodAmount  Int?
  recruitDeadlineAt      DateTime
  externalOrderNumber    String?
  storeCancelAvailable   Boolean            @default(true)
  deliveryDelayMinutes   Int                @default(0)
  deliveryDelayNote      String?
  cancelReason           String?
  pickupCode4            String?
  pickupQrPayload        String?
  pickupArrivedAt        DateTime?
  pickupDeadlineAt       DateTime?
  settledAt              DateTime?
  createdAt              DateTime           @default(now())
  participants           OrderParticipant[]
  issues                 OrderIssue[]
  settlement             OrderSettlement?
}
```

---

## 3. 주문 상태 머신 (State Machine)

```mermaid
stateDiagram-v2
    [*] --> RECRUITING
    RECRUITING --> ORDER_CONFIRMED : "모집 마감 (성립 조건 충족)"
    RECRUITING --> CANCELLED : "마감 조건 미달 자동 취소 / 주도자 취소(신뢰도 -10)"
    ORDER_CONFIRMED --> ORDERED : "주도자 배달앱 주문 완료"
    ORDER_CONFIRMED --> CANCELLED : "참여자 취소로 조건 미달 즉시 자동취소 / 주도자 취소(-10)"
    ORDERED --> COOKING : "가게 접수 · 조리 시작"
    ORDERED --> CANCELLED : "가게 취소 가능 확인 후 주도자 팟 전체 취소(100% 환불)"
    COOKING --> ARRIVED_PICKUP : "주도자 도착 선언 (주도자 자동 PICKED_UP, 15분 타이머+QR/코드)"
    ARRIVED_PICKUP --> DISPUTE_HOLD : "참여자 오주문(WRONG_MENU)/누락(MISSING_ITEM) 신고"
    DISPUTE_HOLD --> ARRIVED_PICKUP : "미해결(OPEN) 분쟁 0건 달성 시 정산 재개"
    ARRIVED_PICKUP --> SETTLED : "전원 PICKED_UP 또는 NO_SHOW 종결 & OPEN 분쟁 0건"
```

### 상태별 취소 · 환불 · 신뢰도 규칙표

| 현재 상태 | 행위자 | 동작 및 조건 | 환불율 | 신뢰도 변화 |
|---|---|---|---|---|
| `RECRUITING` | 참여자 | 자유 취소 (예상 분담 배달비 실시간 재계산, 모집 유지) | 100% | 0 |
| `RECRUITING` | 시스템(마감) | 최소주문금액 미달 · 1명 남음 · 나눔형 목표인원 미달 시 자동 취소 | 전원 100% | 0 |
| `RECRUITING` | 주도자 | 팟 취소 | 전원 100% | 주도자 `-10` |
| `ORDER_CONFIRMED` | 참여자 | 취소 가능 (취소 직후 성립 조건 미달 시 즉시 자동 취소) | 100% | 0 |
| `ORDER_CONFIRMED` | 주도자 | 팟 취소 | 전원 100% | 주도자 `-10` |
| `ORDERED` | 참여자 | **1인 부분 취소 차단** | 불가 | - |
| `ORDERED` | 주도자 | 가게 취소 가능(`storeConfirmed=true`) 확인 시 **팟 전체 취소**만 허용 | 전원 100% | 0 |
| `COOKING` / `ARRIVED_PICKUP` | 전원 | 원칙적 취소 불가 (배달 지연은 `COOKING`에서 알림만 발송) | 0% | - |
| `ARRIVED_PICKUP` (15분 초과) | 주도자 | 미수령자 수동 `NO_SHOW` 확정 (음식 타 참여자 귀속) | 0% | 노쇼자 `-20` |

---

## 4. 정산 · 단수 · 분쟁 · 절약 리포트 수식

활성 참여자(`status !== 'CANCELLED'`, 즉 `JOINED`, `PICKED_UP`, `NO_SHOW` 포함) 수를 $N$이라 할 때:

1. **10원 단위 내림 함수**: $\text{floor}_{10}(x) = \lfloor x / 10 \rfloor \times 10$
2. **분담 배달비 및 플랫폼 단수 흡수**:
   - $\text{deliveryShare} = \text{floor}_{10}(\text{totalDeliveryFee} / N)$
   - $\text{deliveryAbsorption} = \text{totalDeliveryFee} - \text{deliveryShare} \times N$
3. **음식값 분담**:
   - `MIN_ORDER` / `INDIVIDUAL`: 참여자별 $\text{food}_i = \text{menuSubtotal}_i$, $\text{foodAbsorption} = 0$
   - `FOOD_SHARE`: $\text{food}_i = \text{floor}_{10}(\text{sharedTotalFoodAmount} / N)$, $\text{foodAbsorption} = \text{sharedTotalFoodAmount} - \text{food}_i \times N$
4. **참여자 초기 결제액 (주도자 포함 전원 이용료 300원 부과)**:
   - $\text{initialPaid}_i = \text{food}_i + \text{deliveryShare} + 300$
5. **분쟁 해결 환불/차감**:
   - 대표자 오주문 인정(`RESOLVED_LEADER_FAULT`): 신고자 전액 환불($\text{initialPaid}_i$), 주도자 차감($\text{food}_i + \text{deliveryShare}$), 플랫폼 이용료 환불($300$)
   - 가게 일부 누락(`RESOLVED_STORE_MISSING`): 신고자 부분 환불($\text{missingAmount}$), 주도자 차감($\text{missingAmount}$)
6. **주도자 최종 정산 수령액 (단수 손해 0원 보장)**:
   - $\text{leaderNetPayout} = \sum_{i \neq \text{leader}} (\text{food}_i + \text{deliveryShare}) + \text{deliveryAbsorption} + \text{foodAbsorption} - 300 - \text{disputeLeaderDeduction}$
7. **절약 리포트**:
   - 반영 조건: `order.status === 'SETTLED'` AND `participant.status === 'PICKED_UP'` (`NO_SHOW` 제외)
   - 순수 배달비 절감액: $\max(0, \text{soloDeliveryFee} - \text{deliveryShare})$ (이용료 300원 미차감)

---

## 5. REST API 계약서 (`/api/v1/...`)

모든 변경 엔드포인트는 `OrderMutationResult` JSON을 반환합니다.

### 5.1 인증 · 조회 · 알림 API
| Method | Path | 설명 / Request Body | 주요 검증/오류 코드 |
|---|---|---|---|
| `POST` | `/api/v1/auth/signup` | 학번 회원가입 (`{ studentId, name, password, passwordConfirm }`) | `INVALID_STUDENT_ID` (400), `DUPLICATE_STUDENT_ID` (409) |
| `POST` | `/api/v1/auth/login` | 학번 로그인 (`{ studentId, password }`) | `INVALID_CREDENTIALS` (401) |
| `POST` | `/api/v1/auth/logout` | 세션 로그아웃 | - |
| `GET` | `/api/v1/auth/me` | 현재 로그인 학우 프로필 조회 (`password_hash` 제외) | `UNAUTHORIZED` (401) |
| `GET` | `/api/v1/orders` | 전체/내 주문 목록 조회 | - |
| `GET` | `/api/v1/orders/:orderId` | 주문 상세 조회 | - |
| `GET` | `/api/v1/users` | 유저 목록 및 신뢰도 점수 조회 | - |
| `GET` | `/api/v1/notifications` | 알림함 목록 조회 | - |
| `POST` | `/api/v1/notifications/:id/read` | 단건 읽음 처리 (`{ userId }`) | - |
| `POST` | `/api/v1/notifications/read-all` | 전체 읽음 처리 (`{ userId }`) | - |

### 5.2 주문 상태 전이 · 수령 · 분쟁 · 정산 API

| Method | Path | Request Body | 주요 검증/오류 코드 |
|---|---|---|---|
| `POST` | `/api/v1/orders` | `{ storeName, storeCategory, orderType, pickupZoneId, leader, initialParticipants?, totalDeliveryFee, soloDeliveryFee, minOrderAmount, targetParticipantCount, sharedTotalFoodAmount?, timestamp }` | `STORE_NAME_REQUIRED` (400), `INVALID_MENU_SUBTOTAL` (400) |
| `POST` | `/api/v1/orders/:id/join` | `{ userId, userName, items, timestamp }` | `JOIN_ONLY_IN_RECRUITING` (409), `ALREADY_JOINED` (409), `POT_FULL` (409) |
| `POST` | `/api/v1/orders/:id/cancel/participant` | `{ userId, timestamp }` | `PARTIAL_CANCEL_BLOCKED_AFTER_ORDER` (409), `REFUND_NOT_ALLOWED` (409) |
| `POST` | `/api/v1/orders/:id/close-recruitment` | `{ timestamp }` | `INVALID_STATUS_FOR_CLOSE` (409) |
| `POST` | `/api/v1/orders/:id/cancel/leader` | `{ storeConfirmed, timestamp }` | `STORE_CANCEL_CONFIRM_REQUIRED` (400), `LEADER_CANCEL_BLOCKED` (409) |
| `POST` | `/api/v1/orders/:id/ordered` | `{ externalOrderNumber, timestamp }` | `INVALID_STATUS_FOR_ORDER` (409) |
| `POST` | `/api/v1/orders/:id/cooking` | `{ timestamp }` | `INVALID_STATUS_FOR_COOKING` (409) |
| `POST` | `/api/v1/orders/:id/delay` | `{ delayMinutes, note, timestamp }` | `DELAY_ONLY_IN_COOKING` (409) |
| `POST` | `/api/v1/orders/:id/arrive` | `{ timestamp }` | `INVALID_STATUS_FOR_ARRIVAL` (409) |
| `POST` | `/api/v1/orders/:id/pickup/verify` | `{ userId, method: "QR"\|"CODE", input, timestamp }` | `INVALID_PICKUP_CODE` (400), `ALREADY_PICKED_UP` (409) |
| `POST` | `/api/v1/orders/:id/noshow` | `{ targetUserId, leaderId, timestamp }` | `PICKUP_WINDOW_NOT_EXPIRED` (409), `ONLY_LEADER_CAN_CONFIRM_NOSHOW` (403) |
| `POST` | `/api/v1/orders/:id/issues` | `{ reporterId, type, description, missingAmount?, timestamp }` | `ISSUE_ONLY_IN_ARRIVED` (409), `INVALID_MISSING_AMOUNT` (400) |
| `POST` | `/api/v1/orders/:id/issues/:issueId/resolve` | `{ actorId, action, missingAmount?, resolutionNote?, timestamp }` | `ONLY_LEADER_CAN_RESOLVE` (403), `ISSUE_ALREADY_RESOLVED` (409) |
| `POST` | `/api/v1/orders/:id/settle` | `{ timestamp }` | `SETTLEMENT_BLOCKED` (409) |

### 5.3 공통 변경 응답 포맷 (`OrderMutationResult`)

```json
{
  "order": { "id": "ord-hallym-004", "status": "SETTLED", "settlement": { "leaderNetPayout": 17900 } },
  "notifications": [
    {
      "type": "SETTLED",
      "orderId": "ord-hallym-004",
      "orderTitle": "맘스터치 저녁 버거 세트 팟",
      "title": "공동배달 정산 완료",
      "message": "맘스터치 한림대점 주문 정산이 완료되었습니다.",
      "recipientUserIds": ["u-mingyu", "u-jaehoon", "u-yijin"],
      "createdAt": "2026-11-29T12:20:00.000Z"
    }
  ],
  "trustScoreUpdates": [],
  "refundedUsers": []
}
```

### 5.4 에러 응답 포맷

```json
{
  "code": "PICKUP_WINDOW_NOT_EXPIRED",
  "message": "수령 마감 15분이 경과한 후에만 노쇼를 확정할 수 있습니다."
}
```
