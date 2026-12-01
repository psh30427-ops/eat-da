// 개발계획서 8.1 users 테이블과 동일한 구조 (다른 파트에서도 import 해서 사용)
export type UserRole = 'user' | 'admin'

export interface UserProfile {
  id: string
  nickname: string
  email: string
  student_verified: boolean
  role: UserRole
  created_at: string
}
