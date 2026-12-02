# 잇다(EAT-DA)

한림대학교 캠퍼스 공동배달 통합 데모입니다. React와 Vite로 한 앱에서 팟 탐색·참여, AI 추천, 모집글, 학번 로그인, 주문·수령·정산, 절약 리포트를 시연할 수 있습니다.

## 앱 프리뷰

[디자인 브랜치 앱 열기](https://eat-da-git-design-pot-discovery-home-psh30427-ops.vercel.app/)

`design/pot-discovery-home` 브랜치의 Vercel 프리뷰입니다. 팀원은 설치 없이 브라우저에서 팟 탐색 화면을 확인할 수 있습니다.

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

1. Vercel 대시보드에서 `psh30427-ops/eat-da` 저장소에 연결된 프로젝트를 엽니다. 연결된 프로젝트가 없다면 **Add New → Project**에서 저장소를 가져옵니다. 첫 배포가 `main`의 **Production**으로 표시되면 배포 버튼을 누르기 전에 팀에 확인합니다.
2. 프로젝트의 **Deployments** 탭에서 `integration/pot-ai-flow` 브랜치의 **Preview**를 찾습니다. 이미 있으면 해당 배포를 열고 최신 커밋인지 확인합니다. 새 프리뷰가 필요하면 **Create Deployment**를 누르고 아래 브랜치 주소를 입력합니다.

   ```text
   https://github.com/psh30427-ops/eat-da/tree/integration/pot-ai-flow
   ```

3. 배포 환경이 **Preview**인지 확인하고 생성합니다. 저장소 루트의 `vercel.json`에 Vite, `npm ci`, `npm run build`, 출력 폴더 `dist`, 앱 경로 새로고침 설정이 들어 있습니다. 데모에 필요한 별도 환경 변수는 없습니다.
4. 상태가 **Ready**가 되면 **Visit**으로 앱을 엽니다. 홈과 `/ai` 직접 접속을 확인하고, 공유받을 팀원 계정에서도 주소가 열리는지 확인합니다. 접근 제한이 있다면 팀에서 승인한 방식으로 공유합니다.
5. 확인한 프리뷰 주소를 팀에 보내고, 이 README 상단에 **앱 열기** 링크를 추가합니다.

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

1. 로그인하고 가게·메뉴·픽업 장소·가격·모집 마감과 픽업 시각을 입력해 팟을 만듭니다. 시각 입력은 한국 시간입니다.
2. 다른 시연 계정으로 로그인한 뒤 AI 추천에서 팟을 찾아 상세를 열고 참여합니다. 팟장과 참여자 계정은 주문에 이어집니다.
3. 팟장이 **이 팟으로 주문 시연**을 눌러 주문을 만듭니다. 이후 주문 상태를 진행하고 각 계정에서 수령을 확인한 뒤 최종 정산과 절약 리포트를 확인합니다.
4. **AI·추천**에서는 인기 메뉴로 모집글을 시작하거나 문장으로 조건을 채울 수 있습니다. 초안은 수정, 목록 저장, 복사, 팟 생성 폼 적용을 지원합니다.

추천 금액은 1인 음식값, 주문별 이용료, 10원 단위로 내린 배달비 분담액을 합한 예상액입니다. 최종 인원이 달라지면 금액도 달라질 수 있습니다. 이전 샘플 팟은 탐색에서 볼 수 있으며, 추천이나 주문 전환에는 일정·가격·참여 계정이 기록된 팟을 사용합니다.

이 통합본은 브라우저 저장소를 사용하는 데모입니다. 실제 학번 확인, 결제·배달 주문, 기기 간 데이터 공유는 백엔드 연동이 필요합니다. 독립 추천 API와 Supabase 인증 앱의 원본은 각각 GitHub의 `feature/ai-recommendations`, `feature/auth` 브랜치에 있습니다.
