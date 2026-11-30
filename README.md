# 잇다(EAT-DA) AI·추천

한림대 공동배달 앱의 AI·추천 기능을 샘플 팟으로 확인할 수 있는 React + TypeScript + Vite 프로젝트입니다. 한국어 문장 해석과 모집글 생성은 브라우저에서 규칙 기반으로 처리합니다. 추천 화면은 같은 서버의 추천 API를 호출합니다. 외부 AI API 키는 필요 없습니다.

## 실행 및 검증

```powershell
npm.cmd ci
npm.cmd run dev
```

터미널에 표시된 로컬 주소를 엽니다.

1. 추천 입력에 “기숙사에서 9천 원으로 함께 먹고 싶어요”를 넣고 **조건 채우기 → 추천받기 → 팟 상세 보기**를 누릅니다. 샘플 피자 팟의 예상 총액은 8,200원입니다.
2. “오늘 저녁 7시쯤” 같은 시간을 추가하면 한국 시간으로 입력란에 채워집니다. 픽업 시간이 앞뒤 30분 이내인 모집 중 팟만 표시합니다. 샘플 팟은 각 픽업 시각의 20분 전까지 모집하며, 당일 모집 마감이 지났으면 다음 날 일정을 사용합니다.
3. **모집글 자동 작성**에 “내일 저녁 7시 CLC 앞에서 세 명, 각자 먹기”를 넣습니다. 네 항목이 채워지고, 인원 등 폼 값을 바꾸면 초안도 갱신됩니다.
4. 시각을 “7시나 8시”로 바꿔 입력하면 추천과 모집 화면 모두에서 직접 선택하라는 안내가 표시됩니다.

```powershell
npm.cmd test
npm.cmd run build
```

팟의 자리가 남아 있고 모집 마감 전인 경우에만 추천합니다. 예상 총액은 음식값, 본인까지 포함해 나눈 배달비의 원 단위 올림값, 1인 이용료를 더해 계산합니다. 낮은 예상 총액 순으로 최대 3개를 표시합니다.

## 추천 API

개발 서버에서 `GET /api/recommendations`를 호출하면 현재 팟 목록을 대상으로 추천합니다.
빌드 결과를 확인할 때는 `npm.cmd exec vite preview`에서도 같은 경로를 사용할 수 있습니다.
정적 호스팅에 배포할 경우 같은 경로를 팀 서버에 연결해야 합니다.

| 쿼리 | 형식 |
| --- | --- |
| `budget` | 양의 정수, 원 단위 |
| `pickupZone` | CLC 앞 / 기숙사 / 학생회관 |
| `mealStyle` | 따로 먹어요 / 같이 먹어요 / 상관없어요 |
| `targetPickupTime` | 선택 사항, Unix 밀리초 |

성공 응답은 `{ results: [...] }`이며 각 항목에는 `pot`, `splitCount`, `deliveryShare`, `total`, `reasons`가 있습니다. 조건에 맞는 팟이 없으면 `results`는 빈 배열입니다. 잘못된 조건은 400, GET 이외의 요청은 405, 데이터 조회 실패는 503을 반환합니다.

`vite.config.ts`에서 `createRecommendationHandler(loadPots)`에 전달하는 데이터 공급 함수를 팀 데이터 조회 함수로 교체합니다. 비동기 함수도 지원하며 매 요청마다 호출합니다. 팀 데이터는 `src/types/pot.ts`의 `Pot` 형태로 반환하면 됩니다. 팀 서버에 붙일 때는 `server/recommendations.ts`의 핸들러에 HTTP 메서드와 쿼리 파라미터를 전달합니다.

## 팀 프로젝트 연동

- **팟 데이터** — [Pot 타입](src/types/pot.ts)에 맞춰 실제 목록을 반환합니다. 가격과 요금은 원 단위, `deliveryFee`는 팟 전체 배달비, `serviceFee`는 개인 이용료, `participants`는 현재 참여자 수입니다. `deadline`과 `pickupTime`은 Unix 밀리초입니다.
- **팟 상세** — 결과의 `pot.id`를 팀 팟 상세 화면의 식별자로 사용합니다. 현재 데모는 추천 페이지 안에서 상세를 표시합니다.
- **모집 폼** — [parseRecruitment](src/features/recommendation/parseRecruitment.ts)는 `targetPickupTime`, `pickupZone`, `people`, `mealStyle`을 반환합니다. 누락되거나 모호한 필드는 `undefined`입니다. 팀 폼에 확인된 값만 채우고, 사용자가 검토한 값을 기존 팟 생성 흐름에 넘기면 됩니다. 모집 초안은 [RecruitmentDraft](src/features/recommendation/RecruitmentDraft.tsx)에서 확인할 수 있습니다.

## 현재 팟과 인기 메뉴

`GET /api/pot-insights`에서 현재 모집 중인 팟과 과거 주문 건수가 많은 메뉴 최대 3개를 반환합니다. 선택 쿼리 `day`는 일요일 0부터 토요일 6, `period`는 아침 0부터 야식 4입니다. 시간대는 실제 주문 시각의 한국 시간 기준이며, 과거 주문 필터는 현재 팟 목록에 적용되지 않습니다.

`vite.config.ts`의 `loadPots`는 추천과 현재 팟 조회에서 공통으로 사용합니다. 인기 메뉴는 `createPotInsightsHandler`의 두 번째 인자에 주문 이력 조회 함수를 전달해 팀 데이터에 연결할 수 있습니다. 실제 집계로 연결한 뒤 세 번째 인자인 샘플 표시 여부를 `false`로 바꿉니다.
