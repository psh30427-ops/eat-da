# 잇다(EAT-DA) — Part 4: 주문 · 수령 · 정산 · 절약 리포트 MVP

한림대학교 캠퍼스 공동배달 플랫폼 **잇다(EAT-DA)**의 4번 파트(주문 진행, 취소·모의 환불, QR/4자리 수령 인증·15분 노쇼, 오주문 분쟁, 알림, 절약 리포트) 독립 실행형 Next.js + TypeScript MVP입니다.

- **공개 데모 링크**: https://eatda-order-mvp.vercel.app
- **상세 DB/API 연동 명세**: [SPEC.md](./SPEC.md)

---

## 빠른 실행

```bash
npm install
npm test        # 도메인 엔진 단위 테스트 (7개 파일, 30개 테스트)
npm run typecheck
npm run build
npm run dev     # http://localhost:3000
```

---

## 디렉터리 구조

```text
src/
├── domain/                       # 프레임워크 독립 순수 TypeScript 엔진 (React/Next 의존 0%)
│   ├── types.ts                  # 주문·참여자·이슈·정산·알림·리포트 모델
│   ├── auth.ts                   # 한림대 8자리 학번 회원가입 · 로그인 검증 · 해시
│   ├── settlement.ts             # 정산 · 10원 내림 단수 플랫폼 흡수 · 분쟁 차감
│   ├── refund.ts                 # 단계별 취소/환불 · 자동 취소 · 신뢰도
│   ├── noshow.ts                 # 도착 선언 · QR/4자리 인증 · 15분 노쇼 · 정산 완료
│   ├── issues.ts                 # 배달 지연 알림 · 오주문/누락 정산 보류 및 해결
│   ├── savings.ts                # 순수 배달비 절감 리포트 · 캠퍼스 픽업존 비교
│   ├── orderCreation.ts          # 테스트용 주문 생성 · 모집 중 팟 참여/재참여
│   └── __tests__/                # Vitest 경계값 단위 테스트
└── features/
    ├── auth/                     # 학번 로그인/회원가입 모달 + AuthRepository (LocalStorage / RestApi)
    ├── orders/
    │   ├── repository/           # OrderRepository 인터페이스 + LocalStorageMock / RestApi 어댑터
    │   ├── context/              # EatdaProvider (인증 세션 + externalUserId 주입 지원)
    │   ├── data/                 # 한림대 시드 주문 8건 + 매장/메뉴 카탈로그
    │   └── components/           # 통합 헤더/주문 목록/상세/수령인증/분쟁/영수증 UI
    ├── notifications/            # 앱 내 알림함(읽지 않은 배지) + 실시간 토스트
    └── report/                   # 월별·유형·픽업존 절약 차트 + 캠퍼스 픽업존 비교
```

---

## 팀 취합 연동 가이드 (박상혁님 · 김재훈님 · 한이진님)

1. **백엔드 REST API 전환 (1줄 교체)**  
   `src/features/orders/repository/index.ts`와 `src/features/auth/repository/index.ts`에서 각각 `RestApiAdapter('/api/v1')` · `RestApiAuthAdapter('/api/v1')`로 변경하면 [SPEC.md](./SPEC.md)의 REST API 규격으로 즉시 전환됩니다.
2. **공통 로그인 유저 연동 & 데모 계정**  
   팀 공통 레이아웃에서 `<EatdaProvider externalUserId={session.user.id}>`처럼 로그인 유저 ID를 주입할 수 있습니다. 단독 시연 시에는 학번 회원가입 또는 로그인 모달의 데모 계정(`20245101`~`20245104`, 비밀번호 `1234`)을 사용할 수 있습니다.
3. **모의 데모 컴포넌트 분리**  
   `CreateMockOrderModal.tsx`와 헤더 우측 테스트 시뮬레이션 메뉴(`+15분 경과 / 초기화`)는 단독 시연용이므로, 전체 취합 시 한이진님의 실제 팟 탐색·모집 생성 화면으로 대체하면 됩니다.
