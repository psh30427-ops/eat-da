# 잇다(EAT-DA)

한림대학교 캠퍼스 공동배달 통합 데모입니다. React와 Vite로 한 앱에서 팟 탐색·참여, AI 추천, 모집글, 학번 로그인, 주문·수령·정산, 절약 리포트를 시연할 수 있습니다.

## 팀원용 로컬 실행

1. [Git](https://git-scm.com/downloads)과 [Node.js 22 LTS](https://nodejs.org/en/download)를 설치합니다. 설치한 뒤 터미널을 새로 열고 `git --version`, `node --version`, `npm --version`으로 확인합니다.
2. 프로젝트를 둘 폴더에서 아래 명령을 순서대로 실행합니다. Windows에서는 명령 프롬프트(CMD), macOS·Linux에서는 터미널을 사용합니다.

```bash
git clone --branch integration/pot-ai-flow --single-branch https://github.com/psh30427-ops/eat-da.git
cd eat-da
npm ci
npm run dev
```

3. 터미널에 표시된 `Local` 주소를 브라우저에서 엽니다. 기본 주소는 `http://localhost:5173`입니다.
4. 상단 **로그인**에서 시연 계정을 선택해 팟 탐색, AI 추천, 주문·수령을 확인합니다. 로컬 데모 실행에는 별도 `.env` 설정이나 외부 AI API 키가 필요하지 않습니다. 팟과 모집글 초안은 각자 브라우저에 저장됩니다.

실행을 종료하려면 터미널에서 `Ctrl+C`를 누릅니다. 이미 복제했다면 통합 브랜치에서 `git pull`로 최신 변경을 받은 뒤 `npm ci`와 `npm run dev`를 실행합니다.

### 테스트와 빌드

```bash
npm test
npm run build
```

## 팀 Vercel 프리뷰 배포

1. 팀원의 Vercel 프로젝트에 이 GitHub 저장소를 연결합니다. 기존 프로젝트가 다른 저장소에 연결되어 있다면, 팀원의 Vercel 계정이나 팀에 이 저장소용 프로젝트를 별도로 추가합니다.
2. `integration/pot-ai-flow` 브랜치를 **Preview**로 배포합니다. 저장소 루트의 `vercel.json`에 Vite, `npm ci`, `npm run build`, 출력 폴더 `dist`, 앱 경로 새로고침 설정이 들어 있습니다. 프리뷰용 환경 변수는 필요하지 않습니다.
3. 팀원이 사용할 브라우저에서 프리뷰 주소와 `/ai` 직접 접속을 확인한 뒤, 이 README 상단에 **앱 열기** 링크를 추가합니다. 프리뷰에 접근 제한이 있으면 팀원의 계정에 접근 권한을 부여하거나 팀에서 승인한 방식으로 공유합니다.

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

1. 로그인하고 가게·메뉴·픽업 장소·가격·모집 마감과 픽업 시각을 입력해 팟을 만듭니다. 시각 입력은 한국 시간입니다.
2. 다른 시연 계정으로 로그인한 뒤 AI 추천에서 팟을 찾아 상세를 열고 참여합니다. 팟장과 참여자 계정은 주문에 이어집니다.
3. 팟장이 **이 팟으로 주문 시연**을 눌러 주문을 만듭니다. 이후 주문 상태를 진행하고 각 계정에서 수령을 확인한 뒤 최종 정산과 절약 리포트를 확인합니다.
4. **AI·추천**에서는 인기 메뉴로 모집글을 시작하거나 문장으로 조건을 채울 수 있습니다. 초안은 수정, 목록 저장, 복사, 팟 생성 폼 적용을 지원합니다.

추천 금액은 1인 음식값, 주문별 이용료, 10원 단위로 내린 배달비 분담액을 합한 예상액입니다. 최종 인원이 달라지면 금액도 달라질 수 있습니다. 이전 샘플 팟은 탐색에서 볼 수 있으며, 추천이나 주문 전환에는 일정·가격·참여 계정이 기록된 팟을 사용합니다.

이 통합본은 브라우저 저장소를 사용하는 데모입니다. 실제 학번 확인, 결제·배달 주문, 기기 간 데이터 공유는 백엔드 연동이 필요합니다. 독립 추천 API와 Supabase 인증 앱의 원본은 각각 GitHub의 `feature/ai-recommendations`, `feature/auth` 브랜치에 있습니다.
