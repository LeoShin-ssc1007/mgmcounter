import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  LayoutGrid,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  Send,
  Store,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  BoothOrder,
  BoothStats,
  CartItem,
  MenuItem,
  OrderStatus,
  TableState,
  TeamId,
} from '../types';
import {
  buildEffectiveTableOccupancyMap,
  calculateCartTotals,
  calculateOrderHeadcountTotal,
  calculateTeamTicketTotals,
  checkTicketQuantityMatch,
  formatOrderNumber,
  formatTickets,
  formatTimeKo,
  getStatusLabel,
  getTableRecommendedCapacity,
  getTableStatusLabel,
  getZoneLabel,
  isTableOccupied,
  parseTableBadge,
  SEAT_NUMBERS,
  syncCartWithLiveMenus,
  updateCartItemQty,
  upsertCartItem,
  type SeatNumber,
} from '../utils/posLogic';

const EXTRA_VISITORS_STORAGE_KEY = 'mgm39_extra_visitors_v1';

interface CounterPosViewProps {
  menus: MenuItem[];
  orders: BoothOrder[];
  stats: BoothStats;
  tableStates: TableState[];
  loading: boolean;
  onAcceptOrder: (orderId: string) => Promise<void>;
  onConfirmTicket: (order: BoothOrder, team: TeamId, visitorCount: number) => Promise<void>;
  onSendToConcession: (orderId: string) => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onDirectSale: (cart: CartItem[], team: TeamId, customerLabel: string) => Promise<{ id: string; orderNumber: number }>;
  onClearTable: (tableNumber: SeatNumber) => Promise<void>;
  onSetTableOccupied: (tableNumber: SeatNumber, occupied: boolean) => Promise<void>;
}

