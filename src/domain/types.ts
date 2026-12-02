export type OrderType = 'MIN_ORDER' | 'INDIVIDUAL' | 'FOOD_SHARE';

export type OrderStatus =
  | 'RECRUITING'
  | 'ORDER_CONFIRMED'
  | 'ORDERED'
  | 'COOKING'
  | 'ARRIVED_PICKUP'
  | 'DISPUTE_HOLD'
  | 'SETTLED'
  | 'CANCELLED';

export type ParticipantStatus = 'JOINED' | 'CANCELLED' | 'PICKED_UP' | 'NO_SHOW';

export type PickupZoneId = 'CLC_FRONT' | 'DORM_1' | 'DORM_2' | 'STUDENT_UNION' | 'ILSUNG_LIBRARY' | 'CHANGUI_HALL';

export type IssueType = 'WRONG_MENU' | 'MISSING_ITEM';

export type IssueStatus =
  | 'OPEN'
  | 'RESOLVED_LEADER_FAULT'
  | 'RESOLVED_STORE_MISSING'
  | 'REJECTED';

export type NotificationType =
  | 'ORDER_CONFIRMED'
  | 'PARTICIPANT_JOINED'
  | 'ARRIVED_PICKUP'
  | 'PICKUP_DEADLINE_SOON'
  | 'DELIVERY_DELAY'
  | 'CANCEL_REFUND'
  | 'ORDER_ISSUE'
  | 'SETTLED';

export type CancelReason =
  | 'PARTICIPANT_CANCELLED'
  | 'LEADER_CANCELLED'
  | 'AUTO_CANCEL_CONDITION_UNMET'
  | 'AUTO_CANCEL_TARGET_UNMET'
  | 'STORE_CONFIRMED_POT_CANCEL';

export interface User {
  id: string;
  studentId: string;
  name: string;
  department: string;
  trustScore: number;
  defaultPickupZoneId: PickupZoneId;
  avatarEmoji: string;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderParticipant {
  userId: string;
  userName: string;
  isLeader: boolean;
  status: ParticipantStatus;
  items: MenuItem[];
  menuSubtotal: number;
  joinedAt: string;
  cancelledAt?: string;
  pickedUpAt?: string;
  noShowConfirmedAt?: string;
  refundAmount?: number;
  foodReassignedToOthers?: boolean;
}

export interface OrderIssue {
  id: string;
  orderId: string;
  reporterId: string;
  reporterName: string;
  type: IssueType;
  status: IssueStatus;
  description: string;
  missingAmount?: number;
  refundAmount: number;
  leaderDeduction: number;
  platformFeeRefund: number;
  createdAt: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export interface PickupVerification {
  code4: string;
  qrPayload: string;
  arrivedAt: string;
  deadlineAt: string;
}

export interface ParticipantSettlement {
  userId: string;
  userName: string;
  isLeader: boolean;
  status: ParticipantStatus;
  foodAmount: number;
  deliveryFeeShare: number;
  platformFee: number;
  initialPaid: number;
  refundAmount: number;
  finalCharged: number;
}

export interface SettlementBreakdown {
  activeParticipantCount: number;
  orderType: OrderType;
  totalFoodAmount: number;
  totalDeliveryFee: number;
  deliveryFeeShare: number;
  foodSharePerPerson: number | null;
  deliveryRoundingAbsorption: number;
  foodRoundingAbsorption: number;
  totalPlatformAbsorption: number;
  platformFeePerPerson: number;
  totalPlatformFeeCollected: number;
  disputeRefundTotal: number;
  disputeLeaderDeduction: number;
  disputePlatformFeeRefund: number;
  leaderGrossPayout: number;
  leaderNetPayout: number;
  participants: ParticipantSettlement[];
  settledAt?: string;
}

export interface Order {
  sourcePotId?: string;
  plannedPickupAt?: string;
  platformFeePerPerson?: number;
  id: string;
  title: string;
  storeName: string;
  storeCategory: string;
  orderType: OrderType;
  status: OrderStatus;
  leaderId: string;
  leaderName: string;
  pickupZoneId: PickupZoneId;
  minOrderAmount: number;
  targetParticipantCount: number;
  totalDeliveryFee: number;
  soloDeliveryFee: number;
  /** 음식 나눔형(FOOD_SHARE)에서 공유할 총 음식 금액 */
  sharedTotalFoodAmount?: number;
  recruitDeadlineAt: string;
  estimatedMinutes?: number;
  deliveryDelayMinutes?: number;
  deliveryDelayNote?: string;
  externalOrderNumber?: string;
  storeCancelAvailable?: boolean;
  cancelReason?: CancelReason;
  cancelledAt?: string;
  createdAt: string;
  confirmedAt?: string;
  orderedAt?: string;
  cookingStartedAt?: string;
  settledAt?: string;
  pickupVerification?: PickupVerification;
  participants: OrderParticipant[];
  issues: OrderIssue[];
  settlement?: SettlementBreakdown;
}

export interface NotificationDraft {
  type: NotificationType;
  orderId: string;
  orderTitle: string;
  title: string;
  message: string;
  recipientUserIds: string[];
  createdAt: string;
}

export interface AppNotification extends NotificationDraft {
  id: string;
  readByUserIds: string[];
}

export interface PickupZoneInfo {
  id: PickupZoneId;
  name: string;
  shortName: string;
  landmark: string;
  avgMonthlyGroupCount: number;
  avgDeliveryFeeShare: number;
  avgSoloDeliveryFee: number;
}

export interface PickupZoneComparison {
  zone: PickupZoneInfo;
  distanceMeters: number;
  extraWalkMinutes: number;
  estimatedSavingsPerOrder: number;
  estimatedMonthlySavings: number;
}

export interface MonthlySavingsPoint {
  month: string; // YYYY-MM
  label: string; // e.g. '10월'
  savings: number;
  orderCount: number;
}

export interface OrderTypeBreakdown {
  orderType: OrderType;
  label: string;
  savings: number;
  count: number;
}

export interface PickupZoneBreakdown {
  pickupZoneId: PickupZoneId;
  label: string;
  savings: number;
  count: number;
}

export interface SavingsEntry {
  orderId: string;
  storeName: string;
  title: string;
  orderType: OrderType;
  pickupZoneId: PickupZoneId;
  settledAt: string;
  soloDeliveryFee: number;
  deliveryFeeShare: number;
  netDeliverySavings: number;
  platformFeePaid: number;
}

export interface SavingsReport {
  userId: string;
  totalSavings: number;
  thisMonthSavings: number;
  lastMonthSavings: number;
  totalOrderCount: number;
  thisMonthOrderCount: number;
  avgSavingsPerOrder: number;
  excludedNoShowCount: number;
  monthlySeries: MonthlySavingsPoint[];
  byOrderType: OrderTypeBreakdown[];
  byPickupZone: PickupZoneBreakdown[];
  entries: SavingsEntry[];
}

export interface CreateOrderParticipantInput {
  userId: string;
  userName: string;
  items: MenuItem[];
}

export interface CreateOrderInput {
  sourcePotId?: string;
  plannedPickupAt?: string;
  recruitDeadlineAt?: string;
  platformFeePerPerson?: number;
  title?: string;
  storeName: string;
  storeCategory: string;
  orderType: OrderType;
  pickupZoneId: PickupZoneId;
  leader: CreateOrderParticipantInput;
  initialParticipants?: CreateOrderParticipantInput[];
  totalDeliveryFee: number;
  soloDeliveryFee: number;
  minOrderAmount: number;
  targetParticipantCount: number;
  sharedTotalFoodAmount?: number;
  recruitMinutes?: number;
}
