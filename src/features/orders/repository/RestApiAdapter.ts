import {
  AppNotification,
  CreateOrderInput,
  IssueResolutionAction,
  IssueType,
  MenuItem,
  Order,
  OrderMutationResult,
  User,
} from '@/domain';
import { OrderRepository } from './OrderRepository';

/**
 * 김재훈님 공통 DB·서버(REST API) 연동용 어댑터.
 * SPEC.md의 /api/v1/... 계약서와 1:1 매핑됩니다.
 */
export class RestApiAdapter implements OrderRepository {
  constructor(private readonly baseUrl: string = '/api/v1') {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `API 요청 실패 (${res.status})`);
    }
    return res.json() as Promise<T>;
  }

  listOrders(): Promise<Order[]> {
    return this.request<Order[]>('/orders');
  }

  getOrder(orderId: string): Promise<Order | null> {
    return this.request<Order | null>(`/orders/${orderId}`);
  }

  listUsers(): Promise<User[]> {
    return this.request<User[]>('/users');
  }

  listNotifications(): Promise<AppNotification[]> {
    return this.request<AppNotification[]>('/notifications');
  }

  markNotificationRead(notificationId: string, userId: string): Promise<AppNotification[]> {
    return this.request<AppNotification[]>(`/notifications/${notificationId}/read`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  markAllNotificationsRead(userId: string): Promise<AppNotification[]> {
    return this.request<AppNotification[]>('/notifications/read-all', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  createOrder(input: CreateOrderInput, now: Date): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>('/orders', {
      method: 'POST',
      body: JSON.stringify({ ...input, timestamp: now.toISOString() }),
    });
  }

  joinOrder(
    orderId: string,
    user: { userId: string; userName: string },
    items: MenuItem[],
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/join`, {
      method: 'POST',
      body: JSON.stringify({ ...user, items, timestamp: now.toISOString() }),
    });
  }

  cancelByParticipant(orderId: string, userId: string, now: Date): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/cancel/participant`, {
      method: 'POST',
      body: JSON.stringify({ userId, timestamp: now.toISOString() }),
    });
  }

  closeRecruitment(orderId: string, now: Date): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/close-recruitment`, {
      method: 'POST',
      body: JSON.stringify({ timestamp: now.toISOString() }),
    });
  }

  cancelByLeader(
    orderId: string,
    now: Date,
    options?: { storeConfirmed?: boolean },
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/cancel/leader`, {
      method: 'POST',
      body: JSON.stringify({
        storeConfirmed: Boolean(options?.storeConfirmed),
        timestamp: now.toISOString(),
      }),
    });
  }

  markOrderPlaced(
    orderId: string,
    externalOrderNumber: string,
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/ordered`, {
      method: 'POST',
      body: JSON.stringify({ externalOrderNumber, timestamp: now.toISOString() }),
    });
  }

  startCooking(orderId: string, now: Date): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/cooking`, {
      method: 'POST',
      body: JSON.stringify({ timestamp: now.toISOString() }),
    });
  }

  declarePickupArrival(orderId: string, now: Date): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/arrive`, {
      method: 'POST',
      body: JSON.stringify({ timestamp: now.toISOString() }),
    });
  }

  verifyPickup(
    orderId: string,
    userId: string,
    method: 'QR' | 'CODE',
    input: string,
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/pickup/verify`, {
      method: 'POST',
      body: JSON.stringify({ userId, method, input, timestamp: now.toISOString() }),
    });
  }

  confirmNoShow(
    orderId: string,
    targetUserId: string,
    leaderId: string,
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/noshow`, {
      method: 'POST',
      body: JSON.stringify({ targetUserId, leaderId, timestamp: now.toISOString() }),
    });
  }

  reportDeliveryDelay(
    orderId: string,
    delayMinutes: number,
    note: string,
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/delay`, {
      method: 'POST',
      body: JSON.stringify({ delayMinutes, note, timestamp: now.toISOString() }),
    });
  }

  reportOrderIssue(
    orderId: string,
    reporterId: string,
    type: IssueType,
    description: string,
    missingAmount: number | undefined,
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/issues`, {
      method: 'POST',
      body: JSON.stringify({
        reporterId,
        type,
        description,
        missingAmount,
        timestamp: now.toISOString(),
      }),
    });
  }

  resolveOrderIssue(
    orderId: string,
    issueId: string,
    action: IssueResolutionAction,
    params: { actorId: string; missingAmount?: number; resolutionNote?: string },
    now: Date,
  ): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/issues/${issueId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ action, ...params, timestamp: now.toISOString() }),
    });
  }

  settleOrder(orderId: string, now: Date): Promise<OrderMutationResult> {
    return this.request<OrderMutationResult>(`/orders/${orderId}/settle`, {
      method: 'POST',
      body: JSON.stringify({ timestamp: now.toISOString() }),
    });
  }

  resetSeedData(): Promise<{
    orders: Order[];
    users: User[];
    notifications: AppNotification[];
  }> {
    return this.request('/demo/reset', { method: 'POST' });
  }
}
