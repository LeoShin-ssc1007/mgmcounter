import { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, RotateCcw, Trash2, UtensilsCrossed } from 'lucide-react';
import type { BoothOrder, CartItem, MenuItem, TeamId } from '../types';
import {
  calculateCartTotals,
  formatOrderNumber,
  formatTickets,
  formatTimeKo,
  getStatusLabel,
  isConcessionOrderVisible,
  parseTableBadge,
  syncCartWithLiveMenus,
  updateCartItemQty,
  upsertCartItem,
} from '../utils/posLogic';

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

  const concessionMenus = useMemo(() => menus.filter((m) => m.zone === 'concession'), [menus]);
  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  useEffect(() => {
    setCart((prev) => syncCartWithLiveMenus(prev, menus));
  }, [menus]);

  const pickupOrders = useMemo(() => {
    return orders.filter(isConcessionOrderVisible);
  }, [orders]);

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
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {pickupOrders.map((order) => {
                const concessionItems = order.items.filter((i) => i.zone === 'concession');
                return (
                  <article
                    key={order.id}
                    className={`rounded-2xl bg-white border p-5 flex flex-col justify-between ${
                      order.concessionReady ? 'border-[#DCE5F5] opacity-85' : 'border-[#0B3AA4]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EBF0FA]">
                        <div className="min-w-0">
                          <p className="text-xs text-[#5B6D91] tabular-nums">
                            {formatTimeKo(order.createdAt)} · {getStatusLabel(order.status)}
                          </p>
                          <div className="flex items-center gap-2.5 mt-1 flex-wrap">
                            <h3 className="font-mono text-2xl font-extrabold text-[#0B3AA4] tabular-nums leading-none">
                              {formatOrderNumber(order.orderNumber)}
                            </h3>
                            {(() => {
                              const tableInfo = parseTableBadge(order.customerLabel);
                              if (!tableInfo) return null;
                              if (tableInfo.kind === 'table') {
                                return (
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
                                );
                              }
                              return (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-[#EFF4FF] border border-[#BFD4FD] text-[#002060] text-sm font-extrabold">
                                  {tableInfo.label}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold whitespace-nowrap ${
                            order.concessionReady ? 'text-[#16794C]' : 'text-[#0B3AA4]'
                          }`}
                        >
                          {order.concessionReady ? '전달 완료' : '준비 필요'}
                        </span>
                      </div>

                      <ul className="py-3 space-y-2">
                        {concessionItems.map((item, idx) => (
                          <li
                            key={`${order.id}_${idx}`}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="font-semibold text-[#0F1D3A]">{item.name}</span>
                            <span className="font-bold text-[#0B3AA4] tabular-nums">
                              x{item.qty}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyOrder}
                        onClick={() => void onToggleReady(order.id, !order.concessionReady)}
                        className={`flex-1 h-11 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          order.concessionReady
                            ? 'bg-[#F4F7FC] text-[#33486E] hover:bg-[#E7EFFC]'
                            : 'bg-[#0B3AA4] text-white hover:bg-[#092D80]'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                        <span>{order.concessionReady ? '준비 중으로' : '매점 전달 완료'}</span>
                      </button>

                      {confirmDeleteId === order.id ? (
                        <button
                          type="button"
                          disabled={busyOrder}
                          onClick={() => void handleDeleteSingle(order.id)}
                          className="px-3 h-11 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-xs font-bold whitespace-nowrap"
                        >
                          삭제 확인
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyOrder}
                          aria-label={`${formatOrderNumber(order.orderNumber)} 매점 주문 삭제`}
                          onClick={() => setConfirmDeleteId(order.id)}
                          className="w-11 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#FCE8E8] text-[#4B5E82] hover:text-[#B42318] flex items-center justify-center transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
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
