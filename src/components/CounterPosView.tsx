import { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, ReceiptText, Trash2, X } from 'lucide-react';
import type { BoothOrder, CartItem, MenuItem, OrderStatus, TeamId } from '../types';
import {
  calculateCartTotals,
  formatOrderNumber,
  formatTickets,
  formatTimeKo,
  getStatusLabel,
  getZoneLabel,
  syncCartWithLiveMenus,
  updateCartItemQty,
  upsertCartItem,
} from '../utils/posLogic';

interface CounterPosViewProps {
  menus: MenuItem[];
  orders: BoothOrder[];
  loading: boolean;
  onAcceptOrder: (orderId: string) => Promise<void>;
  onConfirmTicket: (order: BoothOrder, team: TeamId) => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onDirectSale: (cart: CartItem[], team: TeamId, customerLabel: string) => Promise<{ id: string; orderNumber: number }>;
}

export function CounterPosView({
  menus,
  orders,
  loading,
  onAcceptOrder,
  onConfirmTicket,
  onCancelOrder,
  onDirectSale,
}: CounterPosViewProps) {
  const [subTab, setSubTab] = useState<'queue' | 'pos'>('queue');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('waiting_accept');
  const [selectedTeams, setSelectedTeams] = useState<Record<string, TeamId>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  // Direct POS state
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [posTeam, setPosTeam] = useState<TeamId>('team1');
  const [posLabel, setPosLabel] = useState('');
  const [posSubmitting, setPosSubmitting] = useState(false);

  const counterMenus = useMemo(() => menus.filter((m) => m.zone === 'counter'), [menus]);
  const posTotals = useMemo(() => calculateCartTotals(posCart), [posCart]);

  useEffect(() => {
    setPosCart((prev) => syncCartWithLiveMenus(prev, menus));
  }, [menus]);

  const counts = useMemo(() => {
    const map: Record<OrderStatus, number> = {
      waiting_accept: 0,
      accepted: 0,
      completed: 0,
      cancelled: 0,
    };
    for (const o of orders) map[o.status] += 1;
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleAccept = async (orderId: string) => {
    setBusyOrderId(orderId);
    setActionError('');
    try {
      await onAcceptOrder(orderId);
      setStatusFilter('accepted');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '주문 수락 중 오류가 발생했습니다.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleConfirm = async (order: BoothOrder) => {
    const team = selectedTeams[order.id] ?? 'team1';
    setBusyOrderId(order.id);
    setActionError('');
    try {
      await onConfirmTicket(order, team);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '티켓 수령 확인 중 오류가 발생했습니다.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    setBusyOrderId(orderId);
    setActionError('');
    try {
      await onCancelOrder(orderId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '주문 취소 중 오류가 발생했습니다.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleDirectPosSubmit = async () => {
    if (posCart.length === 0 || posSubmitting) return;
    setPosSubmitting(true);
    setActionError('');
    try {
      await onDirectSale(posCart, posTeam, posLabel);
      setPosCart([]);
      setPosLabel('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '직접 결제 처리 중 오류가 발생했습니다.');
    } finally {
      setPosSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Workspace Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE5F5] mb-6">
        <div>
          <p className="text-xs font-semibold text-[#0B3AA4] mb-1">카운터 직원 전용</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F1D3A]">
            카운터 직원용 포스
          </h1>
          <p className="text-sm text-[#4B5E82] mt-1">
            손님 키오스크 주문을 수락하고 1팀·2팀 티켓 수령을 확인합니다.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-[#DCE5F5] rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('queue')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              subTab === 'queue'
                ? 'bg-[#0B3AA4] text-white'
                : 'text-[#4B5E82] hover:text-[#0B3AA4]'
            }`}
          >
            키오스크 주문 접수
            {counts.waiting_accept > 0 ? ` (${counts.waiting_accept})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pos')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              subTab === 'pos'
                ? 'bg-[#0B3AA4] text-white'
                : 'text-[#4B5E82] hover:text-[#0B3AA4]'
            }`}
          >
            카운터 직접 포스
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-5 rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-semibold text-[#B42318] flex items-center justify-between gap-3"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            aria-label="오류 닫기"
            className="text-[#B42318] hover:opacity-70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {subTab === 'queue' ? (
        <>
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            {(
              [
                { id: 'waiting_accept', label: '수락 대기', count: counts.waiting_accept, highlight: counts.waiting_accept > 0 },
                { id: 'accepted', label: '티켓 확인 대기', count: counts.accepted, highlight: false },
                { id: 'completed', label: '티켓 수령 완료', count: counts.completed, highlight: false },
                { id: 'cancelled', label: '취소됨', count: counts.cancelled, highlight: false },
              ] as const
            ).map((stat) => {
              const active = statusFilter === stat.id;
              return (
                <button
                  key={stat.id}
                  type="button"
                  onClick={() => setStatusFilter(stat.id)}
                  className={`text-left rounded-2xl p-4 sm:p-5 border transition-colors ${
                    active
                      ? 'bg-[#0B3AA4] border-[#0B3AA4] text-white'
                      : stat.highlight
                      ? 'bg-[#EFF4FF] border-[#8FB2FA] text-[#0F1D3A] hover:border-[#0B3AA4]'
                      : 'bg-white border-[#DCE5F5] text-[#0F1D3A] hover:border-[#0B3AA4]/50'
                  }`}
                >
                  <p
                    className={`text-xs font-semibold ${
                      active ? 'text-[#C8DCFF]' : 'text-[#5B6D91]'
                    }`}
                  >
                    {stat.label}
                  </p>
                  <p className="text-3xl font-extrabold tabular-nums mt-1.5 leading-none">
                    {stat.count}
                    <span className="text-sm font-semibold ml-1">건</span>
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F1D3A]">
              {statusFilter === 'all' ? '전체 주문' : getStatusLabel(statusFilter)} 목록
            </h2>
            {statusFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="text-xs font-semibold text-[#0B3AA4] hover:underline"
              >
                전체 보기
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-56 rounded-2xl bg-white border border-[#DCE5F5] animate-pulse" />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#DCE5F5] p-12 text-center">
              <ReceiptText className="w-8 h-8 mx-auto text-[#9EB2D6] mb-3" />
              <p className="text-base font-bold text-[#0F1D3A]">
                {statusFilter === 'waiting_accept'
                  ? '수락 대기 중인 키오스크 주문이 없습니다'
                  : '해당 상태의 주문이 없습니다'}
              </p>
              <p className="text-sm text-[#5B6D91] mt-1">
                손님용 키오스크에서 주문을 보내면 이 화면에 실시간으로 표시됩니다.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredOrders.map((order) => {
                const chosenTeam = selectedTeams[order.id] ?? 'team1';
                const isBusy = busyOrderId === order.id;

                return (
                  <article
                    key={order.id}
                    className={`rounded-2xl bg-white border p-5 flex flex-col justify-between ${
                      order.status === 'waiting_accept'
                        ? 'border-[#0B3AA4]'
                        : 'border-[#DCE5F5]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EBF0FA]">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#5B6D91]">
                            <span>
                              {order.source === 'kiosk'
                                ? '키오스크'
                                : order.source === 'counter'
                                ? '카운터 직접'
                                : '매점 직접'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatTimeKo(order.createdAt)}</span>
                          </div>
                          <h3 className="font-mono text-2xl font-extrabold text-[#0B3AA4] tabular-nums mt-0.5">
                            {formatOrderNumber(order.orderNumber)}
                          </h3>
                          {order.customerLabel && (
                            <p className="text-xs font-semibold text-[#33486E] mt-0.5">
                              {order.customerLabel}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-xs font-bold whitespace-nowrap ${
                            order.status === 'waiting_accept'
                              ? 'text-[#0B3AA4]'
                              : order.status === 'accepted'
                              ? 'text-[#1348CF]'
                              : order.status === 'completed'
                              ? 'text-[#16794C]'
                              : 'text-[#6B7DA0]'
                          }`}
                        >
                          {getStatusLabel(order.status)}
                        </span>
                      </div>

                      <ul className="py-3 space-y-2">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${order.id}_${item.menuId}_${idx}`}
                            className="flex items-center justify-between text-sm gap-2"
                          >
                            <span className="text-[#0F1D3A] font-medium truncate">
                              {item.name}{' '}
                              <span className="text-xs text-[#5B6D91]">
                                · {getZoneLabel(item.zone)}
                              </span>
                            </span>
                            <span className="font-bold text-[#0F1D3A] tabular-nums shrink-0">
                              x{item.qty}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-3 border-t border-[#EBF0FA] space-y-3">
                      <div className="flex items-baseline justify-between">
                        <span className="text-xs font-semibold text-[#5B6D91]">
                          받을 티켓
                        </span>
                        <span className="text-lg font-extrabold text-[#0B3AA4] tabular-nums">
                          {formatTickets(order.totalTickets)}
                        </span>
                      </div>

                      {order.status === 'waiting_accept' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAccept(order.id)}
                            className="flex-1 h-11 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] text-white text-sm font-bold transition-colors"
                          >
                            수락
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleCancel(order.id)}
                            className="px-4 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#FCE8E8] text-[#4B5E82] hover:text-[#B42318] text-sm font-semibold transition-colors"
                          >
                            취소
                          </button>
                        </div>
                      )}

                      {order.status === 'accepted' && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F7FC]">
                            {(['team1', 'team2'] as const).map((team) => (
                              <button
                                key={team}
                                type="button"
                                onClick={() =>
                                  setSelectedTeams((prev) => ({ ...prev, [order.id]: team }))
                                }
                                className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                                  chosenTeam === team
                                    ? 'bg-white text-[#0B3AA4] border border-[#BFD4FD]'
                                    : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                                }`}
                              >
                                {team === 'team1' ? '1팀 집계' : '2팀 집계'}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleConfirm(order)}
                              className="flex-1 h-11 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Check className="w-4 h-4" />
                              <span>티켓 받음 확인</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCancel(order.id)}
                              className="px-3.5 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#FCE8E8] text-[#4B5E82] hover:text-[#B42318] text-xs font-semibold transition-colors"
                            >
                              취소
                            </button>
                          </div>
                        </div>
                      )}

                      {order.status === 'completed' && (
                        <div className="flex items-center justify-between text-xs text-[#4B5E82] pt-1">
                          <span>
                            집계 팀:{' '}
                            <strong className="text-[#0B3AA4]">
                              {order.team === 'team1' ? '1팀' : order.team === 'team2' ? '2팀' : '미지정'}
                            </strong>
                          </span>
                          {order.hasConcession && (
                            <span className={order.concessionReady ? 'text-[#16794C] font-semibold' : 'text-[#9A6700] font-semibold'}>
                              매점 {order.concessionReady ? '전달 완료' : '준비 중'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Direct Counter POS Mode */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8" aria-label="카운터용 메뉴 포스">
            {counterMenus.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#DCE5F5] p-12 text-center">
                <p className="text-base font-bold text-[#0F1D3A]">카운터용 메뉴가 없습니다</p>
                <p className="text-sm text-[#5B6D91] mt-1">
                  관리자 모드 → 메뉴 관리에서 카운터용 메뉴를 추가해 주세요.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {counterMenus.map((menu) => (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={menu.soldOut}
                    onClick={() => setPosCart((prev) => upsertCartItem(prev, menu))}
                    className={`text-left rounded-2xl border p-4 sm:p-5 min-h-[136px] flex flex-col justify-between transition-colors ${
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
                      <h3 className="text-base font-bold text-[#0F1D3A] leading-snug">
                        {menu.name}
                      </h3>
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
              <h2 className="text-lg font-bold text-[#0F1D3A]">카운터 직접 결제</h2>
              {posCart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPosCart([])}
                  className="text-xs font-semibold text-[#5B6D91] hover:text-[#B42318]"
                >
                  비우기
                </button>
              )}
            </div>

            {posCart.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#6B7DA0]">
                카운터 메뉴를 눌러 주문 내역을 추가하세요.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF2F9] max-h-[280px] overflow-y-auto my-2">
                {posCart.map((entry) => (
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
                        onClick={() => setPosCart((prev) => updateCartItemQty(prev, entry.menu.id, -1))}
                        className="w-8 h-8 rounded-lg border border-[#DCE5F5] flex items-center justify-center hover:border-[#0B3AA4]"
                      >
                        {entry.qty === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">{entry.qty}</span>
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 증가`}
                        onClick={() => setPosCart((prev) => updateCartItemQty(prev, entry.menu.id, 1))}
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
                  {(['team1', 'team2'] as const).map((team) => (
                    <button
                      key={team}
                      type="button"
                      onClick={() => setPosTeam(team)}
                      className={`h-10 rounded-lg text-sm font-bold transition-colors ${
                        posTeam === team
                          ? 'bg-[#0B3AA4] text-white'
                          : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                      }`}
                    >
                      {team === 'team1' ? '1팀' : '2팀'}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                maxLength={40}
                value={posLabel}
                onChange={(e) => setPosLabel(e.target.value)}
                placeholder="손님 메모 (선택)"
                aria-label="손님 메모"
                className="w-full h-10 px-3 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm focus:outline-none focus:border-[#0B3AA4] focus:bg-white"
              />

              <div className="rounded-xl bg-[#F4F7FC] p-4 flex items-baseline justify-between">
                <span className="text-sm font-bold text-[#0F1D3A]">총 받을 티켓</span>
                <span className="text-2xl font-extrabold text-[#0B3AA4] tabular-nums">
                  {formatTickets(posTotals.totalTickets)}
                </span>
              </div>

              <button
                type="button"
                disabled={posCart.length === 0 || posSubmitting}
                onClick={() => void handleDirectPosSubmit()}
                className="w-full h-12 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] text-white text-sm font-bold transition-colors"
              >
                {posSubmitting
                  ? '처리 중...'
                  : `${posTeam === 'team1' ? '1팀' : '2팀'} 티켓 받음 · 완료`}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
