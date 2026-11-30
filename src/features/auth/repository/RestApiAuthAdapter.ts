import { LoginInput, SignupInput, User } from '@/domain';
import { AuthRepository } from './AuthRepository';

/**
 * 김재훈님 공통 백엔드 인증 API 연동용 어댑터 (SPEC.md 기준).
 */
export class RestApiAuthAdapter implements AuthRepository {
  constructor(private readonly baseUrl = '/api/v1') {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      credentials: 'include',
      ...init,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  }

  signup(input: SignupInput): Promise<User> {
    return this.request<User>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  login(input: LoginInput): Promise<User> {
    return this.request<User>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async logout(): Promise<void> {
    await this.request<{ ok: boolean }>('/auth/logout', {
      method: 'POST',
    });
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      return await this.request<User>('/auth/me');
    } catch {
      return null;
    }
  }

  listUsers(): Promise<User[]> {
    return this.request<User[]>('/users');
  }

  resetAuthSeed(): Promise<User[]> {
    return this.request<User[]>('/auth/reset', { method: 'POST' });
  }
}
