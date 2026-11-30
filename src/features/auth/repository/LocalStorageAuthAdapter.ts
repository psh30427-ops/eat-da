import {
  authenticateUser,
  DEFAULT_SEED_PASSWORD,
  hashPassword,
  LoginInput,
  registerUser,
  SignupInput,
  StoredAuthUser,
  stripPasswordHash,
  User,
} from '@/domain';
import { createSeedUsers } from '@/features/orders/data/seedData';
import { STORAGE_KEYS } from '@/features/orders/repository/LocalStorageMockAdapter';
import { AuthRepository } from './AuthRepository';

const AUTH_STORAGE_KEYS = {
  credentials: 'eatda.mvp.authCredentials.v1',
  sessionUserId: 'eatda.mvp.sessionUserId.v1',
};

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readJson<T>(key: string, fallback: () => T): T {
  if (!isBrowser()) {
    return fallback();
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const initial = fallback();
      window.localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function buildDefaultCredentials(): Record<string, string> {
  const defaultHash = hashPassword(DEFAULT_SEED_PASSWORD);
  const map: Record<string, string> = {};
  for (const user of createSeedUsers()) {
    map[user.id] = defaultHash;
  }
  return map;
}

export class LocalStorageAuthAdapter implements AuthRepository {
  private memoryUsers: User[] | null = null;
  private memoryCredentials: Record<string, string> | null = null;
  private memorySessionUserId: string | null = null;

  private ensureState(): {
    users: User[];
    credentials: Record<string, string>;
    sessionUserId: string | null;
  } {
    if (!isBrowser()) {
      if (!this.memoryUsers) {
        this.memoryUsers = createSeedUsers();
      }
      if (!this.memoryCredentials) {
        this.memoryCredentials = buildDefaultCredentials();
      }
      return {
        users: this.memoryUsers,
        credentials: this.memoryCredentials,
        sessionUserId: this.memorySessionUserId,
      };
    }

    const seedUsers = createSeedUsers();
    const rawUsers = readJson<User[]>(STORAGE_KEYS.users, () => seedUsers);
    let usersMigrated = false;
    const users = rawUsers.map((u) => {
      if (u.studentId) return u;
      usersMigrated = true;
      const seedMatch = seedUsers.find((s) => s.id === u.id);
      return {
        ...u,
        studentId: seedMatch?.studentId ?? '20240000',
      };
    });
    if (usersMigrated) {
      writeJson(STORAGE_KEYS.users, users);
    }

    const credentials = readJson<Record<string, string>>(
      AUTH_STORAGE_KEYS.credentials,
      () => buildDefaultCredentials(),
    );
    const defaultHash = hashPassword(DEFAULT_SEED_PASSWORD);
    let credMigrated = false;
    for (const seedUser of seedUsers) {
      if (!credentials[seedUser.id]) {
        credentials[seedUser.id] = defaultHash;
        credMigrated = true;
      }
    }
    if (credMigrated) {
      writeJson(AUTH_STORAGE_KEYS.credentials, credentials);
    }

    const sessionUserId = window.localStorage.getItem(AUTH_STORAGE_KEYS.sessionUserId);
    return { users, credentials, sessionUserId };
  }

  private toStoredAuthUsers(users: User[], credentials: Record<string, string>): StoredAuthUser[] {
    const defaultHash = hashPassword(DEFAULT_SEED_PASSWORD);
    return users.map((u) => ({
      ...u,
      passwordHash: credentials[u.id] ?? defaultHash,
      createdAt: '2026-11-01T00:00:00.000Z',
    }));
  }

  async signup(input: SignupInput): Promise<User> {
    const state = this.ensureState();
    const storedUsers = this.toStoredAuthUsers(state.users, state.credentials);
    const created = registerUser(input, storedUsers, new Date());
    const publicUser = stripPasswordHash(created);

    const nextUsers = [...state.users, publicUser];
    const nextCredentials = {
      ...state.credentials,
      [publicUser.id]: created.passwordHash,
    };

    if (isBrowser()) {
      writeJson(STORAGE_KEYS.users, nextUsers);
      writeJson(AUTH_STORAGE_KEYS.credentials, nextCredentials);
      window.localStorage.setItem(AUTH_STORAGE_KEYS.sessionUserId, publicUser.id);
    } else {
      this.memoryUsers = nextUsers;
      this.memoryCredentials = nextCredentials;
      this.memorySessionUserId = publicUser.id;
    }

    return publicUser;
  }

  async login(input: LoginInput): Promise<User> {
    const state = this.ensureState();
    const storedUsers = this.toStoredAuthUsers(state.users, state.credentials);
    const user = authenticateUser(input, storedUsers);

    if (isBrowser()) {
      window.localStorage.setItem(AUTH_STORAGE_KEYS.sessionUserId, user.id);
    } else {
      this.memorySessionUserId = user.id;
    }

    return user;
  }

  async logout(): Promise<void> {
    if (isBrowser()) {
      window.localStorage.removeItem(AUTH_STORAGE_KEYS.sessionUserId);
    } else {
      this.memorySessionUserId = null;
    }
  }

  async getCurrentUser(): Promise<User | null> {
    const state = this.ensureState();
    if (!state.sessionUserId) return null;
    return state.users.find((u) => u.id === state.sessionUserId) ?? null;
  }

  async listUsers(): Promise<User[]> {
    return this.ensureState().users;
  }

  async resetAuthSeed(): Promise<User[]> {
    const users = createSeedUsers();
    const credentials = buildDefaultCredentials();
    if (isBrowser()) {
      writeJson(STORAGE_KEYS.users, users);
      writeJson(AUTH_STORAGE_KEYS.credentials, credentials);
      window.localStorage.removeItem(AUTH_STORAGE_KEYS.sessionUserId);
    } else {
      this.memoryUsers = users;
      this.memoryCredentials = credentials;
      this.memorySessionUserId = null;
    }
    return users;
  }
}
