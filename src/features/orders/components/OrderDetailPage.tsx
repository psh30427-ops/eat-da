'use client';

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  Store,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CAMPUS_PICKUP_ZONES,
  canSettleOrder,
  checkFormationCriteria,
  getActiveParticipants,
  OrderStatus,
} from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import { findStorePresetByName } from '@/features/orders/data/storeCatalog';
import {
  formatDateTimeKR,
  formatWon,
  ORDER_STATUS_BADGE_CLASS,
  ORDER_STATUS_LABEL,
  ORDER_TYPE_LABEL,
} from '@/features/orders/utils/orderLabels';
import { IssueDisputePanel } from './IssueDisputePanel';
import { PickupVerificationPanel } from './PickupVerificationPanel';
import { SettlementReceiptCard } from './SettlementReceiptCard';

const PROGRESS_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'RECRUITING', label: '모집 중' },
  { status: 'ORDER_CONFIRMED', label: '주문 확정' },
  { status: 'ORDERED', label: '주문 완료' },
  { status: 'COOKING', label: '조리 · 배달' },
  { status: 'ARRIVED_PICKUP', label: '픽업 도착' },
  { status: 'SETTLED', label: '정산 완료' },
];

function getStepIndex(status: OrderStatus): number {
  if (status === 'DISPUTE_HOLD') return 4;
  return PROGRESS_STEPS.findIndex((s) => s.status === status);
}

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const { orders, currentUserId, currentUser, isLoading, openAuthModal, actions } = useEatda();
  const [externalOrderNo, setExternalOrderNo] = useState('BM-261129-9901');
  const [storeCancelChecked, setStoreCancelChecked] = useState(false);
  const [delayMinutes, setDelayMinutes] = useState(10);
  const [delayNote, setDelayNote] = useState('우천 및 주문량 증가로 조리가 다소 지연되고 있습니다.');
  const [selectedJoinMenuId, setSelectedJoinMenuId] = useState('__custom__');
  const [joinMenuName, setJoinMenuName] = useState('치즈볼 + 콜라');
  const [joinMenuPrice, setJoinMenuPrice] = useState(5500);

  const order = orders.find((o) => o.id === orderId);
  const storePreset = order ? findStorePresetByName(order.storeName) : undefined;

  useEffect(() => {
    if (!storePreset || storePreset.menus.length === 0) {
      setSelectedJoinMenuId('__custom__');
      return;
    }
    const defaultMenu = storePreset.menus[1] ?? storePreset.menus[0];
    setSelectedJoinMenuId(defaultMenu.id);
    setJoinMenuName(defaultMenu.name);
    setJoinMenuPrice(defaultMenu.price);
  }, [order?.id, storePreset]);

  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-white dark:bg-[#1E1A17]" />;
  }

  if (!order) {
    return (
      <div className="rounded-3xl border border-[#F3E8DF] bg-white p-10 text-center dark:border-[#2F2925] dark:bg-[#1E1A17]">
        <p className="text-base font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
          해당 주문을 찾을 수 없습니다.
        </p>
        <Link
          to="/orders"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          주문 목록으로
        </Link>
      </div>
    );
  }

  const isLeader = order.leaderId === currentUserId;
  const myParticipant = order.participants.find((p) => p.userId === currentUserId);
  const active = getActiveParticipants(order);
  const formation = checkFormationCriteria(order);
  const zoneInfo = CAMPUS_PICKUP_ZONES[order.pickupZoneId];
  const settleCheck = canSettleOrder(order);
  const stepIndex = getStepIndex(order.status);

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#786B63] hover:text-[#FF6B35] dark:text-[#B8ABA3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          전체 주문 목록
        </Link>
      </div>

      {/* Header & status timeline */}
      <section className="rounded-3xl border border-[#F3E8DF] bg-white p-6 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${ORDER_STATUS_BADGE_CLASS[order.status]}`}
              >
                {ORDER_STATUS_LABEL[order.status]}
              </span>
              <span className="rounded-full bg-[#FFF5EE] px-3 py-1 text-xs font-semibold text-[#FF6B35] dark:bg-[#2B201A] dark:text-[#FF9466]">
                {ORDER_TYPE_LABEL[order.orderType]}
              </span>
              {order.externalOrderNumber && (
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-medium text-stone-600 dark:bg-[#26201D] dark:text-[#C9BCB4]">
                  주문번호 {order.externalOrderNumber}
                </span>
              )}
            </div>
            <h1 className="mt-3 text-xl font-extrabold text-[#1F1A17] dark:text-[#FAF5F0] sm:text-2xl">
              {order.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#786B63] dark:text-[#B8ABA3]">
              <span className="inline-flex items-center gap-1">
                <Store className="h-3.5 w-3.5 text-[#FF6B35]" />
                {order.storeName}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" />
                {zoneInfo.name} ({zoneInfo.landmark})
              </span>
              {order.plannedPickupAt && <span>픽업 예정 {formatDateTimeKR(order.plannedPickupAt)}</span>}
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-[#FF6B35]" />
                주도자 {order.leaderName} · 활성 {active.length}명
              </span>
            </div>
          </div>

          <div className="text-right text-xs text-[#8E8077]">
            <p>생성 {formatDateTimeKR(order.createdAt)}</p>
            {order.settledAt && <p className="mt-0.5">정산 {formatDateTimeKR(order.settledAt)}</p>}
          </div>
        </div>

        {/* Status progress bar */}
        {order.status !== 'CANCELLED' ? (
          <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {PROGRESS_STEPS.map((step, idx) => {
              const reached = stepIndex >= idx;
              const isCurrent = stepIndex === idx;
              return (
                <div key={step.status} className="flex flex-col items-center text-center">
                  <div
                    className={`h-1.5 w-full rounded-full transition ${
                      reached
                        ? isCurrent
                          ? 'bg-[#FF6B35]'
                          : 'bg-[#FF8A5B]/70'
                        : 'bg-[#F3E8DF] dark:bg-[#2F2925]'
                    }`}
                  />
                  <span
                    className={`mt-1.5 text-[11px] font-bold ${
                      isCurrent
                        ? 'text-[#FF6B35]'
                        : reached
                          ? 'text-[#1F1A17] dark:text-[#FAF5F0]'
                          : 'text-[#A6978E] dark:text-[#695E57]'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs font-semibold text-neutral-700 dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#C9BCB4]">
            <XCircle className="h-4 w-4 text-neutral-500 shrink-0" />
            <span>주문이 취소되어 참여자 전원에게 100% 환불 처리되었습니다.</span>
          </div>
        )}

        {/* Formation condition progress during RECRUITING */}
        {order.status === 'RECRUITING' && (
          <div className="mt-5 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[#5C514A] dark:text-[#C9BCB4]">
                {order.orderType === 'FOOD_SHARE'
                  ? `모집 인원 현황 (${formation.activeCount} / ${order.targetParticipantCount}명)`
                  : `최소주문금액 달성 현황 (${formatWon(formation.totalFoodAmount)} / ${formatWon(order.minOrderAmount)})`}
              </span>
              <span className={formation.isValid ? 'text-emerald-600' : 'text-amber-600'}>
                {formation.isValid ? '성립 조건 충족' : '추가 참여 필요'}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F3E8DF] dark:bg-[#2F2925]">
              <div
                className={`h-full rounded-full transition-all ${
                  formation.isValid ? 'bg-emerald-500' : 'bg-[#FF6B35]'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    order.orderType === 'FOOD_SHARE'
                      ? (formation.activeCount / Math.max(1, order.targetParticipantCount)) * 100
                      : (formation.totalFoodAmount / Math.max(1, order.minOrderAmount)) * 100,
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Delivery delay alert banner */}
        {order.deliveryDelayMinutes && order.deliveryDelayMinutes > 0 && order.status === 'COOKING' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <Clock className="mt-0.5 h-4 w-4 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">배달 지연 안내 (+{order.deliveryDelayMinutes}분 예상)</p>
              <p className="mt-0.5 opacity-90">{order.deliveryDelayNote}</p>
            </div>
          </div>
        )}
      </section>

      {/* Role-based Order Action Console */}
      {order.status !== 'SETTLED' && order.status !== 'CANCELLED' && (
        <section className="rounded-3xl border border-[#F3E8DF] bg-white p-5 shadow-2xs dark:border-[#2F2925] dark:bg-[#1E1A17]">
          <h2 className="text-sm font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
            {isLeader ? '대표자 주문 진행' : '내 참여 관리'}
          </h2>

          {/* RECRUITING */}
          {order.status === 'RECRUITING' && (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {!currentUser ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-4 dark:border-[#2F2925] dark:bg-[#161311]">
                  <div>
                    <p className="text-xs font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                      이 공동배달 팟에 참여하려면 로그인해 주세요
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#786B63] dark:text-[#B8ABA3]">
                      한림대 학번으로 로그인 또는 회원가입 후 바로 메뉴를 담아 참여할 수 있습니다.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
                      className="rounded-xl bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E85B28]"
                    >
                      로그인하고 참여하기
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuthModal('signup')}
                      className="rounded-xl border border-[#F3E8DF] bg-white px-3.5 py-2 text-xs font-bold text-[#5C514A] transition hover:bg-orange-50 dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#FAF5F0]"
                    >
                      회원가입
                    </button>
                  </div>
                </div>
              ) : isLeader ? (
                <>
                  <button
                    type="button"
                    onClick={() => void actions.closeRecruitment(order.id)}
                    className="rounded-xl bg-[#FF6B35] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E85B28]"
                  >
                    모집 마감 · 주문 확정하기
                  </button>
                  <button
                    type="button"
                    onClick={() => void actions.cancelByLeader(order.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    팟 취소 (전원 환불)
                  </button>
                </>
              ) : myParticipant && myParticipant.status === 'JOINED' ? (
                <button
                  type="button"
                  onClick={() => void actions.cancelByParticipant(order.id)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  참여 취소하기 (100% 환불)
                </button>
              ) : order.sourcePotId ? (
                <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">팟에서 주문이 시작되어 추가 참여할 수 없습니다.</p>
              ) : order.orderType === 'FOOD_SHARE' ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-3.5 dark:border-[#2F2925] dark:bg-[#161311]">
                  <span className="text-xs font-semibold text-[#5C514A] dark:text-[#C9BCB4]">
                    음식 나눔 1/{order.targetParticipantCount} (현재 {active.length}/
                    {order.targetParticipantCount}명)
                  </span>
                  <button
                    type="button"
                    disabled={active.length >= order.targetParticipantCount}
                    onClick={() => void actions.joinOrder(order.id, [])}
                    className="rounded-xl bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E85B28] disabled:opacity-40"
                  >
                    {active.length >= order.targetParticipantCount
                      ? '모집 정원 마감'
                      : '이 나눔 팟에 참여하기'}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void actions.joinOrder(order.id, [
                      {
                        id: `join-${Date.now()}`,
                        name: joinMenuName.trim() || '추가 메뉴',
                        price: Math.max(100, Number(joinMenuPrice) || 5000),
                        quantity: 1,
                      },
                    ]);
                  }}
                  className="w-full space-y-2 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-3.5 dark:border-[#2F2925] dark:bg-[#161311]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {storePreset && (
                      <select
                        value={selectedJoinMenuId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSelectedJoinMenuId(val);
                          if (val !== '__custom__') {
                            const picked = storePreset.menus.find((m) => m.id === val);
                            if (picked) {
                              setJoinMenuName(picked.name);
                              setJoinMenuPrice(picked.price);
                            }
                          }
                        }}
                        className="min-w-[200px] flex-1 rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-xs font-semibold dark:border-[#3A322D] dark:bg-[#1E1A17]"
                      >
                        {storePreset.menus.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} · {formatWon(m.price)}
                          </option>
                        ))}
                        <option value="__custom__">직접 입력...</option>
                      </select>
                    )}

                    <button
                      type="submit"
                      className="rounded-xl bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E85B28]"
                    >
                      이 팟에 참여하기
                    </button>
                  </div>

                  {(!storePreset || selectedJoinMenuId === '__custom__') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={joinMenuName}
                        onChange={(e) => setJoinMenuName(e.target.value)}
                        placeholder="주문할 메뉴명"
                        required
                        className="min-w-[140px] flex-1 rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-xs dark:border-[#3A322D] dark:bg-[#1E1A17]"
                      />
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={joinMenuPrice}
                        onChange={(e) => setJoinMenuPrice(Number(e.target.value))}
                        required
                        className="w-28 rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-right text-xs font-bold dark:border-[#3A322D] dark:bg-[#1E1A17]"
                      />
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* ORDER_CONFIRMED */}
          {order.status === 'ORDER_CONFIRMED' && (
            <div className="mt-3 space-y-3">
              {isLeader ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={externalOrderNo}
                    onChange={(e) => setExternalOrderNo(e.target.value)}
                    placeholder="배달앱 주문번호"
                    className="rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3 py-2 text-xs font-semibold outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#161311]"
                  />
                  <button
                    type="button"
                    onClick={() => void actions.markOrderPlaced(order.id, externalOrderNo)}
                    className="rounded-xl bg-[#FF6B35] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E85B28]"
                  >
                    배달앱 주문 완료 등록
                  </button>
                  <button
                    type="button"
                    onClick={() => void actions.cancelByLeader(order.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    팟 취소 (전원 환불)
                  </button>
                </div>
              ) : myParticipant && myParticipant.status === 'JOINED' ? (
                <button
                  type="button"
                  onClick={() => void actions.cancelByParticipant(order.id)}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  참여 취소하기 (100% 환불)
                </button>
              ) : null}
            </div>
          )}

          {/* ORDERED */}
          {order.status === 'ORDERED' && (
            <div className="mt-3 space-y-3">
              {isLeader ? (
                <>
                  <button
                    type="button"
                    onClick={() => void actions.startCooking(order.id)}
                    className="rounded-xl bg-[#FF6B35] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#E85B28]"
                  >
                    가게 접수 · 조리 시작
                  </button>

                  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-3.5 dark:border-[#2F2925] dark:bg-[#161311]">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5C514A] dark:text-[#C9BCB4]">
                      <input
                        type="checkbox"
                        checked={storeCancelChecked}
                        onChange={(e) => setStoreCancelChecked(e.target.checked)}
                        className="accent-[#FF6B35]"
                      />
                      가게에 주문 취소 가능 여부 확인 완료
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        void actions.cancelByLeader(order.id, { storeConfirmed: storeCancelChecked })
                      }
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      팟 전체 취소 (전원 100% 환불)
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                  음식점에 주문이 접수되어 개별 부분 취소가 불가합니다.
                </p>
              )}
            </div>
          )}

          {/* COOKING */}
          {order.status === 'COOKING' && (
            <div className="mt-3 space-y-4">
              {isLeader ? (
                <>
                  <button
                    type="button"
                    onClick={() => void actions.declarePickupArrival(order.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <Truck className="h-4 w-4" />
                    픽업존 도착 선언 (QR · 코드 생성)
                  </button>

                  <div className="rounded-2xl border border-[#F3E8DF] bg-[#FFFBF7] p-3.5 dark:border-[#2F2925] dark:bg-[#161311]">
                    <p className="text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]">
                      배달 지연 안내 발송
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <select
                        value={delayMinutes}
                        onChange={(e) => setDelayMinutes(Number(e.target.value))}
                        className="rounded-xl border border-[#F3E8DF] bg-white px-2.5 py-2 text-xs font-semibold dark:border-[#3A322D] dark:bg-[#1E1A17]"
                      >
                        <option value={5}>+5분</option>
                        <option value={10}>+10분</option>
                        <option value={15}>+15분</option>
                        <option value={20}>+20분</option>
                      </select>
                      <input
                        type="text"
                        value={delayNote}
                        onChange={(e) => setDelayNote(e.target.value)}
                        className="min-w-[200px] flex-1 rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-xs dark:border-[#3A322D] dark:bg-[#1E1A17]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void actions.reportDeliveryDelay(order.id, delayMinutes, delayNote)
                        }
                        className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        지연 알림 보내기
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                  현재 매장에서 음식을 조리 및 배달 중입니다. 조리 시작 이후에는 취소가 불가합니다.
                </p>
              )}
            </div>
          )}

          {/* ARRIVED_PICKUP / DISPUTE_HOLD */}
          {(order.status === 'ARRIVED_PICKUP' || order.status === 'DISPUTE_HOLD') && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              {order.status === 'DISPUTE_HOLD' ? (
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>접수된 주문 이슈가 해결될 때까지 정산이 일시 보류됩니다.</span>
                </div>
              ) : (
                <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                  {settleCheck.allowed
                    ? '모든 참여자의 수령/노쇼 확인이 완료되어 정산을 진행할 수 있습니다.'
                    : settleCheck.reason}
                </p>
              )}

              {isLeader && (
                <button
                  type="button"
                  disabled={!settleCheck.allowed}
                  onClick={() => void actions.settleOrder(order.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B35] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#E85B28] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  최종 정산 완료하기
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Pickup verification QR / 4-digit code & 15-min no-show panel */}
      <PickupVerificationPanel order={order} />

      {/* Order issue reporting & resolution */}
      <IssueDisputePanel order={order} />

      {/* Receipt & Settlement Breakdown */}
      <SettlementReceiptCard order={order} />
    </div>
  );
}
