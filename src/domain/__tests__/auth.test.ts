import { describe, expect, it } from 'vitest';
import {
  authenticateUser,
  DEFAULT_SEED_PASSWORD,
  DomainRuleError,
  hashPassword,
  registerUser,
  StoredAuthUser,
  stripPasswordHash,
} from '..';

describe('도메인 인증 엔진 (학번 기반 회원가입/로그인)', () => {
  const seedUsers: StoredAuthUser[] = [
    {
      id: 'u-mingyu',
      studentId: '20245101',
      name: '전민규',
      department: '컴퓨터공학과 3학년',
      trustScore: 98,
      defaultPickupZoneId: 'CLC_FRONT',
      avatarEmoji: '🦁',
      passwordHash: hashPassword(DEFAULT_SEED_PASSWORD),
      createdAt: '2026-11-01T09:00:00.000Z',
    },
  ];

  it('유효한 8자리 학번·이름·비밀번호로 가입하면 신뢰도 100점과 기본 픽업존으로 생성된다', () => {
    const created = registerUser(
      {
        studentId: '20251234',
        name: '김한림',
        password: 'pass1234',
        passwordConfirm: 'pass1234',
      },
      seedUsers,
      new Date('2026-11-30T01:00:00.000Z'),
    );

    expect(created.id).toBe('u-20251234');
    expect(created.studentId).toBe('20251234');
    expect(created.name).toBe('김한림');
    expect(created.trustScore).toBe(100);
    expect(created.defaultPickupZoneId).toBe('CLC_FRONT');
    expect(created.passwordHash).not.toBe('pass1234');
    expect(created.passwordHash).toHaveLength(64);
  });

  it('8자리 숫자가 아닌 학번은 가입이 거부된다', () => {
    for (const badId of ['2024510', '202451012', '2024abcd', '']) {
      expect(() =>
        registerUser(
          {
            studentId: badId,
            name: '김한림',
            password: 'pass1234',
          },
          seedUsers,
        ),
      ).toThrow(DomainRuleError);
    }
  });

  it('이미 등록된 학번으로 중복 가입하면 오류가 발생한다', () => {
    expect(() =>
      registerUser(
        {
          studentId: '20245101',
          name: '중복학생',
          password: 'pass1234',
        },
        seedUsers,
      ),
    ).toThrow('이미 가입된 학번');
  });

  it('이름 길이, 비밀번호 길이, 비밀번호 확인 불일치를 검증한다', () => {
    expect(() =>
      registerUser(
        { studentId: '20251235', name: '김', password: 'pass1234' },
        seedUsers,
      ),
    ).toThrow('이름은 2자 이상');

    expect(() =>
      registerUser(
        { studentId: '20251235', name: '김한림', password: '123' },
        seedUsers,
      ),
    ).toThrow('비밀번호는 4자 이상');

    expect(() =>
      registerUser(
        {
          studentId: '20251235',
          name: '김한림',
          password: 'pass1234',
          passwordConfirm: 'pass9999',
        },
        seedUsers,
      ),
    ).toThrow('비밀번호가 일치하지 않습니다');
  });

  it('올바른 학번과 비밀번호로 로그인하면 passwordHash를 제거한 User 객체를 반환한다', () => {
    const user = authenticateUser(
      { studentId: '20245101', password: DEFAULT_SEED_PASSWORD },
      seedUsers,
    );

    expect(user).toEqual(stripPasswordHash(seedUsers[0]));
    expect('passwordHash' in user).toBe(false);
  });

  it('비밀번호가 틀리거나 존재하지 않는 학번이면 로그인이 실패한다', () => {
    expect(() =>
      authenticateUser({ studentId: '20245101', password: 'wrong' }, seedUsers),
    ).toThrow('학번 또는 비밀번호가 올바르지 않습니다.');

    expect(() =>
      authenticateUser({ studentId: '99999999', password: DEFAULT_SEED_PASSWORD }, seedUsers),
    ).toThrow('학번 또는 비밀번호가 올바르지 않습니다.');
  });
});