export function CounterPosView({
  menus,
  orders,
  stats,
  tableStates,
  loading,
  onAcceptOrder,
  onConfirmTicket,
  onSendToConcession,
  onCancelOrder,
  onDirectSale,
  onClearTable,
  onSetTableOccupied,
}: CounterPosViewProps) {
  const [subTab, setSubTab] = useState<'queue' | 'pos'>('queue');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('waiting_accept');
  const [selectedTeams, setSelectedTeams] = useState<Record<string, TeamId>>({});
  const [checkedTicketsByOrder, setCheckedTicketsByOrder] = useState<Record<string, number>>({});
  const [visitorsByOrder, setVisitorsByOrder] = useState<Record<string, number>>({});
  const [extraVisitors, setExtraVisitors] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(EXTRA_VISITORS_STORAGE_KEY) ?? '0');
      return Number.isFinite(saved) && saved >= 0 ? Math.floor(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [selectedTableNum, setSelectedTableNum] = useState<SeatNumber | null>(null);
  const [tableBusy, setTableBusy] = useState(false);

  // Direct POS state
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [posTeam, setPosTeam] = useState<TeamId>('team1');
  const [posLabel, setPosLabel] = useState('');
  const [posSubmitting, setPosSubmitting] = useState(false);

  const counterMenus = useMemo(() => menus.filter((m) => m.zone === 'counter'), [menus]);
  const posTotals = useMemo(() => calculateCartTotals(posCart), [posCart]);
  const ticketSummary = useMemo(
    () => calculateTeamTicketTotals(stats.team1Tickets, stats.team2Tickets),
    [stats.team1Tickets, stats.team2Tickets]
  );
  const orderVisitorsTotal = useMemo(() => calculateOrderHeadcountTotal(orders), [orders]);
  const totalVisitors = orderVisitorsTotal + extraVisitors;
  const pendingSendCount = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'completed' && o.hasConcession && !o.sentToConcession
      ).length,
    [orders]
  );

  const tableMap = useMemo(
    () => buildEffectiveTableOccupancyMap(tableStates, orders),
    [tableStates, orders]
  );
  const occupiedTableCount = useMemo(
    () => SEAT_NUMBERS.filter((num) => isTableOccupied(tableMap, num)).length,
    [tableMap]
  );
  const emptyTableCount = SEAT_NUMBERS.length - occupiedTableCount;

  const handleClearTable = async (num: SeatNumber) => {
    setTableBusy(true);
    setActionError('');
    try {
      await onClearTable(num);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '테이블 비우기 중 오류가 발생했습니다.');
    } finally {
      setTableBusy(false);
    }
  };

  const handleOccupyTable = async (num: SeatNumber) => {
    setTableBusy(true);
    setActionError('');
    try {
      await onSetTableOccupied(num, true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '테이블 상태 변경 중 오류가 발생했습니다.');
    } finally {
      setTableBusy(false);
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(EXTRA_VISITORS_STORAGE_KEY, String(extraVisitors));
    } catch {
      // ignore storage errors
    }
  }, [extraVisitors]);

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
    const received = checkedTicketsByOrder[order.id] ?? order.totalTickets;
    const check = checkTicketQuantityMatch(order.totalTickets, received);
    if (!check.matched) {
      setActionError(
        `티켓 수량이 일치하지 않습니다. (주문 ${order.totalTickets}장 / 확인 ${received}장)`
      );
      return;
    }
    const visitorCount = visitorsByOrder[order.id] ?? 1;
    setBusyOrderId(order.id);
    setActionError('');
    try {
      await onConfirmTicket(order, team, visitorCount);
      if (order.hasConcession) {
        setStatusFilter('completed');
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '티켓 수령 확인 중 오류가 발생했습니다.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSendConcession = async (orderId: string) => {
    setBusyOrderId(orderId);
    setActionError('');
    try {
      await onSendToConcession(orderId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : '매점 전송 중 오류가 발생했습니다.');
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
          {/* Live Ticket Tally & Headcount Check Bar */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-5">
            <div className="rounded-2xl bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#DCE6F7]">받은 티켓 자동 집계</p>
                <p
                  data-testid="counter-total-tickets"
                  className="text-3xl font-extrabold tabular-nums mt-1 leading-none"
                >
                  {ticketSummary.grandTotal.toLocaleString('ko-KR')}장
                </p>
                <p className="text-xs font-semibold text-[#C8DCFF] mt-1.5 tabular-nums">
                  1팀 {formatTickets(ticketSummary.team1)} · 2팀 {formatTickets(ticketSummary.team2)}
                </p>
              </div>
              {pendingSendCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('completed')}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#0038A8] text-xs font-extrabold whitespace-nowrap shadow-sm hover:bg-[#EFF4FF]"
                >
                  매점 전송 대기 {pendingSendCount}건
                </button>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-[#DCE5F5] p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#5B6D91] inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#0038A8]" />
                  체크된 인원수
                </p>
                <p
                  data-testid="counter-total-visitors"
                  className="text-3xl font-extrabold text-[#0038A8] tabular-nums mt-1 leading-none"
                >
                  {totalVisitors.toLocaleString('ko-KR')}명
                </p>
                <p className="text-xs font-semibold text-[#6B7DA0] mt-1.5 tabular-nums">
                  주문 체크 {orderVisitorsTotal}명 · 추가 {extraVisitors}명
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={extraVisitors === 0}
                  aria-label="추가 인원 1명 빼기"
                  onClick={() => setExtraVisitors((n) => Math.max(0, n - 1))}
                  className="w-9 h-9 rounded-xl border border-[#DCE5F5] bg-[#F8FAFE] hover:border-[#0038A8] text-[#002060] disabled:opacity-40 flex items-center justify-center font-bold"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="추가 인원 1명 체크"
                  onClick={() => setExtraVisitors((n) => n + 1)}
                  className="h-9 px-3 rounded-xl bg-[#0038A8] hover:bg-[#002060] text-white text-xs font-extrabold whitespace-nowrap"
                >
                  +1명
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Table Status & Clear Panel (matching booth seating chart) */}
          <section
            aria-label="테이블 현황 및 비우기 관리"
            className="rounded-2xl bg-white border border-[#DCE5F5] p-4 sm:p-5 mb-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-[#0038A8]" />
                <h2 className="text-sm sm:text-base font-extrabold text-[#0F1D3A]">
                  테이블 현황 관리
                </h2>
              </div>
              <div className="flex items-center gap-3 text-xs font-extrabold tabular-nums">
                <span className="text-[#0038A8]">사용 중 {occupiedTableCount}개</span>
                <span className="text-[#16794C]">빈 테이블 {emptyTableCount}개</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Staggered Floor Plan matching hand-drawn layout */}
              <div className="md:col-span-7 relative rounded-2xl bg-[#F3F6FC] border border-[#DCE6F7] p-3">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 bottom-3 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[#CBD9F2]"
                />
                {(() => {
                  const renderCounterTableBtn = (num: SeatNumber) => {
                    const state = tableMap.get(num);
                    const occupied = isTableOccupied(tableMap, num);
                    const active = selectedTableNum === num;
                    const capacity = getTableRecommendedCapacity(num);
                    const guestCount = occupied ? Math.max(0, Math.floor(state?.guestCount ?? 0)) : 0;
                    const visibleIcons = guestCount > 6 ? 5 : guestCount;
                    const overflow = guestCount - visibleIcons;

                    return (
                      <button
                        key={num}
                        type="button"
                        data-testid={`counter-table-${num}`}
                        onClick={() => setSelectedTableNum(num)}
                        aria-pressed={active}
                        className={`relative w-full min-h-[66px] sm:min-h-[70px] rounded-xl border-2 flex items-center justify-between px-3 py-2 transition-all ${
                          occupied
                            ? 'bg-[#3182F6] border-[#1B64DA] text-white shadow-sm'
                            : 'bg-white border-[#E5E8EB] hover:border-[#3182F6] text-[#191F28]'
                        } ${active ? 'ring-4 ring-[#3182F6]/25 scale-[1.01]' : ''}`}
                      >
                        <span className="flex flex-col items-start leading-tight">
                          <span className="flex items-baseline gap-0.5">
                            <span className="text-xl font-black leading-none tabular-nums">
                              {num}
                            </span>
                            <span
                              className={`text-[10px] font-extrabold ${
                                occupied ? 'text-[#DBEAFE]' : 'text-[#6B7684]'
                              }`}
                            >
                              번
                            </span>
                          </span>
                          <span
                            className={`text-[10px] font-bold mt-0.5 ${
                              occupied ? 'text-[#DBEAFE]' : 'text-[#8B95A1]'
                            }`}
                          >
                            {capacity.label}
                          </span>
                        </span>
                        <span className="text-right leading-tight flex flex-col items-end">
                          <span
                            className={`block text-[11px] font-extrabold ${
                              occupied ? 'text-white' : 'text-[#059669]'
                            }`}
                          >
                            {getTableStatusLabel(state)}
                          </span>
                          {occupied && guestCount > 0 ? (
                            <span
                              data-testid={`counter-table-${num}-guests`}
                              className="inline-flex items-center gap-0.5 mt-0.5 text-[#EFF6FF]"
                              aria-label={`${guestCount}명`}
                            >
                              <span className="inline-flex items-center -space-x-0.5">
                                {Array.from({ length: visibleIcons }).map((_, idx) => (
                                  <User key={idx} className="w-3 h-3 stroke-[2.5]" />
                                ))}
                              </span>
                              {overflow > 0 && (
                                <span className="text-[9px] font-black tabular-nums">
                                  +{overflow}
                                </span>
                              )}
                              <span className="text-[10px] font-extrabold tabular-nums ml-0.5">
                                {guestCount}명
                              </span>
                            </span>
                          ) : (
                            occupied &&
                            state &&
                            state.orderNumber > 0 && (
                              <span className="block text-[10px] font-bold text-[#DBEAFE] tabular-nums mt-0.5">
                                {formatOrderNumber(state.orderNumber)}
                              </span>
                            )
                          )}
                        </span>
                      </button>
                    );
                  };

                  return (
                    <div className="relative grid grid-cols-2 gap-x-5 sm:gap-x-7">
                      <div className="flex flex-col justify-between gap-2.5">
                        {renderCounterTableBtn(3)}
                        {renderCounterTableBtn(2)}
                        {renderCounterTableBtn(1)}
                      </div>
                      <div className="flex flex-col justify-between gap-2.5 pt-6">
                        {renderCounterTableBtn(5)}
                        {renderCounterTableBtn(4)}
                        <div className="w-full min-h-[66px] sm:min-h-[70px] rounded-xl bg-[#191F28] text-white border-2 border-[#191F28] flex items-center justify-center gap-1.5">
                          <Store className="w-4 h-4 text-[#60A5FA]" />
                          <span className="text-sm font-extrabold">카운터</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Selected table action box */}
              <div className="md:col-span-5 rounded-2xl bg-[#F9FAFB] border border-[#E5E8EB] p-4 flex flex-col justify-center min-h-[172px]">
                {selectedTableNum === null ? (
                  <div className="text-center space-y-1">
                    <p className="text-sm font-extrabold text-[#191F28]">
                      테이블을 눌러 상태를 변경하세요
                    </p>
                    <p className="text-xs font-semibold text-[#6B7684]">
                      사용 중인 테이블을 누른 뒤 <strong className="text-[#3182F6]">비우기</strong>를 누르면 빈 테이블로 바뀝니다.
                    </p>
                  </div>
                ) : (() => {
                  const selectedState = tableMap.get(selectedTableNum);
                  const occupied = isTableOccupied(tableMap, selectedTableNum);
                  const capacity = getTableRecommendedCapacity(selectedTableNum);
                  const guestCount = occupied ? Math.max(0, Math.floor(selectedState?.guestCount ?? 0)) : 0;
                  const visibleIcons = guestCount > 6 ? 5 : guestCount;
                  const overflow = guestCount - visibleIcons;
                  return (
                    <div className="space-y-3" data-testid="counter-table-detail">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <p className="text-lg font-black text-[#191F28] leading-none">
                              {selectedTableNum}번 테이블
                            </p>
                            <span className="text-xs font-bold text-[#6B7684]">
                              {capacity.label}
                            </span>
                          </div>
                          <p
                            data-testid="counter-table-status"
                            className={`text-xs font-extrabold mt-1.5 ${
                              occupied ? 'text-[#3182F6]' : 'text-[#059669]'
                            }`}
                          >
                            {occupied
                              ? selectedState && selectedState.orderNumber > 0
                                ? `사용 중 (${formatOrderNumber(selectedState.orderNumber)})`
                                : '사용 중 (수동 표시)'
                              : '빈 테이블'}
                          </p>
                          {occupied && guestCount > 0 && (
                            <div
                              data-testid="counter-table-detail-guests"
                              className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 text-[#1B64DA]"
                            >
                              <span className="inline-flex items-center -space-x-0.5">
                                {Array.from({ length: visibleIcons }).map((_, idx) => (
                                  <User key={idx} className="w-3.5 h-3.5 stroke-[2.5]" />
                                ))}
                              </span>
                              {overflow > 0 && (
                                <span className="text-[11px] font-black tabular-nums">
                                  +{overflow}
                                </span>
                              )}
                              <span className="text-xs font-extrabold tabular-nums ml-0.5">
                                {guestCount}명
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedTableNum(null)}
                          aria-label="선택 닫기"
                          className="p-1.5 rounded-lg text-[#6B7684] hover:bg-[#E5E8EB]/60 hover:text-[#191F28]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {occupied ? (
                        <button
                          type="button"
                          disabled={tableBusy}
                          onClick={() => void handleClearTable(selectedTableNum)}
                          className="w-full h-11 rounded-xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>{tableBusy ? '처리 중...' : '비우기'}</span>
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="rounded-xl bg-[#EFF8F3] border border-[#B7DFC7] px-3 py-2 text-center text-xs font-extrabold text-[#16794C]">
                            현재 빈 테이블입니다 · 키오스크 선택 가능
                          </div>
                          <button
                            type="button"
                            disabled={tableBusy}
                            onClick={() => void handleOccupyTable(selectedTableNum)}
                            className="w-full h-10 rounded-xl bg-white hover:bg-[#EFF4FF] border border-[#BFD4FD] text-[#0038A8] text-xs font-extrabold transition-colors"
                          >
                            {tableBusy ? '처리 중...' : '사용 중으로 표시'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          </section>

          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            {(
              [
                { id: 'waiting_accept', label: '수락 대기', count: counts.waiting_accept, highlight: counts.waiting_accept > 0 },
                { id: 'accepted', label: '티켓 확인 대기', count: counts.accepted, highlight: false },
                { id: 'completed', label: '티켓 수령 완료', count: counts.completed, highlight: pendingSendCount > 0 },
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
                        <div className="min-w-0">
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

                      {order.status === 'accepted' && (() => {
                        const receivedCount = checkedTicketsByOrder[order.id] ?? order.totalTickets;
                        const match = checkTicketQuantityMatch(order.totalTickets, receivedCount);
                        const visitorCount = visitorsByOrder[order.id] ?? 1;

                        return (
                          <div className="space-y-2.5">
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

                            {/* Ticket Quantity Auto-Check */}
                            <div
                              className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                                match.matched
                                  ? 'bg-[#EFF8F3] border-[#B7DFC7]'
                                  : 'bg-[#FDF2F2] border-[#F5C6C6]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p
                                  className={`text-[11px] font-extrabold ${
                                    match.matched ? 'text-[#16794C]' : 'text-[#B42318]'
                                  }`}
                                >
                                  {match.matched
                                    ? `자동 확인: ${order.totalTickets}장 일치`
                                    : `수량 불일치 (${match.diff > 0 ? `+${match.diff}` : match.diff}장)`}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`${formatOrderNumber(order.orderNumber)} 받은 티켓 감소`}
                                  onClick={() =>
                                    setCheckedTicketsByOrder((prev) => ({
                                      ...prev,
                                      [order.id]: Math.max(0, receivedCount - 1),
                                    }))
                                  }
                                  className="w-7 h-7 rounded-lg bg-white border border-[#DCE5F5] flex items-center justify-center text-[#0F1D3A]"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-9 text-center text-xs font-extrabold tabular-nums text-[#0F1D3A]">
                                  {receivedCount}장
                                </span>
                                <button
                                  type="button"
                                  aria-label={`${formatOrderNumber(order.orderNumber)} 받은 티켓 증가`}
                                  onClick={() =>
                                    setCheckedTicketsByOrder((prev) => ({
                                      ...prev,
                                      [order.id]: Math.min(1000, receivedCount + 1),
                                    }))
                                  }
                                  className="w-7 h-7 rounded-lg bg-white border border-[#DCE5F5] flex items-center justify-center text-[#0F1D3A]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                {!match.matched && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCheckedTicketsByOrder((prev) => ({
                                        ...prev,
                                        [order.id]: order.totalTickets,
                                      }))
                                    }
                                    className="px-2 h-7 rounded-lg bg-[#0038A8] text-white text-[10px] font-extrabold whitespace-nowrap"
                                  >
                                    자동맞춤
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Per-order Visitor Headcount Check */}
                            <div className="rounded-xl bg-[#F4F7FC] px-3 py-2 flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#33486E] inline-flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#0038A8]" />
                                인원수 체크
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  aria-label={`${formatOrderNumber(order.orderNumber)} 인원수 감소`}
                                  onClick={() =>
                                    setVisitorsByOrder((prev) => ({
                                      ...prev,
                                      [order.id]: Math.max(1, visitorCount - 1),
                                    }))
                                  }
                                  className="w-7 h-7 rounded-lg bg-white border border-[#DCE5F5] flex items-center justify-center text-[#0F1D3A]"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-10 text-center text-xs font-extrabold tabular-nums text-[#0038A8]">
                                  {visitorCount}명
                                </span>
                                <button
                                  type="button"
                                  aria-label={`${formatOrderNumber(order.orderNumber)} 인원수 증가`}
                                  onClick={() =>
                                    setVisitorsByOrder((prev) => ({
                                      ...prev,
                                      [order.id]: Math.min(50, visitorCount + 1),
                                    }))
                                  }
                                  className="w-7 h-7 rounded-lg bg-white border border-[#DCE5F5] flex items-center justify-center text-[#0F1D3A]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy || !match.matched}
                                onClick={() => void handleConfirm(order)}
                                className="flex-1 h-11 rounded-xl bg-[#3182F6] hover:bg-[#1B64DA] disabled:bg-[#B0D0FF] disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <Check className="w-4 h-4" />
                                <span>티켓 받음 · 결제 완료</span>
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
                        );
                      })()}

                      {order.status === 'completed' && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E82]">
                            <span>
                              집계 팀:{' '}
                              <strong className="text-[#0B3AA4]">
                                {order.team === 'team1' ? '1팀' : order.team === 'team2' ? '2팀' : '미지정'}
                              </strong>
                              {(order.visitorCount ?? 0) > 0 && (
                                <span className="ml-2 tabular-nums">
                                  · 인원 <strong className="text-[#0F1D3A]">{order.visitorCount}명</strong>
                                </span>
                              )}
                            </span>
                            {order.hasConcession && order.sentToConcession && (
                              <span className={order.concessionReady ? 'text-[#16794C] font-semibold' : 'text-[#0038A8] font-semibold'}>
                                매점 {order.concessionReady ? '전달 완료' : '전송 완료 · 준비 중'}
                              </span>
                            )}
                          </div>

                          {order.hasConcession && !order.sentToConcession && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSendConcession(order.id)}
                              className="w-full h-11 rounded-xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Send className="w-4 h-4" />
                              <span>매점으로 전송</span>
                            </button>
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
