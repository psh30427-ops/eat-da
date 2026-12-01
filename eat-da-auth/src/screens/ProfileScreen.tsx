import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'

const label = 'text-sm text-muted'

export default function ProfileScreen() {
  const { profile, signOut, updateNickname, demoVerify } = useAuth()
  const [editing, setEditing] = useState(false)
  const [nickname, setNickname] = useState(profile?.nickname ?? '')
  const [message, setMessage] = useState<string | null>(null)
  if (!profile) return null

  async function save() {
    const { error } = await updateNickname(nickname.trim())
    setMessage(error ?? '닉네임을 저장했어요.')
    if (!error) setEditing(false)
  }

  async function verify() {
    const { error } = await demoVerify()
    setMessage(error ?? '시연용 재학생 인증을 완료했어요.')
  }

  async function logout() {
    if (window.confirm('로그아웃할까요?')) await signOut()
  }

  const joined = new Date(profile.created_at).toLocaleString('ko-KR', { dateStyle: 'long', timeStyle: 'short' })

  return (
    <main className="min-h-dvh pb-10">
      <header className="bg-moss px-6 pb-8 pt-12 text-white">
        <p className="text-sm text-white/75">마이페이지</p>
        <h1 className="mt-1 text-3xl font-extrabold">{profile.nickname}</h1>
        <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
          <span className={`rounded-full px-3 py-1 ${profile.student_verified ? 'bg-sun text-ink' : 'bg-white/20'}`}>
            {profile.student_verified ? '✔ 재학생 인증 완료' : '재학생 인증 필요'}
          </span>
          {profile.role === 'admin' && <span className="rounded-full bg-white/20 px-3 py-1">운영자</span>}
        </div>
      </header>

      <div className="space-y-4 px-6 pt-6">
        {message && <p role="status" className="rounded-lg bg-sun/25 px-4 py-3 text-sm font-medium">{message}</p>}

        <section className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-bold">내 정보</h2>
          <dl className="mt-3 space-y-3">
            <div><dt className={label}>학교 이메일</dt><dd className="font-medium">{profile.email}</dd></div>
            <div><dt className={label}>가입 일시</dt><dd className="font-medium">{joined}</dd></div>
            <div><dt className={label}>사용자 ID</dt><dd className="font-mono text-sm">{profile.id.slice(0, 8)}</dd></div>
            <div>
              <dt className={label}>닉네임</dt>
              {editing ? (
                <dd className="mt-1 flex gap-2">
                  <input value={nickname} onChange={(e) => setNickname(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2" />
                  <button onClick={save} className="rounded-lg bg-moss px-4 font-semibold text-white">저장</button>
                </dd>
              ) : (
                <dd className="flex items-center justify-between font-medium">
                  {profile.nickname}
                  <button onClick={() => { setNickname(profile.nickname); setEditing(true) }} className="text-sm font-semibold text-moss">수정</button>
                </dd>
              )}
            </div>
          </dl>
        </section>

        {!profile.student_verified && (
          <section className="rounded-xl border border-line bg-white p-5">
            <h2 className="font-bold">재학생 인증</h2>
            <p className="mt-2 text-sm text-muted">학교 이메일(@hallym.ac.kr)로 가입하면 인증 상태가 자동으로 적용돼요. 실제 학교 인증 연동은 시연에서 제외되어 있어요.</p>
            <button onClick={verify} className="mt-3 w-full rounded-lg border-2 border-moss py-3 font-bold text-moss">시연용 인증 완료 처리</button>
          </section>
        )}

        <section className="rounded-xl border border-moss/30 bg-moss/5 p-5 text-sm">
          <h2 className="font-bold text-moss">서버에 저장된 정보예요</h2>
          <p className="mt-1 text-muted">이 화면의 정보는 서버 DB에서 불러왔어요. 다른 기기에서 같은 계정으로 로그인하면 똑같이 보여요.</p>
        </section>

        <button onClick={logout} className="w-full rounded-lg border border-line bg-white py-3.5 font-semibold text-alert">로그아웃</button>
      </div>
    </main>
  )
}
