import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/AuthContext'
import { demoAccount } from '../lib/supabase'

const input =
  'w-full rounded-lg border border-line bg-white px-4 py-3 text-base placeholder:text-muted/70 focus:border-moss'

export default function AuthScreen() {
  const { signIn, signUp, demoLogin } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    if (mode === 'login') {
      const { error } = await signIn(email.trim(), password)
      setError(error)
    } else {
      if (nickname.trim().length < 2) {
        setError('닉네임은 2자 이상 입력해 주세요.')
      } else {
        const res = await signUp(email.trim(), password, nickname.trim())
        setError(res.error)
        if (res.needsConfirm) setNotice('가입 확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.')
      }
    }
    setBusy(false)
  }

  async function demo() {
    setBusy(true)
    setError((await demoLogin()).error)
    setBusy(false)
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <header className="bg-moss px-6 pb-10 pt-16 text-white">
        <h1 className="text-6xl font-extrabold tracking-tight text-sun">잇다</h1>
        <p className="mt-3 text-lg font-medium">주문은 같이, 식사는 따로 또는 같이</p>
        <p className="mt-1 text-sm text-white/75">한림대학교 재학생 공동주문</p>
      </header>

      <section className="flex-1 px-6 py-8">
        <div className="mb-6 grid grid-cols-2 rounded-lg bg-line/60 p-1" role="tablist">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => { setMode(m); setError(null); setNotice(null) }}
              className={`rounded-md py-2 text-sm font-semibold ${mode === m ? 'bg-white text-moss shadow-sm' : 'text-muted'}`}
            >
              {m === 'login' ? '로그인' : '가입하기'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <input className={input} placeholder="닉네임 (팟에 표시돼요)" value={nickname} onChange={(e) => setNickname(e.target.value)} autoComplete="nickname" required />
          )}
          <input className={input} type="email" placeholder="학교 이메일 (예: name@hallym.ac.kr)" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          <input className={input} type="password" placeholder="비밀번호 (6자 이상)" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={6} required />

          {error && <p role="alert" className="text-sm font-medium text-alert">{error}</p>}
          {notice && <p role="status" className="text-sm font-medium text-moss">{notice}</p>}

          <button disabled={busy} className="w-full rounded-lg bg-moss py-3.5 text-base font-bold text-white active:bg-moss-deep disabled:opacity-60">
            {busy ? '처리 중…' : mode === 'login' ? '로그인' : '가입하고 시작하기'}
          </button>
        </form>

        {demoAccount.email && (
          <div className="mt-6 border-t border-line pt-6">
            <button onClick={demo} disabled={busy} className="w-full rounded-lg border-2 border-sun bg-sun/20 py-3.5 text-base font-bold disabled:opacity-60">
              시연 계정으로 바로 입장
            </button>
            <p className="mt-2 text-center text-xs text-muted">시연용 서비스입니다. 결제·주문은 모두 가상으로 처리됩니다.</p>
          </div>
        )}
      </section>
    </main>
  )
}
