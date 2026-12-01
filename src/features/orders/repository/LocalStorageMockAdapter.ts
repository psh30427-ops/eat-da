import {
  AppNotification,
  cancelByLeader as domainCancelByLeader,
  cancelByParticipant as domainCancelByParticipant,
  closeRecruitment as domainCloseRecruitment,
  confirmNoShow as domainConfirmNoShow,
  createOrder as domainCreateOrder,
  CreateOrderInput,
  declarePickupArrival as domainDeclarePickupArrival,
  DomainRuleError,
  IssueResolutionAction,
  IssueType,
  joinOrder as domainJoinOrder,
  markOrderPlaced as domainMarkOrderPlaced,
  MenuItem,
  Order,
  OrderMutationResult,
  reportDeliveryDelay as domainReportDeliveryDelay,
  reportOrderIssue as domainReportOrderIssue,
  resolveOrderIssue as domainResolveOrderIssue,
  settleOrder as domainSettleOrder,
  startCooking as domainStartCooking,
  User,
  verifyPickup as domainVerifyPickup,
} from '@/domain';
import {
  createSeedNotifications,
  createSeedOrders,
  createSeedUsers,
} from '../data/seedData';
import { OrderRepository } from './OrderRepository';

export const STORAGE_KEYS = {
  orders: 'eatda.mvp.orders.v1',
  users: 'eatda.mvp.users.v1',
  notifications: 'eatda.mvp.notifications.v1',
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
    // ignore quota errors in demo mode
  }
}

export class LocalStorageMockAdapter implements OrderRepository {
  private memoryFallback: {
    orders: Order[];
    users: User[];
    notifications: AppNotification[];
  } | null = null;

  private ensureSeeded(baseNow: Date = new Date()) {
    if (!isBrowser()) {
      if (!this.memoryFallback) {
        this.memoryFallback = {
          orders: createSeedOrders(baseNow),
          users: createSeedUsers(),
          notifications: createSeedNotifications(baseNow),
        };
      }
      return this.memoryFallback;
    }

    const orders = readJson<Order[]>(STORAGE_KEYS.orders, () => createSeedOrders(baseNow));
    const rawUsers = readJson<User[]>(STORAGE_KEYS.users, () => createSeedUsers());
    const seedUsers = createSeedUsers();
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
    const notifications = readJson<AppNotification[]>(STORAGE_KEYS.notifications, () =>
      createSeedNotifications(baseNow),
    );
    return { orders, users, notifications };
  }

