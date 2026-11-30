'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppNotification,
  CreateOrderInput,
  isPickupDeadlineSoon,
  IssueResolutionAction,
  IssueType,
  LoginInput,
  MenuItem,
  NotificationType,
  Order,
  OrderMutationResult,
  SignupInput,
  User,
} from '@/domain';
import { authRepository } from '@/features/auth/repository';
import { orderRepository } from '../repository';

export interface ToastItem {
  id: string;
  type: NotificationType | 'ERROR' | 'INFO';
  title: string;
  message: string;
  orderId?: string;
}

export type AuthModalMode = 'login' | 'signup' | null;

interface EatdaContextValue {
  orders: Order[];
  users: User[];
  notifications: AppNotification[];
  currentUserId: string | null;
  currentUser: User | null;
  clockOffsetMs: number;
  virtualNow: Date;
  isLoading: boolean;
  darkMode: boolean;
  isNotificationOpen: boolean;
  isCreateModalOpen: boolean;
  authModalMode: AuthModalMode;
  unreadCount: number;
  toasts: ToastItem[];
  setIsNotificationOpen: (open: boolean) => void;
  setIsCreateModalOpen: (open: boolean) => void;
  openAuthModal: (mode?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  toggleDarkMode: () => void;
  advanceClock15Min: () => void;
  resetDemoData: () => Promise<void>;
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  auth: {
    signup: (input: SignupInput) => Promise<User>;
    login: (input: LoginInput) => Promise<User>;
    logout: () => Promise<void>;
  };
  actions: {
    createOrder: (
      input: Omit<CreateOrderInput, 'leader'> & { leaderItems?: MenuItem[] },
    ) => Promise<OrderMutationResult | null>;
    joinOrder: (orderId: string, items: MenuItem[]) => Promise<OrderMutationResult | null>;
    cancelByParticipant: (orderId: string) => Promise<OrderMutationResult | null>;
    closeRecruitment: (orderId: string) => Promise<OrderMutationResult | null>;
    cancelByLeader: (
      orderId: string,
      options?: { storeConfirmed?: boolean },
    ) => Promise<OrderMutationResult | null>;
    markOrderPlaced: (orderId: string, externalOrderNumber: string) => Promise<OrderMutationResult | null>;
    startCooking: (orderId: string) => Promise<OrderMutationResult | null>;
    declarePickupArrival: (orderId: string) => Promise<OrderMutationResult | null>;
    verifyPickup: (
      orderId: string,
      method: 'QR' | 'CODE',
      input: string,
    ) => Promise<OrderMutationResult | null>;
    confirmNoShow: (orderId: string, targetUserId: string) => Promise<OrderMutationResult | null>;
    reportDeliveryDelay: (
      orderId: string,
      delayMinutes: number,
      note: string,
    ) => Promise<OrderMutationResult | null>;
    reportOrderIssue: (
      orderId: string,
      type: IssueType,
      description: string,
      missingAmount?: number,
    ) => Promise<OrderMutationResult | null>;
    resolveOrderIssue: (
      orderId: string,
      issueId: string,
      action: IssueResolutionAction,
      params?: { missingAmount?: number; resolutionNote?: string },
    ) => Promise<OrderMutationResult | null>;
    settleOrder: (orderId: string) => Promise<OrderMutationResult | null>;
  };
}

const EatdaContext = createContext<EatdaContextValue | null>(null);

const DEMO_THEME_STORAGE_KEY = 'eatda.mvp.theme.v1';

export function EatdaProvider({
  children,
  externalUserId,
}: {
  children: React.ReactNode;
  externalUserId?: string;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(externalUserId ?? null);
  const activeUserId = externalUserId ?? currentUserId;
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);
  const [realTickMs, setRealTickMs] = useState<number>(() => Date.now());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpenState] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const deadlineSoonNotifiedRef = useRef<Set<string>>(new Set());

  const openAuthModal = useCallback((mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalMode(null);
  }, []);

  const setIsCreateModalOpen = useCallback(
    (open: boolean) => {
      if (open && !activeUserId) {
        openAuthModal('login');
        return;
      }
      setIsCreateModalOpenState(open);
    },
    [activeUserId, openAuthModal],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    [],
  );

