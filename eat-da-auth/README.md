# 잇다(EAT-DA) — 인증·서버 기반 파트

담당 범위: 로그인 · 재학생 인증 · 사용자 정보 · 공통 DB/서버/배포  
완료 기준: 로그인한 사용자가 서버에 저장되고, 다른 기기에서도 확인된다.

---

## 🚀 팀원 빠른 시작 (3단계)

### 1단계. Node.js 설치 (최초 1회)
👉 https://nodejs.org 에서 **LTS 버전** 다운로드 후 설치  
설치 후 PowerShell(또는 cmd)을 **새로 열기**

### 2단계. `.env` 파일 설정
`.env.example` 파일을 복사해서 `.env`로 이름 변경 후, 아래 값 채우기:
```
VITE_SUPABASE_URL=https://여기에-프로젝트-URL.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...여기에-anon-key...
VITE_DEMO_EMAIL=demo@example.invalid
VITE_DEMO_PASSWORD=YOUR_DEMO_PASSWORD
```
> Supabase URL과 KEY는 팀장에게 받으세요.

### 3단계. 실행

**방법 A — 더블클릭 (Windows)**  
`시작하기.bat` 파일을 더블클릭하면 자동으로 설치 후 실행됩니다.

**방법 B — 직접 명령어**
```bash
npm install      # 최초 1회만
npm run dev      # 앱 실행
```
브라우저에서 http://localhost:5173 접속

---

## 📁 프로젝트 구조

```
eat-da-auth/
├── src/
│   ├── auth/
│   │   └── AuthContext.tsx     # 로그인 상태 관리 (useAuth 훅)
│   ├── lib/
│   │   └── supabase.ts         # Supabase 클라이언트
│   ├── screens/
│   │   ├── AuthScreen.tsx      # 로그인/회원가입 화면
│   │   └── ProfileScreen.tsx   # 사용자 프로필 화면
│   ├── types.ts                # 타입 정의
│   └── App.tsx                 # 메인 앱
├── supabase/
│   └── schema.sql              # DB 스키마 (Supabase에 한 번만 실행)
├── .env.example                # 환경변수 예시 (이걸 복사해서 .env 만들기)
└── 시작하기.bat                # Windows 자동 실행 스크립트
```

---

## 🔗 팀원 코드 연동 방법

```tsx
// 로그인 사용자 정보 가져오기
import { useAuth } from './auth/AuthContext'
const { profile, session } = useAuth()

// DB 접근 (RLS 적용됨)
import { supabase } from './lib/supabase'

// 타입 사용
import type { UserProfile } from './types'
```

- `App.tsx`의 `<ProfileScreen />` 자리에 팀원 화면(홈/팟 등)을 붙이면 됩니다.
- 팟·참여·신고 테이블은 `schema.sql`에 이미 있습니다.
- 다른 사용자 닉네임은 `public_profiles` 뷰로 조회합니다 (이메일 비공개).

---

## ☁️ Supabase 초기 설정 (팀장만 1회)

1. [supabase.com](https://supabase.com) 에서 새 프로젝트 생성
2. SQL Editor → `supabase/schema.sql` 전체 붙여넣고 **Run**
3. Authentication → Providers → Email → **Confirm email 끄기** (시연용)
4. Project Settings → API 에서 `Project URL`, `anon public` 키 복사 → 팀원에게 공유
5. 시연 계정: Authentication → Users → Add user → `demo@example.invalid` / `YOUR_DEMO_PASSWORD` (Auto Confirm 체크)
6. (선택) 운영자 지정 — SQL Editor에서:
   `update public.users set role = 'admin' where email = 'admin@hallym.ac.kr';`

---

## 🚢 Vercel 배포

1. GitHub에 push → [vercel.com](https://vercel.com) → Import Project
2. Environment Variables에 `.env`의 4개 값 입력 → Deploy
3. 발급된 주소로 폰·PC 양쪽 로그인해서 같은 정보인지 확인

---

## ✅ 시연 체크리스트

- [ ] 시연 계정 버튼으로 입장된다
- [ ] 새 계정 가입 후 Supabase Table Editor의 `users`에 행이 생긴다
- [ ] 다른 기기에서 같은 계정으로 로그인하면 닉네임·가입일이 같다
- [ ] 닉네임 수정이 다른 기기에도 반영된다
