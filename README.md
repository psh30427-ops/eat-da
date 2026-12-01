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