  const reloadAll = useCallback(async () => {
    const [nextOrders, nextUsers, nextNotifications] = await Promise.all([
      orderRepository.listOrders(),
      orderRepository.listUsers(),
      orderRepository.listNotifications(),
    ]);
    setOrders(nextOrders);
    setUsers(nextUsers);
    setNotifications(nextNotifications);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (typeof window !== 'undefined') {
          const savedTheme = window.localStorage.getItem(DEMO_THEME_STORAGE_KEY);
          const shouldDark = savedTheme === 'dark';
          setDarkMode(shouldDark);
          document.documentElement.classList.toggle('dark', shouldDark);
        }
        if (!externalUserId) {
          const sessionUser = await authRepository.getCurrentUser();
          if (mounted && sessionUser) {
            setCurrentUserId(sessionUser.id);
          }
        }
        await reloadAll();
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [externalUserId, reloadAll]);

  useEffect(() => {
    const timer = setInterval(() => {
      setRealTickMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const virtualNow = useMemo(
    () => new Date(realTickMs + clockOffsetMs),
    [realTickMs, clockOffsetMs],
  );

  // 15분 마감 임박(3분 이내) 실시간 토스트 알림 감지
  useEffect(() => {
    for (const order of orders) {
      if (
        isPickupDeadlineSoon(order, virtualNow) &&
        !deadlineSoonNotifiedRef.current.has(order.id)
      ) {
        deadlineSoonNotifiedRef.current.add(order.id);
        pushToast({
          type: 'PICKUP_DEADLINE_SOON',
          title: '15분 수령 마감 임박',
          message: `${order.storeName} 픽업 마감이 3분 이내로 남았습니다.`,
          orderId: order.id,
        });
      }
    }
  }, [orders, virtualNow, pushToast]);

  const currentUser = useMemo(
    () => (activeUserId ? users.find((u) => u.id === activeUserId) ?? null : null),
    [users, activeUserId],
  );

  const unreadCount = useMemo(
    () =>
      activeUserId
        ? notifications.filter(
            (n) =>
              n.recipientUserIds.includes(activeUserId) &&
              !n.readByUserIds.includes(activeUserId),
          ).length
        : 0,
    [notifications, activeUserId],
  );

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', next);
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(DEMO_THEME_STORAGE_KEY, next ? 'dark' : 'light');
      }
      return next;
    });
  }, []);

  const auth = useMemo(
    () => ({
      signup: async (input: SignupInput): Promise<User> => {
        const user = await authRepository.signup(input);
        await reloadAll();
        setCurrentUserId(user.id);
        setAuthModalMode(null);
        pushToast({
          type: 'INFO',
          title: '회원가입 완료',
          message: `${user.name}(${user.studentId})님, 잇다에 오신 것을 환영합니다!`,
        });
        return user;
      },
      login: async (input: LoginInput): Promise<User> => {
        const user = await authRepository.login(input);
        await reloadAll();
        setCurrentUserId(user.id);
        setAuthModalMode(null);
        pushToast({
          type: 'INFO',
          title: '로그인 완료',
          message: `${user.name}(${user.studentId})님으로 로그인되었습니다.`,
        });
        return user;
      },
      logout: async (): Promise<void> => {
        await authRepository.logout();
        setCurrentUserId(null);
        setIsNotificationOpen(false);
        setIsCreateModalOpenState(false);
        pushToast({
          type: 'INFO',
          title: '로그아웃 완료',
          message: '계정에서 로그아웃되었습니다.',
        });
      },
    }),
    [reloadAll, pushToast],
  );

  const advanceClock15Min = useCallback(() => {
    setClockOffsetMs((prev) => prev + 15 * 60 * 1000);
    pushToast({
      type: 'PICKUP_DEADLINE_SOON',
      title: '+15분 경과 시뮬레이션 적용',
      message: '가상 시계가 15분 앞으로 이동했습니다. 픽업존 도착 주문의 노쇼 확정 및 타이머를 확인하세요.',
    });
  }, [pushToast]);

