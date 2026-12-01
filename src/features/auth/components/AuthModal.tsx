'use client';

import React, { useEffect, useState } from 'react';
import { KeyRound, LogIn, UserPlus, X } from 'lucide-react';
import { DEFAULT_SEED_PASSWORD } from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';

const DEMO_QUICK_ACCOUNTS = [
  { studentId: '20245101', name: '전민규', emoji: '🦁' },
  { studentId: '20245102', name: '김재훈', emoji: '🐻' },
  { studentId: '20245103', name: '한이진', emoji: '🐰' },
  { studentId: '20245104', name: '박상혁', emoji: '🦊' },
] as const;

export function AuthModal() {
  const { authModalMode, openAuthModal, closeAuthModal, auth } = useEatda();

  const [loginStudentId, setLoginStudentId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupStudentId, setSignupStudentId] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setErrorMessage(null);
  }, [authModalMode]);

  useEffect(() => {
    if (!authModalMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalMode, closeAuthModal]);

  if (!authModalMode) return null;

  const isLogin = authModalMode === 'login';

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await auth.login({
        studentId: loginStudentId,
        password: loginPassword,
      });
      setLoginStudentId('');
      setLoginPassword('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await auth.signup({
        studentId: signupStudentId,
        name: signupName,
        password: signupPassword,
        passwordConfirm: signupPasswordConfirm,
      });
      setSignupStudentId('');
      setSignupName('');
      setSignupPassword('');
      setSignupPasswordConfirm('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={closeAuthModal} />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#F3E8DF] bg-white shadow-2xl dark:border-[#2F2925] dark:bg-[#1E1A17]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#F3E8DF] px-6 py-4 dark:border-[#2F2925]">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B35] dark:bg-[#2A201B]">
              {isLogin ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1F1A17] dark:text-[#FAF5F0]">
                {isLogin ? '잇다(EAT-DA) 로그인' : '한림대 학우 회원가입'}
              </h2>
              <p className="text-[11px] text-[#786B63] dark:text-[#B8ABA3]">
                브라우저에 저장되는 시연 계정으로 주문과 절약 리포트를 확인하세요.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="인증 창 닫기"
            className="rounded-lg p-1.5 text-[#786B63] hover:bg-orange-50 dark:text-[#B8ABA3] dark:hover:bg-[#2A2420]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#FFF6F0] p-1 dark:bg-[#14110F]">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                isLogin
                  ? 'bg-white text-[#FF6B35] shadow-2xs dark:bg-[#251F1B] dark:text-[#FF7A45]'
                  : 'text-[#786B63] hover:text-[#1F1A17] dark:text-[#B8ABA3] dark:hover:text-[#FAF5F0]'
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('signup')}
              className={`rounded-xl py-2 text-xs font-bold transition ${
                !isLogin
                  ? 'bg-white text-[#FF6B35] shadow-2xs dark:bg-[#251F1B] dark:text-[#FF7A45]'
                  : 'text-[#786B63] hover:text-[#1F1A17] dark:text-[#B8ABA3] dark:hover:text-[#FAF5F0]'
              }`}
            >
              회원가입
            </button>
          </div>
        </div>

        <div className="p-6">
          {errorMessage && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">
              {errorMessage}
            </div>
          )}

          {isLogin ? (
            <>
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="login-student-id"
                    className="mb-1 block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]"
                  >
                    학번 (8자리 숫자)
                  </label>
                  <input
                    id="login-student-id"
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={loginStudentId}
                    onChange={(e) => setLoginStudentId(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    placeholder="예: 20245101"
                    required
                    className="w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none transition focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#14110F] dark:text-[#FAF5F0]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1 block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]"
                  >
                    비밀번호
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="비밀번호 입력"
                    required
                    className="w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none transition focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#14110F] dark:text-[#FAF5F0]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-[#FF6B35] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#E85B28] disabled:opacity-50"
                >
                  {isSubmitting ? '로그인 중...' : '로그인'}
                </button>
              </form>

              {/* 발표·테스트 시 기존 시드 주문 연동 확인을 위한 빠른 입력 */}
              <div className="mt-5 border-t border-[#F3E8DF] pt-4 dark:border-[#2F2925]">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#786B63] dark:text-[#B8ABA3]">
                  <KeyRound className="h-3.5 w-3.5 text-[#FF6B35]" />
                  <span>데모 계정 빠른 입력 (초기 비밀번호: {DEFAULT_SEED_PASSWORD})</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DEMO_QUICK_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.studentId}
                      type="button"
                      onClick={() => {
                        setLoginStudentId(acc.studentId);
                        setLoginPassword(DEFAULT_SEED_PASSWORD);
                        setErrorMessage(null);
                      }}
                      className="flex items-center justify-between rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#5C514A] transition hover:border-[#FF8A5B] hover:bg-orange-50/70 dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#C9BCB4] dark:hover:bg-[#26201D]"
                    >
                      <span>
                        {acc.emoji} {acc.name}
                      </span>
                      <span className="font-mono text-[10px] text-[#8E8077]">{acc.studentId}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="signup-student-id"
                  className="mb-1 block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]"
                >
                  학번 (8자리 숫자)
                </label>
                <input
                  id="signup-student-id"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={signupStudentId}
                  onChange={(e) => setSignupStudentId(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="예: 20251234"
                  required
                  className="w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none transition focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#14110F] dark:text-[#FAF5F0]"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-name"
                  className="mb-1 block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]"
                >
                  이름 (2자 이상)
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="예: 김한림"
                  required
                  className="w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none transition focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#14110F] dark:text-[#FAF5F0]"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="mb-1 block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]"
                >
                  비밀번호 (4자 이상)
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="4자 이상 입력"
                  required
                  className="w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none transition focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#14110F] dark:text-[#FAF5F0]"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-password-confirm"
                  className="mb-1 block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]"
                >
                  비밀번호 확인
                </label>
                <input
                  id="signup-password-confirm"
                  type="password"
                  value={signupPasswordConfirm}
                  onChange={(e) => setSignupPasswordConfirm(e.target.value)}
                  placeholder="비밀번호 재입력"
                  required
                  className="w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none transition focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#14110F] dark:text-[#FAF5F0]"
                />
              </div>

              <p className="text-[11px] text-[#8E8077]">
                가입 시 초기 신뢰도 100점 및 기본 픽업존(CLC 앞)으로 시작합니다.
              </p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-[#FF6B35] py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#E85B28] disabled:opacity-50"
              >
                {isSubmitting ? '가입 처리 중...' : '가입하고 시작하기'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
