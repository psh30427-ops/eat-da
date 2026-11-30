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

export interface OrderRepository {
  listOrders(): Promise<Order[]>;
  getOrder(orderId: string): Promise<Order | null>;
  listUsers(): Promise<User[]>;
  listNotifications(): Promise<AppNotification[]>;
  markNotificationRead(notificationId: string, userId: string): Promise<AppNotification[]>;
  markAllNotificationsRead(userId: string): Promise<AppNotification[]>;

  createOrder(input: CreateOrderInput, now: Date): Promise<OrderMutationResult>;
  joinOrder(
    orderId: string,
    user: { userId: string; userName: string },
    items: MenuItem[],
    now: Date,
  ): Promise<OrderMutationResult>;

  cancelByParticipant(orderId: string, userId: string, now: Date): Promise<OrderMutationResult>;
  closeRecruitment(orderId: string, now: Date): Promise<OrderMutationResult>;
  cancelByLeader(
    orderId: string,
    now: Date,
    options?: { storeConfirmed?: boolean },
  ): Promise<OrderMutationResult>;
  markOrderPlaced(
    orderId: string,
    externalOrderNumber: string,
    now: Date,
  ): Promise<OrderMutationResult>;
  startCooking(orderId: string, now: Date): Promise<OrderMutationResult>;
  declarePickupArrival(orderId: string, now: Date): Promise<OrderMutationResult>;
  verifyPickup(
    orderId: string,
    userId: string,
    method: 'QR' | 'CODE',
    input: string,
    now: Date,
  ): Promise<OrderMutationResult>;
  confirmNoShow(
    orderId: string,
    targetUserId: string,
    leaderId: string,
    now: Date,
  ): Promise<OrderMutationResult>;
  reportDeliveryDelay(
    orderId: string,
    delayMinutes: number,
    note: string,
    now: Date,
  ): Promise<OrderMutationResult>;
  reportOrderIssue(
    orderId: string,
    reporterId: string,
    type: IssueType,
    description: string,
    missingAmount: number | undefined,
    now: Date,
  ): Promise<OrderMutationResult>;
  resolveOrderIssue(
    orderId: string,
    issueId: string,
    action: IssueResolutionAction,
    params: { actorId: string; missingAmount?: number; resolutionNote?: string },
    now: Date,
  ): Promise<OrderMutationResult>;
  settleOrder(orderId: string, now: Date): Promise<OrderMutationResult>;

  resetSeedData(baseNow: Date): Promise<{
    orders: Order[];
    users: User[];
    notifications: AppNotification[];
  }>;
}
