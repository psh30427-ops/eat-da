import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && key)
export const demoAccount = {
  email: import.meta.env.VITE_DEMO_EMAIL as string | undefined,
  password: import.meta.env.VITE_DEMO_PASSWORD as string | undefined,
}

// 다른 파트(팟/주문/신고)도 이 클라이언트를 그대로 가져다 쓰면 됩니다.
export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing-key')
