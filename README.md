# 잇다 - 팟 탐색·모집 프로토타입

한림대학교 캠퍼스 공동배달 서비스 '잇다'의 팟 탐색·모집 기능을 확인하기 위한 React + Vite 프로젝트입니다.

## 1. 준비물
- Node.js LTS (npm 포함)
- Visual Studio Code

Node.js가 없다면 https://nodejs.org 에서 LTS 버전을 설치하세요.

## 2. 실행 방법
1. 이 폴더를 압축 해제합니다.
2. VS Code에서 `itda-pot-discovery` 폴더를 엽니다.
3. 상단 메뉴에서 Terminal > New Terminal을 선택합니다.
4. 아래 명령어를 순서대로 입력합니다.

```bash
npm install
npm run dev
```

5. 터미널에 표시되는 주소(보통 http://localhost:5173)를 Ctrl+클릭하거나 브라우저 주소창에 입력합니다.

## 3. 현재 구현된 기능
- 팟 목록 홈 화면
- 가게/메뉴/장소 검색
- 음식 카테고리, 픽업 장소, 주문 방식 필터
- 마감 임박순 / 참여 인원순 정렬
- 팟 상세 화면
- 최소 주문 금액 진행률
- 팟 생성
- 팟 참여 및 인원 수 업데이트
- localStorage를 이용한 새로고침 후 데이터 유지
- 모바일/PC 반응형 화면

## 4. 파일 구조
```text
itda-pot-discovery/
├─ index.html
├─ package.json
├─ vite.config.js
├─ README.md
└─ src/
   ├─ main.jsx
   ├─ App.jsx
   ├─ style.css
   ├─ data.js
   └─ api.js
```

## 5. 중요한 개발 메모
현재 `src/api.js`는 실제 서버가 아닌 브라우저 localStorage를 사용하는 임시 API입니다.
따라서 다른 사용자의 기기와 데이터가 공유되지 않고, 실제 결제/배달 주문도 발생하지 않습니다.

팀 백엔드가 정해지면 `src/api.js`의 `getPots`, `getPot`, `createPot`, `joinPot`을 실제 API 주소에 연결해야 합니다. API 명세가 정해지기 전에는 서버 주소나 데이터 형식을 임의로 확정하지 마세요.

## 6. Codex 연결
VS Code의 Extensions에서 OpenAI Codex 확장을 검색해 설치하고, 안내에 따라 로그인합니다.
프로젝트 폴더를 연 상태에서 Codex에 다음 작업을 요청할 수 있습니다.

> 이 프로젝트의 구조와 README를 먼저 읽어줘. 현재 팟 탐색·모집 기능을 유지하면서 오류를 점검하고, 실제 백엔드 API 연결을 위해 필요한 API 명세와 수정 지점을 정리해줘. 기존 기능을 임의로 삭제하지 말고 변경 전에 계획을 설명해줘.

## 팟 탐색과 AI 추천 통합

`index.html` → `main.jsx` → `App.jsx`가 Vite 앱의 진입점입니다. 팟 생성과 참여는 `api.js`의 같은 브라우저 저장소를 사용합니다. `App.jsx`가 읽은 팟 목록을 `TeamRecommendations.jsx`에 전달하며, `teamPots.js`에서 팀의 팟 필드를 추천에 필요한 형태로 변환합니다. 추천 결과의 팟 ID를 누르면 기존 팟 상세 화면이 열립니다.

### 통합 흐름 확인

1. 팟 만들기에서 가게와 메뉴, 픽업 장소, 1인 음식값과 요금을 입력합니다. 모집 마감과 픽업의 날짜·시간은 한국 시간입니다.
2. 생성 후 목록으로 돌아가 “기숙사에서 9천 원 안으로 뭐 먹을까?”처럼 질문합니다. 입력한 팟의 픽업 장소와 예상 총액이 이 조건에 맞아야 합니다.
3. 추천 결과에서 팟 상세를 열고 참여합니다. 기존 데모 참여 흐름에 따라 참여 인원이 증가합니다.

기존 시드 팟은 탐색 화면에서 계속 볼 수 있습니다. 추천에 필요한 픽업 일정과 가격 정보가 있는 팟만 AI 추천에 포함됩니다.

### 다음 연결 지점

- 인증은 `feature/auth` 브랜치의 `eat-da-auth/src/auth/AuthContext.tsx`와 Supabase 설정을 통해 공통 세션과 사용자 ID를 제공하도록 연결합니다. Supabase 스키마는 인증 브랜치의 `eat-da-auth/supabase/schema.sql`에 있습니다.
- 주문·수령·정산은 `src/domain`의 계산·검증 로직과 `src/features/orders/repository/OrderRepository.ts`를 재사용합니다. Vite 화면에서 사용할 때는 Next.js 화면과 라우팅 의존성을 별도로 옮겨야 합니다.
- 현재 팟 저장소는 브라우저 단위입니다. 팀 백엔드가 연결되면 팟 ID, 참여자 ID, 한국 시간 기준 입력을 변환한 Unix 밀리초, 원 단위 가격을 공통 계약으로 사용합니다.
