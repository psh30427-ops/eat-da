import { LoginInput, SignupInput, User } from '@/domain';

export interface AuthRepository {
  signup(input: SignupInput): Promise<User>;
  login(input: LoginInput): Promise<User>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<User | null>;
  listUsers(): Promise<User[]>;
  resetAuthSeed(): Promise<User[]>;
}
