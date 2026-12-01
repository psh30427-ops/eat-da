import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { demoAccount, supabase } from '../lib/supabase'
import type { UserProfile } from '../types'

type Result = { error: string | null }

interface AuthValue {
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<Result>
  signUp: (email: string, password: string, nickname: string) => Promise<Result & { needsConfirm: boolean }>
  demoLogin: () => Promise<Result>
  signOut: () => Promise<void>
  updateNickname: (nickname: string) => Promise<Result>
  demoVerify: () => Promise<Result>
}

const AuthContext = createContext<AuthValue | null>(null)

function korean(message: string): string {
  if (message.includes('Invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않습니다.'
  if (message.includes('already registered')) return '이미 가입된 이메일입니다. 로그인해 주세요.'
  if (message.includes('Email not confirmed')) return '메일함에서 이메일 인증을 먼저 완료해 주세요.'
  if (message.includes('at least 6')) return '비밀번호는 6자 이상이어야 합니다.'
  if (message.includes('rate limit')) return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'
  return `문제가 발생했습니다: ${message}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id
  const loadProfile = useCallback(async () => {
    if (!uid) return setProfile(null)
    const { data } = await supabase.from('users').select('*').eq('id', uid).maybeSingle()
    setProfile((data as UserProfile | null) ?? null)
  }, [uid])

  useEffect(() => {
    setProfileLoading(true)
    loadProfile().finally(() => setProfileLoading(false))
  }, [loadProfile])

  const signIn: AuthValue['signIn'] = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error: error ? korean(error.message) : null }
  }

  const signUp: AuthValue['signUp'] = async (email, password, nickname) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { nickname } } })
    return { error: error ? korean(error.message) : null, needsConfirm: !error && !data.session }
  }

  const demoLogin: AuthValue['demoLogin'] = async () => {
    if (!demoAccount.email || !demoAccount.password) return { error: '시연 계정이 설정되지 않았습니다.' }
    return signIn(demoAccount.email, demoAccount.password)
  }

  const updateNickname: AuthValue['updateNickname'] = async (nickname) => {
    if (!uid) return { error: '로그인이 필요합니다.' }
    const { error } = await supabase.from('users').update({ nickname }).eq('id', uid)
    if (!error) await loadProfile()
    return { error: error ? korean(error.message) : null }
  }

  const demoVerify: AuthValue['demoVerify'] = async () => {
    const { error } = await supabase.rpc('demo_verify_me')
    if (!error) await loadProfile()
    return { error: error ? korean(error.message) : null }
  }

  const value: AuthValue = {
    session,
    profile,
    loading: !ready || profileLoading,
    signIn,
    signUp,
    demoLogin,
    signOut: async () => {
      await supabase.auth.signOut()
    },
    updateNickname,
    demoVerify,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 사용할 수 있습니다.')
  return ctx
}