  const resetDemoData = useCallback(async () => {
    setClockOffsetMs(0);
    deadlineSoonNotifiedRef.current.clear();
    const fresh = await orderRepository.resetSeedData(new Date());
    await authRepository.resetAuthSeed();
    if (!externalUserId) {
      setCurrentUserId(null);
    }
    setIsNotificationOpen(false);
    setIsCreateModalOpenState(false);
    setOrders(fresh.orders);
    setUsers(fresh.users);
    setNotifications(fresh.notifications);
    pushToast({
      type: 'INFO',
      title: '데모 데이터 초기화 완료',
      message: '한림대 캠퍼스 시드 주문 8건과 계정·가상 시계가 초기 상태로 복원되었습니다.',
    });
  }, [externalUserId, pushToast]);

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!activeUserId) return;
      const updated = await orderRepository.markNotificationRead(notificationId, activeUserId);
      setNotifications(updated);
    },
    [activeUserId],
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!activeUserId) return;
    const updated = await orderRepository.markAllNotificationsRead(activeUserId);
    setNotifications(updated);
  }, [activeUserId]);

  const executeMutation = useCallback(
    async (
      runner: () => Promise<OrderMutationResult>,
      fallbackToast?: { title: string; message: string; orderId?: string },
    ): Promise<OrderMutationResult | null> => {
      try {
        const res = await runner();
        await reloadAll();
        if (res.notifications.length > 0) {
          for (const n of res.notifications) {
            pushToast({
              type: n.type,
              title: n.title,
              message: n.message,
              orderId: n.orderId,
            });
          }
        } else if (fallbackToast) {
          pushToast({
            type: 'INFO',
            title: fallbackToast.title,
            message: fallbackToast.message,
            orderId: fallbackToast.orderId,
          });
        }
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '요청 처리 중 오류가 발생했습니다.';
        pushToast({
          type: 'ERROR',
          title: '처리할 수 없는 요청',
          message: msg,
        });
        return null;
      }
    },
    [reloadAll, pushToast],
  );

  const requireAuth = useCallback((): string | null => {
    if (!activeUserId) {
      openAuthModal('login');
      return null;
    }
    return activeUserId;
  }, [activeUserId, openAuthModal]);

  const actions = useMemo(
    () => ({
      createOrder: (
        input: Omit<CreateOrderInput, 'leader'> & { leaderItems?: MenuItem[] },
      ) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        const { leaderItems, ...rest } = input;
        const leaderName = currentUser?.name ?? '학우';
        const fallbackMenu =
          rest.orderType === 'FOOD_SHARE'
            ? []
            : [
                {
                  id: `leader-menu-${Date.now()}`,
                  name: '대표 메뉴',
                  price: 12000,
                  quantity: 1,
                },
              ];
        return executeMutation(() =>
          orderRepository.createOrder(
            {
              ...rest,
              leader: {
                userId,
                userName: leaderName,
                items: leaderItems ?? fallbackMenu,
              },
            },
            virtualNow,
          ),
        );
      },
      joinOrder: (orderId: string, items: MenuItem[]) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        return executeMutation(() =>
          orderRepository.joinOrder(
            orderId,
            { userId, userName: currentUser?.name ?? '참여자' },
            items,
            virtualNow,
          ),
        );
      },
      cancelByParticipant: (orderId: string) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        return executeMutation(() =>
          orderRepository.cancelByParticipant(orderId, userId, virtualNow),
        );
      },
      closeRecruitment: (orderId: string) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(() => orderRepository.closeRecruitment(orderId, virtualNow));
      },
      cancelByLeader: (orderId: string, options?: { storeConfirmed?: boolean }) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(() => orderRepository.cancelByLeader(orderId, virtualNow, options));
      },
      markOrderPlaced: (orderId: string, externalOrderNumber: string) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(
          () => orderRepository.markOrderPlaced(orderId, externalOrderNumber, virtualNow),
          {
            title: '배달앱 주문 완료 처리',
            message: '음식점 주문 접수가 등록되었습니다.',
            orderId,
          },
        );
      },
      startCooking: (orderId: string) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(() => orderRepository.startCooking(orderId, virtualNow), {
          title: '조리 · 배달 시작',
          message: '주문 상태가 조리 중으로 변경되었습니다.',
          orderId,
        });
      },
      declarePickupArrival: (orderId: string) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(() => orderRepository.declarePickupArrival(orderId, virtualNow));
      },
      verifyPickup: (orderId: string, method: 'QR' | 'CODE', input: string) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        return executeMutation(
          () => orderRepository.verifyPickup(orderId, userId, method, input, virtualNow),
          {
            title: '수령 인증 완료',
            message: '음식 수령이 정상적으로 확인되었습니다.',
            orderId,
          },
        );
      },
      confirmNoShow: (orderId: string, targetUserId: string) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        return executeMutation(() =>
          orderRepository.confirmNoShow(orderId, targetUserId, userId, virtualNow),
        );
      },
      reportDeliveryDelay: (orderId: string, delayMinutes: number, note: string) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(() =>
          orderRepository.reportDeliveryDelay(orderId, delayMinutes, note, virtualNow),
        );
      },
      reportOrderIssue: (
        orderId: string,
        type: IssueType,
        description: string,
        missingAmount?: number,
      ) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        return executeMutation(() =>
          orderRepository.reportOrderIssue(
            orderId,
            userId,
            type,
            description,
            missingAmount,
            virtualNow,
          ),
        );
      },
      resolveOrderIssue: (
        orderId: string,
        issueId: string,
        action: IssueResolutionAction,
        params?: { missingAmount?: number; resolutionNote?: string },
      ) => {
        const userId = requireAuth();
        if (!userId) return Promise.resolve(null);
        return executeMutation(() =>
          orderRepository.resolveOrderIssue(
            orderId,
            issueId,
            action,
            { actorId: userId, ...params },
            virtualNow,
          ),
        );
      },
      settleOrder: (orderId: string) => {
        if (!requireAuth()) return Promise.resolve(null);
        return executeMutation(() => orderRepository.settleOrder(orderId, virtualNow));
      },
    }),
    [requireAuth, currentUser?.name, virtualNow, executeMutation],
  );

  const value: EatdaContextValue = {
    orders,
    users,
    notifications,
    currentUserId: activeUserId,
    currentUser,
    clockOffsetMs,
    virtualNow,
    isLoading,
    darkMode,
    isNotificationOpen,
    isCreateModalOpen,
    authModalMode,
    unreadCount,
    toasts,
    setIsNotificationOpen,
    setIsCreateModalOpen,
    openAuthModal,
    closeAuthModal,
    toggleDarkMode,
    advanceClock15Min,
    resetDemoData,
    dismissToast,
    pushToast,
    markNotificationRead,
    markAllNotificationsRead,
    auth,
    actions,
  };

  return <EatdaContext.Provider value={value}>{children}</EatdaContext.Provider>;
}

export function useEatda() {
  const ctx = useContext(EatdaContext);
  if (!ctx) {
    throw new Error('useEatda must be used inside EatdaProvider');
  }
  return ctx;
}