  private persistMutation(result: OrderMutationResult, isNewOrder = false): OrderMutationResult {
    const state = this.ensureSeeded();
    const exists = state.orders.some((o) => o.id === result.order.id);
    const nextOrders =
      isNewOrder || !exists
        ? [result.order, ...state.orders]
        : state.orders.map((o) => (o.id === result.order.id ? result.order : o));

    const nextUsers = state.users.map((u) => {
      const delta = result.trustScoreUpdates
        .filter((t) => t.userId === u.id)
        .reduce((sum, t) => sum + t.delta, 0);
      if (delta === 0) return u;
      return {
        ...u,
        trustScore: Math.max(0, Math.min(100, u.trustScore + delta)),
      };
    });

    const addedNotifications: AppNotification[] = result.notifications.map((draft, idx) => ({
      ...draft,
      id: `notif-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      readByUserIds: [],
    }));
    const nextNotifications = [...addedNotifications, ...state.notifications];

    if (isBrowser()) {
      writeJson(STORAGE_KEYS.orders, nextOrders);
      writeJson(STORAGE_KEYS.users, nextUsers);
      writeJson(STORAGE_KEYS.notifications, nextNotifications);
    } else {
      this.memoryFallback = {
        orders: nextOrders,
        users: nextUsers,
        notifications: nextNotifications,
      };
    }

    return result;
  }

  private async runOrderMutation(
    orderId: string,
    mutator: (order: Order) => OrderMutationResult,
  ): Promise<OrderMutationResult> {
    const order = await this.getOrder(orderId);
    if (!order) {
      throw new DomainRuleError('ORDER_NOT_FOUND', '주문을 찾을 수 없습니다.');
    }
    const result = mutator(order);
    return this.persistMutation(result);
  }

  async listOrders(): Promise<Order[]> {
    return this.ensureSeeded().orders;
  }

  async getOrder(orderId: string): Promise<Order | null> {
    const orders = this.ensureSeeded().orders;
    return orders.find((o) => o.id === orderId) ?? null;
  }

  async listUsers(): Promise<User[]> {
    return this.ensureSeeded().users;
  }

  async listNotifications(): Promise<AppNotification[]> {
    return this.ensureSeeded().notifications;
  }

  async markNotificationRead(notificationId: string, userId: string): Promise<AppNotification[]> {
    const state = this.ensureSeeded();
    const next = state.notifications.map((n) =>
      n.id === notificationId && !n.readByUserIds.includes(userId)
        ? { ...n, readByUserIds: [...n.readByUserIds, userId] }
        : n,
    );
    if (isBrowser()) writeJson(STORAGE_KEYS.notifications, next);
    else if (this.memoryFallback) this.memoryFallback.notifications = next;
    return next;
  }

  async markAllNotificationsRead(userId: string): Promise<AppNotification[]> {
    const state = this.ensureSeeded();
    const next = state.notifications.map((n) =>
      n.recipientUserIds.includes(userId) && !n.readByUserIds.includes(userId)
        ? { ...n, readByUserIds: [...n.readByUserIds, userId] }
        : n,
    );
    if (isBrowser()) writeJson(STORAGE_KEYS.notifications, next);
    else if (this.memoryFallback) this.memoryFallback.notifications = next;
    return next;
  }

  async createOrder(input: CreateOrderInput, now: Date) {
    if (input.sourcePotId) {
      const existing = (await this.listOrders()).find(order => order.sourcePotId === input.sourcePotId);
      if (existing) return { order: existing, notifications: [] };
    }
    const result = domainCreateOrder(input, now);
    return this.persistMutation(result, true);
  }

  async joinOrder(
    orderId: string,
    user: { userId: string; userName: string },
    items: MenuItem[],
    now: Date,
  ) {
    return this.runOrderMutation(orderId, (order) => domainJoinOrder(order, user, items, now));
  }

  async cancelByParticipant(orderId: string, userId: string, now: Date) {
    return this.runOrderMutation(orderId, (order) => domainCancelByParticipant(order, userId, now));
  }

  async closeRecruitment(orderId: string, now: Date) {
    return this.runOrderMutation(orderId, (order) => domainCloseRecruitment(order, now));
  }

  async cancelByLeader(orderId: string, now: Date, options?: { storeConfirmed?: boolean }) {
    return this.runOrderMutation(orderId, (order) => domainCancelByLeader(order, now, options));
  }

  async markOrderPlaced(orderId: string, externalOrderNumber: string, now: Date) {
    return this.runOrderMutation(orderId, (order) =>
      domainMarkOrderPlaced(order, externalOrderNumber, now),
    );
  }

  async startCooking(orderId: string, now: Date) {
    return this.runOrderMutation(orderId, (order) => domainStartCooking(order, now));
  }

  async declarePickupArrival(orderId: string, now: Date) {
    return this.runOrderMutation(orderId, (order) => domainDeclarePickupArrival(order, now));
  }

  async verifyPickup(
    orderId: string,
    userId: string,
    method: 'QR' | 'CODE',
    input: string,
    now: Date,
  ) {
    return this.runOrderMutation(orderId, (order) =>
      domainVerifyPickup(order, userId, method, input, now),
    );
  }

  async confirmNoShow(orderId: string, targetUserId: string, leaderId: string, now: Date) {
    return this.runOrderMutation(orderId, (order) =>
      domainConfirmNoShow(order, targetUserId, leaderId, now),
    );
  }

  async reportDeliveryDelay(orderId: string, delayMinutes: number, note: string, now: Date) {
    return this.runOrderMutation(orderId, (order) =>
      domainReportDeliveryDelay(order, delayMinutes, note, now),
    );
  }

  async reportOrderIssue(
    orderId: string,
    reporterId: string,
    type: IssueType,
    description: string,
    missingAmount: number | undefined,
    now: Date,
  ) {
    return this.runOrderMutation(orderId, (order) =>
      domainReportOrderIssue(order, reporterId, type, description, missingAmount, now),
    );
  }

  async resolveOrderIssue(
    orderId: string,
    issueId: string,
    action: IssueResolutionAction,
    params: { actorId: string; missingAmount?: number; resolutionNote?: string },
    now: Date,
  ) {
    return this.runOrderMutation(orderId, (order) =>
      domainResolveOrderIssue(order, issueId, action, params, now),
    );
  }

  async settleOrder(orderId: string, now: Date) {
    return this.runOrderMutation(orderId, (order) => domainSettleOrder(order, now));
  }

  async resetSeedData(baseNow: Date) {
    const orders = createSeedOrders(baseNow);
    const users = createSeedUsers();
    const notifications = createSeedNotifications(baseNow);
    if (isBrowser()) {
      writeJson(STORAGE_KEYS.orders, orders);
      writeJson(STORAGE_KEYS.users, users);
      writeJson(STORAGE_KEYS.notifications, notifications);
    } else {
      this.memoryFallback = { orders, users, notifications };
    }
    return { orders, users, notifications };
  }
}
