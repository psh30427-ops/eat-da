# 잇다(EAT-DA)

한림대학교 캠퍼스 공동배달 통합 데모입니다. React와 Vite로 한 앱에서 팟 탐색·참여, AI 추천, 모집글, 학번 로그인, 주문·수령·정산, 절약 리포트를 시연할 수 있습니다.

## 앱 프리뷰

[디자인 브랜치 프리뷰](https://eat-da-git-design-pot-discovery-home-psh30427-ops.vercel.app/)

`design/pot-discovery-home` 브랜치의 Vercel 프리뷰입니다. 일반 주소는 Vercel 로그인을 요구할 수 있습니다. 팀원은 별도로 전달받은 공유 링크로 로그인 없이 앱을 열 수 있습니다. 공유 링크에는 접근 코드가 포함되므로 공개 저장소에 올리지 않습니다.

## 팀원용 로컬 실행

1. [Git](https://git-scm.com/downloads)과 [Node.js 22 LTS](https://nodejs.org/en/download)를 설치합니다. 설치한 뒤 터미널을 새로 열고 `git --version`, `node --version`, `npm --version`으로 확인합니다.
2. 프로젝트를 둘 폴더에서 아래 명령을 순서대로 실행합니다. Windows에서는 명령 프롬프트(CMD), macOS·Linux에서는 터미널을 사용합니다.

```bash
git clone --branch design/pot-discovery-home --single-branch https://github.com/psh30427-ops/eat-da.git
cd eat-da
npm ci
npm run dev
```

3. 터미널에 표시된 `Local` 주소를 브라우저에서 엽니다. 기본 주소는 `http://localhost:5173`입니다.
4. 상단 **로그인**에서 시연 계정을 선택해 팟 탐색, AI 추천, 주문·수령을 확인합니다. 로컬 데모 실행에는 별도 `.env` 설정이나 외부 AI API 키가 필요하지 않습니다. 팟과 모집글 초안은 각자 브라우저에 저장됩니다.

실행을 종료하려면 터미널에서 `Ctrl+C`를 누릅니다. 이미 복제했다면 디자인 브랜치에서 `git pull`로 최신 변경을 받은 뒤 `npm ci`와 `npm run dev`를 실행합니다.

### 테스트와 빌드

```bash
npm test
npm run build
```

## 팀 Vercel 프리뷰 배포

1. Vercel 대시보드에서 `psh30427-ops/eat-da` 저장소에 연결된 프로젝트를 엽니다. 연결된 프로젝트가 없다면 **Add New → Project**에서 저장소를 가져옵니다. 첫 배포가 `main`의 **Production**으로 표시되면 배포 버튼을 누르기 전에 팀에 확인합니다.
2. 프로젝트의 **배치** 탭에서 `design/pot-discovery-home` 브랜치의 **미리보기**를 찾습니다. 이미 있으면 해당 배포를 열고 최신 커밋인지 확인합니다. 새 프리뷰가 필요하면 브랜치 주소를 입력합니다.

   ```text
   https://github.com/psh30427-ops/eat-da/tree/design/pot-discovery-home
   ```

3. 배포 환경이 **Preview**인지 확인하고 생성합니다. 저장소 루트의 `vercel.json`에 Vite, `npm ci`, `npm run build`, 출력 폴더 `dist`, 앱 경로 새로고침 설정이 들어 있습니다. 데모에 필요한 별도 환경 변수는 없습니다.
4. 상태가 **준비됨**이 되면 **방문**으로 앱을 엽니다. 홈과 `/ai` 직접 접속을 확인하고, 배포 상세의 **공유하기**에서 팀원용 공유 링크를 복사합니다. 해당 링크를 로그아웃 상태의 브라우저에서 확인합니다.
5. 확인한 공유 링크를 팀원에게 직접 전달합니다. 접근 코드가 포함된 공유 링크는 공개 README에 올리지 않습니다.

프리뷰 검토가 끝날 때까지 `main` 배포와 [PR #1](https://github.com/psh30427-ops/eat-da/pull/1) 병합은 보류합니다.

[Vercel 공식 안내 — Git 브랜치에서 배포 만들기](https://vercel.com/docs/git#creating-a-deployment-from-a-git-reference)

## 코드 위치

| 위치 | 역할 |
| --- | --- |
| `index.html`, `src/main.jsx` | Vite 진입점과 앱 라우팅, 공통 상태 연결 |
| `src/app` | 공통 메뉴와 레이아웃, 전역 스타일 |
| `src/features/pots` | 팟 탐색·생성·참여와 브라우저 팟 저장소 |
| `src/features/recommendation` | 자연어 팟 추천, 인기 메뉴, 모집글 작성·편집·저장·복사, 추천 테스트 |
| `src/features/auth` | 시연용 로그인·회원가입과 프로필 |
| `src/features/orders`, `src/features/notifications` | 주문 상태, 알림, QR/코드 수령 화면, 정산 영수증 |
| `src/features/report` | 사용자 절약 리포트 |
| `src/domain` | 공통 픽업존·시각 처리, 주문·수령·정산 규칙과 도메인 테스트 |

## 시연 흐름

1. 로그인하고 가게·메뉴·식사 방식·공동배달 방식·픽업 장소·가격·모집 마감과 픽업 시각을 입력해 팟을 만듭니다. 시각 입력은 한국 시간입니다.
2. 다른 시연 계정으로 로그인한 뒤 AI 추천에서 팟을 찾아 상세를 열고 참여합니다. 각자 메뉴 주문과 최소금액 채우기형에서는 참여자가 자신의 메뉴와 금액을 입력합니다. 한 메뉴 나눔형은 팟의 공통 메뉴를 사용합니다.
3. 팟장이 모집 인원 2명 이상, 최소 주문 금액 등 성립 조건을 채운 뒤 **이 팟으로 주문 시연**을 누르면 팟의 방식·참여자별 메뉴·픽업 시각이 주문에 전달되고 모집이 확정됩니다. 이후 주문 상태를 진행하고 각 계정에서 수령을 확인한 뒤 최종 정산과 절약 리포트를 확인합니다. 주문 화면의 **새 팟 만들기**도 같은 팟 생성 폼을 엽니다.
4. **AI·추천**에서는 인기 메뉴로 모집글을 시작하거나 문장으로 조건을 채울 수 있습니다. 초안은 수정, 목록 저장, 복사, 팟 생성 폼 적용을 지원합니다. 모집글에 없는 가게·가격·공동배달 방식은 팟 생성 폼에서 입력합니다.

추천 금액은 1인 음식값, 주문별 이용료, 10원 단위로 내린 배달비 분담액을 합한 예상액입니다. 각자 메뉴 주문에서는 참여자의 메뉴값에 따라 실제 청구액이 달라집니다. 샘플 팟도 일정·가격·시연 계정이 기록되어 추천과 주문 시연에 사용할 수 있습니다.

이 통합본은 브라우저 저장소를 사용하는 데모입니다. 실제 학번 확인, 결제·배달 주문, 기기 간 데이터 공유는 백엔드 연동이 필요합니다. 독립 추천 API와 Supabase 인증 앱의 원본은 각각 GitHub의 `feature/ai-recommendations`, `feature/auth` 브랜치에 있습니다.
