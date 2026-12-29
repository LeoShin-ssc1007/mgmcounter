import { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, Receipt, RotateCcw, Trash2, UtensilsCrossed } from 'lucide-react';
import type { BoothOrder, CartItem, MenuItem, TeamId } from '../types';
import {
  calculateCartTotals,
  formatOrderNumber,
  formatTickets,
  formatTimeKo,
  getChecklistProgress,
  getStatusLabel,
  isConcessionOrderVisible,
  parseTableBadge,
  pruneChecklistMap,
  syncCartWithLiveMenus,
  toggleChecklistIndex,
  updateCartItemQty,
  upsertCartItem,
} from '../utils/posLogic';

const CHECKLIST_STORAGE_KEY = 'mgm_concession_receipt_checks_v1';

function loadChecklistMap(): Record<string, number[]> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, number[]> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (Array.isArray(val)) {
        const nums = val.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0);
        if (nums.length > 0) clean[key] = nums;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveChecklistMap(map: Record<string, number[]>): void {
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

interface ConcessionPosViewProps {
  menus: MenuItem[];
  orders: BoothOrder[];
  onDirectSale: (cart: CartItem[], team: TeamId, customerLabel: string) => Promise<{ id: string; orderNumber: number }>;
  onToggleReady: (orderId: string, ready: boolean) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onClearOrders: (orderIds: string[]) => Promise<void>;
}

export function ConcessionPosView({
  menus,
  orders,
  onDirectSale,
  onToggleReady,
  onDeleteOrder,
  onClearOrders,
}: ConcessionPosViewProps) {
  const [subTab, setSubTab] = useState<'pos' | 'pickup'>('pos');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [busyOrder, setBusyOrder] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [team, setTeam] = useState<TeamId>('team1');
  const [label, setLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [checkedMap, setCheckedMap] = useState<Record<string, number[]>>(() => loadChecklistMap());

  const concessionMenus = useMemo(() => menus.filter((m) => m.zone === 'concession'), [menus]);
  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  useEffect(() => {
    setCart((prev) => syncCartWithLiveMenus(prev, menus));
  }, [menus]);

  const pickupOrders = useMemo(() => {
    return orders.filter(isConcessionOrderVisible);
  }, [orders]);

  // Persist receipt checklist state and prune removed orders once loaded
  useEffect(() => {
    saveChecklistMap(checkedMap);
  }, [checkedMap]);

  useEffect(() => {
    if (orders.length === 0) return;
    const activeIds = orders.map((o) => o.id);
    setCheckedMap((prev) => {
      const pruned = pruneChecklistMap(prev, activeIds);
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(pruned);
      return prevKeys.length === nextKeys.length ? prev : pruned;
    });
  }, [orders]);

  const handleToggleItemCheck = (orderId: string, itemIndex: number) => {
    setCheckedMap((prev) => {
      const current = prev[orderId] ?? [];
      const nextIndices = toggleChecklistIndex(current, itemIndex);
      if (nextIndices.length === 0) {
        const copy = { ...prev };
        delete copy[orderId];
        return copy;
      }
      return { ...prev, [orderId]: nextIndices };
    });
  };

  const pendingPickupCount = useMemo(
    () => pickupOrders.filter((o) => !o.concessionReady).length,
    [pickupOrders]
  );

  const handleSubmit = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await onDirectSale(cart, team, label);
      setCart([]);
      setLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '매점 판매 처리 중 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSingle = async (orderId: string) => {
    setBusyOrder(true);
    setError('');
    try {
      await onDeleteOrder(orderId);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '주문 삭제 중 오류가 발생했습니다.');
    } finally {
      setBusyOrder(false);
    }
  };

  const handleClearConcessionOrders = async () => {
    setBusyOrder(true);
    setError('');
    try {
      await onClearOrders(pickupOrders.map((o) => o.id));
      setConfirmClearAll(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '매점 주문 내역 초기화에 실패했습니다.');
    } finally {
      setBusyOrder(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE5F5] mb-6">
        <div>
          <p className="text-xs font-semibold text-[#0B3AA4] mb-1">매점 직원 전용</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F1D3A]">
            매점 직원용 포스
          </h1>
          <p className="text-sm text-[#4B5E82] mt-1">
            카운터에서 티켓 확인 후 [매점으로 전송]을 누른 매점 주문만 이곳에 표시됩니다.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#DCE5F5] rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('pos')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              subTab === 'pos'
                ? 'bg-[#0B3AA4] text-white'
                : 'text-[#4B5E82] hover:text-[#0B3AA4]'
            }`}
          >
            매점 직접 포스
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pickup')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              subTab === 'pickup'
                ? 'bg-[#0B3AA4] text-white'
                : 'text-[#4B5E82] hover:text-[#0B3AA4]'
            }`}
          >
            전달 대기 주문
            {pendingPickupCount > 0 ? ` (${pendingPickupCount})` : ''}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-semibold text-[#B42318]"
        >
          {error}
        </div>
      )}

      {subTab === 'pos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8" aria-label="매점용 메뉴 포스">
            {concessionMenus.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#DCE5F5] p-12 text-center">
                <p className="text-base font-bold text-[#0F1D3A]">매점용 메뉴가 없습니다</p>
                <p className="text-sm text-[#5B6D91] mt-1">
                  관리자 모드 → 메뉴 관리에서 매점용 메뉴를 추가해 주세요.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {concessionMenus.map((menu) => (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={menu.soldOut}
                    onClick={() => setCart((prev) => upsertCartItem(prev, menu))}
                    className={`text-left rounded-2xl border p-4 sm:p-5 min-h-[144px] flex flex-col justify-between transition-colors ${
                      menu.soldOut
                        ? 'bg-white border-[#E2E8F4] opacity-55 cursor-not-allowed'
                        : 'bg-white border-[#DCE5F5] hover:border-[#0B3AA4] hover:bg-[#F8FAFF] active:bg-[#EFF4FF]'
                    }`}
                  >
                    <div>
                      <p className="text-xs text-[#5B6D91] mb-1">
                        {menu.category}
                        {menu.soldOut ? ' · 품절' : ''}
                      </p>
                      <h2 className="text-base font-bold text-[#0F1D3A] leading-snug">
                        {menu.name}
                      </h2>
                      {menu.description && (
                        <p className="text-xs text-[#6B7DA0] mt-1 line-clamp-1">
                          {menu.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-4">
                      <p className="text-lg font-extrabold text-[#0B3AA4] tabular-nums leading-none">
                        티켓 {formatTickets(menu.ticketCount)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl bg-white border border-[#DCE5F5] p-5 sm:p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6ECF7]">
              <h2 className="text-lg font-bold text-[#0F1D3A]">매점 주문 계산서</h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-semibold text-[#5B6D91] hover:text-[#B42318]"
                >
                  비우기
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#6B7DA0]">
                판매할 매점 메뉴를 선택하세요.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF2F9] max-h-[280px] overflow-y-auto my-2">
                {cart.map((entry) => (
                  <li key={entry.menu.id} className="py-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F1D3A] truncate">{entry.menu.name}</p>
                      <p className="text-xs text-[#0B3AA4] font-semibold tabular-nums">
                        티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 감소`}
                        onClick={() => setCart((prev) => updateCartItemQty(prev, entry.menu.id, -1))}
                        className="w-8 h-8 rounded-lg border border-[#DCE5F5] flex items-center justify-center hover:border-[#0B3AA4]"
                      >
                        {entry.qty === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">{entry.qty}</span>
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 증가`}
                        onClick={() => setCart((prev) => updateCartItemQty(prev, entry.menu.id, 1))}
                        className="w-8 h-8 rounded-lg border border-[#DCE5F5] flex items-center justify-center hover:border-[#0B3AA4]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-4 border-t border-[#E6ECF7] space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#33486E] mb-2">티켓 집계 팀 선택</p>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4F7FC] rounded-xl">
                  {(['team1', 'team2'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTeam(t)}
                      className={`h-10 rounded-lg text-sm font-bold transition-colors ${
                        team === t
                          ? 'bg-[#0B3AA4] text-white'
                          : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                      }`}
                    >
                      {t === 'team1' ? '1팀' : '2팀'}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="호출명 / 메모 (선택)"
                aria-label="호출명 메모"
                className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm focus:outline-none focus:border-[#0B3AA4] focus:bg-white"
              />

              <div className="rounded-xl bg-[#F4F7FC] p-4 flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#0F1D3A]">총 받을 티켓</span>
                <span className="text-2xl font-extrabold text-[#0B3AA4] tabular-nums">
                  {formatTickets(totals.totalTickets)}
                </span>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || submitting}
                onClick={() => void handleSubmit()}
                className="w-full h-12 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] text-white text-sm font-bold transition-colors"
              >
                {submitting
                  ? '처리 중...'
                  : `${team === 'team1' ? '1팀' : '2팀'} 티켓 받음 · 판매 완료`}
              </button>
            </div>
          </aside>
        </div>
      ) : (
        /* Concession Pickup Queue */
        <div className="space-y-4">
          {pickupOrders.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-[#DCE5F5] px-5 py-3.5">
              <p className="text-sm font-semibold text-[#33486E]">
                매점 주문 내역{' '}
                <span className="font-bold text-[#0B3AA4] tabular-nums">{pickupOrders.length}건</span>
                {pendingPickupCount > 0 && (
                  <span className="text-xs text-[#5B6D91] ml-2 tabular-nums">
                    · 준비 필요 {pendingPickupCount}건
                  </span>
                )}
              </p>
              <button
                type="button"
                disabled={busyOrder}
                onClick={() => setConfirmClearAll(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F7FC] hover:bg-[#FCE8E8] text-[#4B5E82] hover:text-[#B42318] text-xs font-bold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                매점 주문 내역 초기화
              </button>
            </div>
          )}

          {pickupOrders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#DCE5F5] p-12 text-center">
              <UtensilsCrossed className="w-8 h-8 mx-auto text-[#9EB2D6] mb-3" />
              <p className="text-base font-bold text-[#0F1D3A]">
                전달할 매점 주문이 없습니다
              </p>
              <p className="text-sm text-[#5B6D91] mt-1">
                카운터에서 티켓 확인 후 [매점으로 전송] 버튼을 누르면 실시간으로 표시됩니다.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
              {pickupOrders.map((order) => {
                const concessionItems = order.items.filter((i) => i.zone === 'concession');
                const checkedIndices = checkedMap[order.id] ?? [];
                const progress = getChecklistProgress(checkedIndices, concessionItems.length);
                const totalItemQty = concessionItems.reduce((sum, i) => sum + i.qty, 0);
                const tableInfo = parseTableBadge(order.customerLabel);
                const progressPct =
                  progress.totalCount > 0
                    ? Math.round((progress.checkedCount / progress.totalCount) * 100)
                    : 0;

                return (
                  <article
                    key={order.id}
                    className={`relative flex flex-col justify-between bg-white rounded-t-2xl shadow-[0_8px_22px_rgba(0,32,96,0.08)] border-x-2 border-t-2 transition-all overflow-visible ${
                      order.concessionReady
                        ? 'border-[#CBD8EE] opacity-85'
                        : progress.allChecked
                        ? 'border-[#002060] shadow-[0_10px_26px_rgba(0,32,96,0.16)]'
                        : 'border-[#0038A8]'
                    }`}
                  >
                    {/* Top Receipt Accent Bar */}
                    <div
                      className={`h-2 rounded-t-[13px] w-full ${
                        order.concessionReady
                          ? 'bg-[#16A34A]'
                          : progress.allChecked
                          ? 'bg-[#002060]'
                          : 'bg-[#0038A8]'
                      }`}
                    />

                    <div className="p-5 flex flex-col">
                      {/* Receipt Header */}
                      <div className="pb-3.5 border-b-2 border-dashed border-[#CBD8EE]">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold tracking-tight text-[#5B6D91]">
                            <Receipt className="w-3.5 h-3.5 text-[#0038A8]" />
                            매점 주문 영수증
                          </span>
                          <span
                            className={`text-xs font-extrabold whitespace-nowrap px-2 py-0.5 rounded-md ${
                              order.concessionReady
                                ? 'bg-[#E8F7EE] text-[#16794C]'
                                : progress.allChecked
                                ? 'bg-[#EFF4FF] text-[#002060]'
                                : 'bg-[#EFF4FF] text-[#0038A8]'
                            }`}
                          >
                            {order.concessionReady
                              ? '전달 완료'
                              : progress.allChecked
                              ? '전달 대기'
                              : '준비 필요'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="font-mono text-3xl font-extrabold text-[#0038A8] tabular-nums leading-none">
                            {formatOrderNumber(order.orderNumber)}
                          </h3>
                          {tableInfo && tableInfo.kind === 'table' && (
                            <span
                              aria-label={tableInfo.label}
                              className="inline-flex items-baseline gap-1 px-3 py-1 rounded-xl bg-[#0038A8] text-white shadow-sm"
                            >
                              <span className="text-xl sm:text-2xl font-black leading-none tabular-nums">
                                {tableInfo.number}번
                              </span>
                              <span className="text-[10px] font-extrabold text-[#DCE6F7]">
                                테이블
                              </span>
                            </span>
                          )}
                          {tableInfo && tableInfo.kind !== 'table' && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-[#EFF4FF] border border-[#BFD4FD] text-[#002060] text-sm font-extrabold">
                              {tableInfo.label}
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] font-semibold text-[#6B7DA0] tabular-nums mt-2 font-mono">
                          {formatTimeKo(order.createdAt)} · {getStatusLabel(order.status)}
                        </p>
                      </div>

                      {/* Receipt Checklist Column Header */}
                      <div className="flex items-center justify-between text-[11px] font-extrabold text-[#6B7DA0] pt-3 pb-1.5 px-1">
                        <span>체크 / 메뉴명</span>
                        <span>수량</span>
                      </div>

                      {/* Receipt Checklist Items */}
                      <ul
                        aria-label={`${formatOrderNumber(order.orderNumber)} 메뉴 체크리스트`}
                        className="divide-y divide-dashed divide-[#E3EAF7] border-y border-dashed border-[#CBD8EE]"
                      >
                        {concessionItems.map((item, idx) => {
                          const isChecked = checkedIndices.includes(idx);
                          return (
                            <li key={`${order.id}_${idx}`}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={isChecked}
                                onClick={() => handleToggleItemCheck(order.id, idx)}
                                className={`w-full py-2.5 px-1.5 flex items-center justify-between gap-3 text-left transition-colors rounded-md ${
                                  isChecked
                                    ? 'bg-[#F4F8FF]/70 hover:bg-[#EAF1FF]'
                                    : 'hover:bg-[#F8FAFF]'
                                }`}
                              >
                                <span className="flex items-center gap-3 min-w-0 flex-1">
                                  <span
                                    aria-hidden="true"
                                    className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                                      isChecked
                                        ? 'bg-[#0038A8] border-[#0038A8] text-white'
                                        : 'bg-white border-[#8AA6DB]'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-4 h-4 stroke-[3]" />}
                                  </span>
                                  <span
                                    className={`text-sm font-extrabold leading-snug break-keep transition-colors ${
                                      isChecked
                                        ? 'line-through text-[#7A8AA6]'
                                        : 'text-[#0F1D3A]'
                                    }`}
                                  >
                                    {item.name}
                                  </span>
                                </span>
                                <span
                                  className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                                    isChecked ? 'text-[#7A8AA6]' : 'text-[#0038A8]'
                                  }`}
                                >
                                  x{item.qty}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      {/* Receipt Summary & Progress */}
                      <div className="pt-3 space-y-2">
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span className={progress.allChecked ? 'text-[#0038A8]' : 'text-[#4B5E82]'}>
                            체크 진행{' '}
                            <span className="font-mono tabular-nums">
                              {progress.checkedCount} / {progress.totalCount}
                            </span>
                          </span>
                          <span className="font-mono text-[#0F1D3A] tabular-nums">
                            총 {totalItemQty}개
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#E8EEF9] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              order.concessionReady
                                ? 'bg-[#16A34A]'
                                : progress.allChecked
                                ? 'bg-[#002060]'
                                : 'bg-[#0038A8]'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>

                        {progress.allChecked && !order.concessionReady && (
                          <p className="text-[11px] font-extrabold text-[#002060] bg-[#EFF4FF] border border-[#BFD4FD] rounded-lg px-2.5 py-1.5 text-center">
                            모두 체크되었습니다 · 아래 [매점 전달 완료]를 눌러 주세요
                          </p>
                        )}
                      </div>

                      {/* Manual Delivery Completion Action */}
                      <div className="mt-4 pt-3 border-t-2 border-dashed border-[#CBD8EE] flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyOrder}
                          onClick={() => void onToggleReady(order.id, !order.concessionReady)}
                          className={`flex-1 h-12 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors shadow-sm ${
                            order.concessionReady
                              ? 'bg-[#F4F7FC] text-[#33486E] hover:bg-[#E7EFFC] border border-[#DCE5F5]'
                              : progress.allChecked
                              ? 'bg-[#002060] text-white hover:bg-[#001540] ring-2 ring-[#0038A8]/25'
                              : 'bg-[#0038A8] text-white hover:bg-[#002060]'
                          }`}
                        >
                          <Check className="w-4 h-4 stroke-[2.8]" />
                          <span>{order.concessionReady ? '준비 중으로' : '매점 전달 완료'}</span>
                        </button>

                        {confirmDeleteId === order.id ? (
                          <button
                            type="button"
                            disabled={busyOrder}
                            onClick={() => void handleDeleteSingle(order.id)}
                            className="px-3 h-12 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-xs font-extrabold whitespace-nowrap"
                          >
                            삭제 확인
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyOrder}
                            aria-label={`${formatOrderNumber(order.orderNumber)} 매점 주문 삭제`}
                            onClick={() => setConfirmDeleteId(order.id)}
                            className="w-12 h-12 rounded-xl bg-[#F4F7FC] hover:bg-[#FCE8E8] text-[#4B5E82] hover:text-[#B42318] flex items-center justify-center transition-colors shrink-0 border border-[#E3EAF7]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Perforated Thermal Receipt Bottom Zigzag Edge */}
                    <div
                      aria-hidden="true"
                      className="w-full h-2.5 overflow-hidden -mb-2.5 pointer-events-none"
                    >
                      <svg
                        viewBox="0 0 240 10"
                        preserveAspectRatio="none"
                        className="w-full h-full block"
                      >
                        <path
                          d="M0,-1 L240,-1 L240,0 L232,9.5 L224,0 L216,9.5 L208,0 L200,9.5 L192,0 L184,9.5 L176,0 L168,9.5 L160,0 L152,9.5 L144,0 L136,9.5 L128,0 L120,9.5 L112,0 L104,9.5 L96,0 L88,9.5 L80,0 L72,9.5 L64,0 L56,9.5 L48,0 L40,9.5 L32,0 L24,9.5 L16,0 L8,9.5 L0,0 Z"
                          fill="#FFFFFF"
                        />
                        <path
                          d="M0,0 L8,9.5 L16,0 L24,9.5 L32,0 L40,9.5 L48,0 L56,9.5 L64,0 L72,9.5 L80,0 L88,9.5 L96,0 L104,9.5 L112,0 L120,9.5 L128,0 L136,9.5 L144,0 L152,9.5 L160,0 L168,9.5 L176,0 L184,9.5 L192,0 L200,9.5 L208,0 L216,9.5 L224,0 L232,9.5 L240,0"
                          fill="none"
                          stroke={
                            order.concessionReady
                              ? '#CBD8EE'
                              : progress.allChecked
                              ? '#002060'
                              : '#0038A8'
                          }
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Clear all concession orders confirmation modal */}
      {confirmClearAll && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071942]/55 p-4"
          onClick={() => setConfirmClearAll(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-[#DCE5F5] p-6 animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#0F1D3A]">
              매점 주문 내역을 초기화할까요?
            </h3>
            <p className="text-sm text-[#4B5E82] mt-2">
              현재 매점 전달 대기 및 완료된 주문{' '}
              <strong className="text-[#0F1D3A] tabular-nums">{pickupOrders.length}건</strong>이 삭제됩니다.
              티켓 집계 합계는 유지됩니다.
            </p>
            <div className="flex items-center gap-2 mt-6">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="flex-1 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-sm font-semibold text-[#33486E]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={busyOrder}
                onClick={() => void handleClearConcessionOrders()}
                className="flex-1 h-11 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-sm font-bold"
              >
                초기화 삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
