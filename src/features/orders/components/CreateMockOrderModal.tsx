'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Store, Users, X } from 'lucide-react';
import {
  CAMPUS_PICKUP_ZONES,
  floorTo10,
  OrderType,
  PickupZoneId,
} from '@/domain';
import { useEatda } from '@/features/orders/context/EatdaProvider';
import {
  findStorePresetByName,
  HALLYM_STORE_PRESETS,
  StorePreset,
} from '@/features/orders/data/storeCatalog';
import { formatWon, ORDER_TYPE_LABEL } from '@/features/orders/utils/orderLabels';

const ZONE_IDS: PickupZoneId[] = ['CLC_FRONT', 'DORM_1', 'DORM_2', 'STUDENT_UNION'];
const ORDER_TYPES: OrderType[] = ['MIN_ORDER', 'INDIVIDUAL', 'FOOD_SHARE'];
const CUSTOM_MENU_VALUE = '__custom__';

interface ParticipantDraft {
  enabled: boolean;
  selectedMenuId: string;
  menuName: string;
  price: number;
}

export function CreateMockOrderModal() {
  const navigate = useNavigate();
  const {
    users,
    currentUser,
    currentUserId,
    isCreateModalOpen,
    setIsCreateModalOpen,
    actions,
  } = useEatda();

  const initialPreset = HALLYM_STORE_PRESETS[0];
  const [storeName, setStoreName] = useState(initialPreset.name);
  const [storeCategory, setStoreCategory] = useState(initialPreset.category);
  const [title, setTitle] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('MIN_ORDER');
  const [pickupZoneId, setPickupZoneId] = useState<PickupZoneId>(
    currentUser?.defaultPickupZoneId ?? 'CLC_FRONT',
  );
  const [totalDeliveryFee, setTotalDeliveryFee] = useState(initialPreset.deliveryFee);
  const [soloDeliveryFee, setSoloDeliveryFee] = useState(initialPreset.soloDeliveryFee);
  const [minOrderAmount, setMinOrderAmount] = useState(initialPreset.minOrderAmount);
  const [targetParticipantCount, setTargetParticipantCount] = useState(3);
  const [sharedTotalFoodAmount, setSharedTotalFoodAmount] = useState(42000);

  const [leaderMenuId, setLeaderMenuId] = useState<string>(initialPreset.menus[0].id);
  const [leaderMenuName, setLeaderMenuName] = useState(initialPreset.menus[0].name);
  const [leaderMenuPrice, setLeaderMenuPrice] = useState(initialPreset.menus[0].price);
  const [participantDrafts, setParticipantDrafts] = useState<Record<string, ParticipantDraft>>({});

  const matchedPreset = useMemo(() => findStorePresetByName(storeName), [storeName]);

  const otherUsers = useMemo(
    () => users.filter((u) => u.id !== currentUserId),
    [users, currentUserId],
  );

  useEffect(() => {
    if (!isCreateModalOpen) return;
    if (currentUser?.defaultPickupZoneId) {
      setPickupZoneId(currentUser.defaultPickupZoneId);
    }
    const activePreset = findStorePresetByName(storeName) ?? initialPreset;
    setParticipantDrafts((prev) => {
      const next: Record<string, ParticipantDraft> = {};
      otherUsers.forEach((u, idx) => {
        if (prev[u.id]) {
          next[u.id] = prev[u.id];
        } else {
          const menuOption = activePreset.menus[(idx + 1) % activePreset.menus.length];
          next[u.id] = {
            enabled: idx === 0,
            selectedMenuId: menuOption.id,
            menuName: menuOption.name,
            price: menuOption.price,
          };
        }
      });
      return next;
    });
  }, [isCreateModalOpen, currentUser?.defaultPickupZoneId, otherUsers, storeName, initialPreset]);

  // 음식 나눔형에서 목표 인원을 줄이면 초과 체크된 초기 참여자 자동 해제
  useEffect(() => {
    if (orderType !== 'FOOD_SHARE') return;
    const maxExtra = Math.max(0, targetParticipantCount - 1);
    setParticipantDrafts((prev) => {
      let enabledSeen = 0;
      let changed = false;
      const next: Record<string, ParticipantDraft> = {};
      for (const u of otherUsers) {
        const current = prev[u.id];
        if (!current) continue;
        if (current.enabled) {
          enabledSeen += 1;
          if (enabledSeen > maxExtra) {
            changed = true;
            next[u.id] = { ...current, enabled: false };
            continue;
          }
        }
        next[u.id] = current;
      }
      return changed ? next : prev;
    });
  }, [orderType, targetParticipantCount, otherUsers]);

  const activeCount = useMemo(() => {
    const extra = otherUsers.filter((u) => participantDrafts[u.id]?.enabled).length;
    return 1 + extra;
  }, [otherUsers, participantDrafts]);

  const previewDeliveryShare = floorTo10(totalDeliveryFee / Math.max(1, activeCount));
  const previewAbsorption = Math.max(0, totalDeliveryFee - previewDeliveryShare * activeCount);

  if (!isCreateModalOpen || !currentUser) return null;

  const applyPreset = (preset: StorePreset) => {
    setStoreName(preset.name);
    setStoreCategory(preset.category);
    setTotalDeliveryFee(preset.deliveryFee);
    setSoloDeliveryFee(preset.soloDeliveryFee);
    setMinOrderAmount(preset.minOrderAmount);

    const firstMenu = preset.menus[0];
    setLeaderMenuId(firstMenu.id);
    setLeaderMenuName(firstMenu.name);
    setLeaderMenuPrice(firstMenu.price);

    setParticipantDrafts((prev) => {
      const next: Record<string, ParticipantDraft> = {};
      otherUsers.forEach((u, idx) => {
        const option = preset.menus[(idx + 1) % preset.menus.length];
        next[u.id] = {
          enabled: prev[u.id]?.enabled ?? idx === 0,
          selectedMenuId: option.id,
          menuName: option.name,
          price: option.price,
        };
      });
      return next;
    });
  };

  const handleLeaderMenuChange = (value: string) => {
    setLeaderMenuId(value);
    if (value === CUSTOM_MENU_VALUE || !matchedPreset) return;
    const picked = matchedPreset.menus.find((m) => m.id === value);
    if (picked) {
      setLeaderMenuName(picked.name);
      setLeaderMenuPrice(picked.price);
    }
  };

  const handleParticipantMenuChange = (userId: string, value: string) => {
    setParticipantDrafts((prev) => {
      const current = prev[userId];
      if (!current) return prev;
      if (value === CUSTOM_MENU_VALUE || !matchedPreset) {
        return {
          ...prev,
          [userId]: { ...current, selectedMenuId: CUSTOM_MENU_VALUE },
        };
      }
      const picked = matchedPreset.menus.find((m) => m.id === value);
      if (!picked) return prev;
      return {
        ...prev,
        [userId]: {
          ...current,
          selectedMenuId: picked.id,
          menuName: picked.name,
          price: picked.price,
        },
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const initialParticipants = otherUsers
      .filter((u) => participantDrafts[u.id]?.enabled)
      .map((u) => {
        const draft = participantDrafts[u.id];
        return {
          userId: u.id,
          userName: u.name,
          items:
            orderType === 'FOOD_SHARE'
              ? []
              : [
                  {
                    id: `init-${u.id}-${Date.now()}`,
                    name: draft.menuName.trim() || '참여 메뉴',
                    price: Math.max(100, Number(draft.price) || 5000),
                    quantity: 1,
                  },
                ],
        };
      });

    const leaderItems =
      orderType === 'FOOD_SHARE'
        ? []
        : [
            {
              id: `leader-${Date.now()}`,
              name: leaderMenuName.trim() || '대표 메뉴',
              price: Math.max(100, Number(leaderMenuPrice) || 10000),
              quantity: 1,
            },
          ];

    const res = await actions.createOrder({
      title: title.trim() || undefined,
      storeName,
      storeCategory,
      orderType,
      pickupZoneId,
      leaderItems,
      initialParticipants,
      totalDeliveryFee: Number(totalDeliveryFee) || 0,
      soloDeliveryFee: Number(soloDeliveryFee) || 0,
      minOrderAmount: Number(minOrderAmount) || 0,
      targetParticipantCount: Number(targetParticipantCount) || 2,
      sharedTotalFoodAmount:
        orderType === 'FOOD_SHARE' ? Number(sharedTotalFoodAmount) || 0 : undefined,
    });

    if (res) {
      setIsCreateModalOpen(false);
      setTitle('');
      navigate(`/orders/${res.order.id}`);
    }
  };

  const isLeaderCustomMenu = !matchedPreset || leaderMenuId === CUSTOM_MENU_VALUE;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
      <div
        className="absolute inset-0"
        onClick={() => setIsCreateModalOpen(false)}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#F3E8DF] bg-[#FFFBF7] p-6 shadow-2xl dark:border-[#2F2925] dark:bg-[#131110]">
        <div className="flex items-center justify-between border-b border-[#F3E8DF] pb-4 dark:border-[#2F2925]">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#1F1A17] dark:text-[#FAF5F0]">
                새 공동배달 팟 만들기 (주도자: {currentUser?.name ?? '전민규'})
              </h2>
              <p className="text-xs text-[#786B63] dark:text-[#B8ABA3]">
                매장 · 픽업존 · 주문 유형 · 참여자별 메뉴를 선택해 테스트할 수 있습니다
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateModalOpen(false)}
            aria-label="모달 닫기"
            className="rounded-lg p-1.5 text-[#786B63] hover:bg-orange-50 dark:text-[#B8ABA3] dark:hover:bg-[#2A2420]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* 1. Store Presets & Custom Input */}
          <div>
            <label className="block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]">
              한림대 인근 추천 매장 선택 (또는 아래에 직접 입력)
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {HALLYM_STORE_PRESETS.map((preset) => {
                const selected = storeName === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'bg-[#FF6B35] text-white'
                        : 'border border-[#F3E8DF] bg-white text-[#5C514A] hover:bg-orange-50 dark:border-[#2F2925] dark:bg-[#1E1A17] dark:text-[#C9BCB4]'
                    }`}
                  >
                    {preset.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-semibold text-[#786B63]">매장명</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-sm font-semibold text-[#1F1A17] outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#FAF5F0]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#786B63]">카테고리</label>
                <input
                  type="text"
                  value={storeCategory}
                  onChange={(e) => setStoreCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-sm text-[#1F1A17] outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#FAF5F0]"
                />
              </div>
            </div>

            <div className="mt-2.5">
              <label className="block text-[11px] font-semibold text-[#786B63]">
                팟 제목 (비워두면 자동 생성)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="예: 공강 시간에 같이 떡볶이 시켜먹어요"
                className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-white px-3 py-2 text-sm text-[#1F1A17] outline-none focus:border-[#FF6B35] dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#FAF5F0]"
              />
            </div>
          </div>

          {/* 2. Pickup Zone & Order Type */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]">
                픽업존 선택
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {ZONE_IDS.map((zId) => {
                  const selected = pickupZoneId === zId;
                  return (
                    <button
                      key={zId}
                      type="button"
                      onClick={() => setPickupZoneId(zId)}
                      className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        selected
                          ? 'border-[#FF6B35] bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]'
                          : 'border-[#F3E8DF] bg-white text-[#5C514A] dark:border-[#2F2925] dark:bg-[#1E1A17] dark:text-[#C9BCB4]'
                      }`}
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>{CAMPUS_PICKUP_ZONES[zId].shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C514A] dark:text-[#C9BCB4]">
                주문 유형 선택
              </label>
              <div className="mt-2 space-y-1.5">
                {ORDER_TYPES.map((type) => {
                  const selected = orderType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setOrderType(type)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        selected
                          ? 'border-[#FF6B35] bg-orange-50 text-[#FF6B35] dark:bg-[#2B201A]'
                          : 'border-[#F3E8DF] bg-white text-[#5C514A] dark:border-[#2F2925] dark:bg-[#1E1A17] dark:text-[#C9BCB4]'
                      }`}
                    >
                      <span>{ORDER_TYPE_LABEL[type]}</span>
                      <span className="text-[10px] font-medium opacity-75">
                        {type === 'FOOD_SHARE' ? '총액 1/N' : '각자 메뉴'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Delivery Fee & Condition */}
          <div className="grid gap-3 rounded-2xl border border-[#F3E8DF] bg-white p-4 dark:border-[#2F2925] dark:bg-[#1E1A17] sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#786B63]">총 배달비 (원)</label>
              <input
                type="number"
                min={0}
                step={100}
                value={totalDeliveryFee}
                onChange={(e) => setTotalDeliveryFee(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3 py-2 text-sm font-bold dark:border-[#3A322D] dark:bg-[#161311]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#786B63]">
                단독 주문 배달비 (절약 기준)
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={soloDeliveryFee}
                onChange={(e) => setSoloDeliveryFee(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3 py-2 text-sm font-bold dark:border-[#3A322D] dark:bg-[#161311]"
              />
            </div>

            {orderType === 'FOOD_SHARE' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-[#786B63]">나눔 총액</label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={sharedTotalFoodAmount}
                    onChange={(e) => setSharedTotalFoodAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-2.5 py-2 text-sm font-bold dark:border-[#3A322D] dark:bg-[#161311]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#786B63]">목표 인원</label>
                  <input
                    type="number"
                    min={2}
                    max={4}
                    value={targetParticipantCount}
                    onChange={(e) => setTargetParticipantCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-2.5 py-2 text-sm font-bold dark:border-[#3A322D] dark:bg-[#161311]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-[11px] font-semibold text-[#786B63]">
                  가게 최소주문금액 (원)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#F3E8DF] bg-[#FFFBF7] px-3 py-2 text-sm font-bold dark:border-[#3A322D] dark:bg-[#161311]"
                />
              </div>
            )}
          </div>

          {/* 4. Leader & Initial Participants + Menu Selectors */}
          <div className="space-y-2.5 rounded-2xl border border-[#F3E8DF] bg-white p-4 dark:border-[#2F2925] dark:bg-[#1E1A17]">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                <Users className="h-4 w-4 text-[#FF6B35]" />
                참여자 및 각자 메뉴 선택 (현재 {activeCount}명)
              </span>
              <span className="text-[11px] font-semibold text-[#FF6B35]">
                예상 1/N 배달비 {formatWon(previewDeliveryShare)}
                {previewAbsorption > 0 ? ` (단수 ${formatWon(previewAbsorption)} 플랫폼 보전)` : ''}
              </span>
            </div>

            {/* Leader row */}
            <div className="space-y-2 rounded-xl bg-orange-50/60 p-3 dark:bg-[#251D19]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-[96px] text-xs font-bold text-[#1F1A17] dark:text-[#FAF5F0]">
                  {currentUser?.avatarEmoji} {currentUser?.name} (주도자)
                </span>
                {orderType === 'FOOD_SHARE' ? (
                  <span className="text-xs text-[#786B63]">
                    음식 나눔 1/{targetParticipantCount} (약{' '}
                    {formatWon(Math.round(sharedTotalFoodAmount / Math.max(1, targetParticipantCount)))})
                  </span>
                ) : matchedPreset ? (
                  <select
                    value={leaderMenuId}
                    onChange={(e) => handleLeaderMenuChange(e.target.value)}
                    className="min-w-[200px] flex-1 rounded-lg border border-[#F3E8DF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F1A17] dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#FAF5F0]"
                  >
                    {matchedPreset.menus.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} · {formatWon(m.price)}
                      </option>
                    ))}
                    <option value={CUSTOM_MENU_VALUE}>직접 입력...</option>
                  </select>
                ) : null}
              </div>

              {orderType !== 'FOOD_SHARE' && isLeaderCustomMenu && (
                <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-[104px]">
                  <input
                    type="text"
                    value={leaderMenuName}
                    onChange={(e) => setLeaderMenuName(e.target.value)}
                    placeholder="주도자 메뉴명"
                    className="min-w-[140px] flex-1 rounded-lg border border-[#F3E8DF] bg-white px-2.5 py-1.5 text-xs dark:border-[#3A322D] dark:bg-[#161311]"
                  />
                  <input
                    type="number"
                    min={100}
                    step={100}
                    value={leaderMenuPrice}
                    onChange={(e) => setLeaderMenuPrice(Number(e.target.value))}
                    className="w-24 rounded-lg border border-[#F3E8DF] bg-white px-2.5 py-1.5 text-right text-xs font-bold dark:border-[#3A322D] dark:bg-[#161311]"
                  />
                </div>
              )}
            </div>

            {/* Optional initial participants */}
            {otherUsers.map((u) => {
              const draft = participantDrafts[u.id] ?? {
                enabled: false,
                selectedMenuId: matchedPreset?.menus[0]?.id ?? CUSTOM_MENU_VALUE,
                menuName: matchedPreset?.menus[0]?.name ?? '사이드 메뉴',
                price: matchedPreset?.menus[0]?.price ?? 5000,
              };
              const isShareFull =
                orderType === 'FOOD_SHARE' &&
                !draft.enabled &&
                activeCount >= targetParticipantCount;
              const isCustomMenu = !matchedPreset || draft.selectedMenuId === CUSTOM_MENU_VALUE;

              return (
                <div
                  key={u.id}
                  className="space-y-2 rounded-xl border border-[#F3E8DF] px-3 py-2.5 dark:border-[#2F2925]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      className={`inline-flex min-w-[96px] items-center gap-1.5 text-xs font-semibold ${
                        isShareFull
                          ? 'cursor-not-allowed text-[#A6978E]'
                          : 'cursor-pointer text-[#1F1A17] dark:text-[#FAF5F0]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={isShareFull}
                        checked={draft.enabled}
                        onChange={(e) =>
                          setParticipantDrafts((prev) => ({
                            ...prev,
                            [u.id]: { ...draft, enabled: e.target.checked },
                          }))
                        }
                        className="accent-[#FF6B35]"
                      />
                      <span>
                        {u.avatarEmoji} {u.name}
                      </span>
                    </label>

                    {draft.enabled && orderType !== 'FOOD_SHARE' && matchedPreset && (
                      <select
                        value={draft.selectedMenuId}
                        onChange={(e) => handleParticipantMenuChange(u.id, e.target.value)}
                        className="min-w-[200px] flex-1 rounded-lg border border-[#F3E8DF] bg-[#FFFBF7] px-2.5 py-1.5 text-xs font-semibold text-[#1F1A17] dark:border-[#3A322D] dark:bg-[#161311] dark:text-[#FAF5F0]"
                      >
                        {matchedPreset.menus.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} · {formatWon(m.price)}
                          </option>
                        ))}
                        <option value={CUSTOM_MENU_VALUE}>직접 입력...</option>
                      </select>
                    )}

                    {draft.enabled && orderType === 'FOOD_SHARE' && (
                      <span className="text-xs text-[#786B63]">나눔 팟 함께 참여</span>
                    )}
                    {isShareFull && (
                      <span className="text-[11px] text-[#A6978E]">목표 인원 마감</span>
                    )}
                  </div>

                  {draft.enabled && orderType !== 'FOOD_SHARE' && isCustomMenu && (
                    <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-[104px]">
                      <input
                        type="text"
                        value={draft.menuName}
                        onChange={(e) =>
                          setParticipantDrafts((prev) => ({
                            ...prev,
                            [u.id]: { ...draft, menuName: e.target.value },
                          }))
                        }
                        placeholder="메뉴명"
                        className="min-w-[140px] flex-1 rounded-lg border border-[#F3E8DF] bg-[#FFFBF7] px-2.5 py-1.5 text-xs dark:border-[#3A322D] dark:bg-[#161311]"
                      />
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={draft.price}
                        onChange={(e) =>
                          setParticipantDrafts((prev) => ({
                            ...prev,
                            [u.id]: { ...draft, price: Number(e.target.value) },
                          }))
                        }
                        className="w-24 rounded-lg border border-[#F3E8DF] bg-[#FFFBF7] px-2.5 py-1.5 text-right text-xs font-bold dark:border-[#3A322D] dark:bg-[#161311]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="rounded-xl border border-[#F3E8DF] bg-white px-4 py-2.5 text-xs font-bold text-[#786B63] hover:bg-orange-50 dark:border-[#3A322D] dark:bg-[#1E1A17] dark:text-[#C9BCB4]"
            >
              취소
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#FF6B35] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#E85B28]"
            >
              공동배달 팟 생성하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
