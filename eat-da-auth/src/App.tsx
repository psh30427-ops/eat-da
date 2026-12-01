import { AuthProvider, useAuth } from './auth/AuthContext'
import { isConfigured } from './lib/supabase'
import AuthScreen from './screens/AuthScreen'
import ProfileScreen from './screens/ProfileScreen'

function Shell() {
  const { session, profile, loading } = useAuth()
  if (loading) return <p className="grid min-h-dvh place-items-center text-muted">불러오는 중…</p>
  if (!session) return <AuthScreen />
  if (!profile)
    return <p className="grid min-h-dvh place-items-center px-6 text-center">사용자 정보를 찾을 수 없습니다. supabase/schema.sql을 실행했는지 확인해 주세요.</p>
  return <ProfileScreen />
}

export default function App() {
  if (!isConfigured)
    return (
      <main className="mx-auto grid min-h-dvh max-w-[430px] place-items-center px-6 text-center">
        <div>
          <h1 className="text-xl font-bold">서버 연결 설정이 필요합니다</h1>
          <p className="mt-2 text-muted">.env 파일에 VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 입력한 뒤 다시 실행해 주세요.</p>
        </div>
      </main>
    )
  return (
    <div className="mx-auto min-h-dvh max-w-[430px] bg-paper">
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </div>
  )
}
