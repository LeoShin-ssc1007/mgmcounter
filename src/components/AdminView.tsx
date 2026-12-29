import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, BarChart3, GripVertical, Lock, Pencil, Plus, RotateCcw, Trash2, Trophy, UtensilsCrossed, X } from 'lucide-react';
import type { BoothOrder, BoothStats, MenuInput, MenuItem, MenuZone, TeamId, TicketLog } from '../types';
import {
  calculateFinalSettlement,
  calculateTeamTicketTotals,
  FIELD_LIMITS,
  formatOrderNumber,
  formatTickets,
  formatTimeKo,
  getStatusLabel,
  getZoneLabel,
  type MenuSortMode,
  reorderMenus,
  sortMenus,
  validateMenuInput,
} from '../utils/posLogic';

interface AdminViewProps {
  stats: BoothStats;
  menus: MenuItem[];
  orders: BoothOrder[];
  logs: TicketLog[];
  onLockAdmin: () => void;
  onAdjustTickets: (team: TeamId, delta: number, reason?: string) => Promise<void>;
  onResetTickets: (target: TeamId | 'all') => Promise<void>;
  onCreateMenu: (input: MenuInput, sortOrder: number) => Promise<string>;
  onUpdateMenu: (menuId: string, input: MenuInput) => Promise<void>;
  onToggleSoldOut: (menuId: string, soldOut: boolean) => Promise<void>;
  onDeleteMenu: (menuId: string) => Promise<void>;
  onSaveMenuOrders: (items: Array<{ id: string; sortOrder: number }>) => Promise<void>;
  onApplyMgmPreset: (existingConcessionIds: string[]) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onClearOrders: (orderIds: string[]) => Promise<void>;
}

const EMPTY_FORM: MenuInput = {
  name: '',
  zone: 'counter',
  price: 0,
  ticketCount: 1,
  category: '게임',
  description: '',
  soldOut: false,
};

export function AdminView({
  stats,
  menus,
  orders,
  logs,
  onLockAdmin,
  onAdjustTickets,
  onResetTickets,
  onCreateMenu,
  onUpdateMenu,
  onToggleSoldOut,
  onDeleteMenu,
  onSaveMenuOrders,
  onApplyMgmPreset,
  onDeleteOrder,
  onClearOrders,
}: AdminViewProps) {
  const [adminTab, setAdminTab] = useState<'tickets' | 'menus' | 'orders'>('tickets');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState<TeamId | 'all' | null>(null);

  // Menu manager state
  const [menuZoneTab, setMenuZoneTab] = useState<MenuZone>('counter');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MenuInput>({ ...EMPTY_FORM, zone: 'counter', category: '게임' });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<MenuSortMode>('custom');
  const [draggedMenuId, setDraggedMenuId] = useState<string | null>(null);
  const [dragOverMenuId, setDragOverMenuId] = useState<string | null>(null);
  const [confirmApplyPreset, setConfirmApplyPreset] = useState(false);

  // Order history filter & delete/reset state
  const [orderFilter, setOrderFilter] = useState<'all' | 'team1' | 'team2' | 'kiosk' | 'concession'>('all');
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [confirmClearConcessionOrders, setConfirmClearConcessionOrders] = useState(false);

  // Final settlement modal (ONLY shown when user explicitly clicks 최종 결산하기)
  const [settlementOpen, setSettlementOpen] = useState(false);

  const finalSettlement = useMemo(
    () => (settlementOpen ? calculateFinalSettlement(orders, stats) : null),
    [settlementOpen, orders, stats]
  );

  const totals = useMemo(
    () => calculateTeamTicketTotals(stats.team1Tickets, stats.team2Tickets),
    [stats.team1Tickets, stats.team2Tickets]
  );

  const zoneMenus = useMemo(
    () => menus.filter((m) => m.zone === menuZoneTab),
    [menus, menuZoneTab]
  );

  const displayedMenus = useMemo(
    () => sortMenus(zoneMenus, sortMode),
    [zoneMenus, sortMode]
  );

  const completedOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'completed').length,
    [orders]
  );

  const concessionOrders = useMemo(
    () => orders.filter((o) => o.hasConcession || o.source === 'concession'),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === 'team1') return o.team === 'team1';
      if (orderFilter === 'team2') return o.team === 'team2';
      if (orderFilter === 'kiosk') return o.source === 'kiosk';
      if (orderFilter === 'concession') return o.hasConcession || o.source === 'concession';
      return true;
    });
  }, [orders, orderFilter]);

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    setError('');
    window.setTimeout(() => setFeedback(''), 2600);
  };

  const handleAdjust = async (team: TeamId, delta: number) => {
    setBusy(true);
    setError('');
    try {
      await onAdjustTickets(team, delta);
    } catch (err) {
      setError(err instanceof Error ? err.message : '티켓 집계 변경에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!confirmReset) return;
    setBusy(true);
    setError('');
    try {
      await onResetTickets(confirmReset);
      setConfirmReset(null);
      flashFeedback('티켓 집계가 초기화되었습니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '초기화에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const startEditMenu = (item: MenuItem) => {
    setEditingId(item.id);
    setMenuZoneTab(item.zone);
    setForm({
      name: item.name,
      zone: item.zone,
      price: item.price,
      ticketCount: item.ticketCount,
      category: item.category,
      description: item.description,
      soldOut: item.soldOut,
    });
    setError('');
  };

  const resetForm = (zone: MenuZone = menuZoneTab) => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      zone,
      category: zone === 'counter' ? '게임' : '음료',
    });
  };

  const handleSwitchMenuZone = (zone: MenuZone) => {
    setMenuZoneTab(zone);
    if (!editingId) {
      setForm((prev) => ({
        ...prev,
        zone,
        category: zone === 'counter' ? '게임' : '음료',
      }));
    }
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateMenuInput(form);
    if (!check.valid) {
      setError(check.error ?? '입력값을 확인해 주세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editingId) {
        await onUpdateMenu(editingId, form);
        flashFeedback(`'${form.name.trim()}' 메뉴가 수정되었습니다.`);
      } else {
        const nextOrder = menus.filter((m) => m.zone === form.zone).length + 1;
        await onCreateMenu(form, nextOrder);
        flashFeedback(`'${form.name.trim()}' 메뉴가 추가되었습니다.`);
      }
      resetForm(form.zone);
      setMenuZoneTab(form.zone);
    } catch (err) {
      setError(err instanceof Error ? err.message : '메뉴 저장에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item: MenuItem) => {
    setBusy(true);
    setError('');
    try {
      await onDeleteMenu(item.id);
      if (editingId === item.id) resetForm(item.zone);
      setConfirmDeleteId(null);
      flashFeedback(`'${item.name}' 메뉴가 삭제되었습니다. 모든 기기에 반영됩니다.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '메뉴 삭제에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const persistMenuOrderList = async (ordered: MenuItem[], message: string) => {
    if (ordered.length === 0) return;
    setBusy(true);
    setError('');
    try {
      await onSaveMenuOrders(ordered.map((item, idx) => ({ id: item.id, sortOrder: idx + 1 })));
      setSortMode('custom');
      flashFeedback(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : '메뉴 순서 저장에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveMenu = async (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || toIndex < 0 || toIndex >= displayedMenus.length) return;
    const reordered = reorderMenus(displayedMenus, fromIndex, toIndex);
    await persistMenuOrderList(reordered, '메뉴 순서가 변경되어 모든 기기에 반영됩니다.');
  };

  const handleApplyCurrentSort = async () => {
    await persistMenuOrderList(
      displayedMenus,
      '현재 정렬 순서가 저장되어 모든 기기에 반영됩니다.'
    );
  };

  const handleDropOnRow = async (targetId: string) => {
    const sourceId = draggedMenuId;
    setDraggedMenuId(null);
    setDragOverMenuId(null);
    if (!sourceId || sourceId === targetId) return;
    const fromIndex = displayedMenus.findIndex((m) => m.id === sourceId);
    const toIndex = displayedMenus.findIndex((m) => m.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;
    const reordered = reorderMenus(displayedMenus, fromIndex, toIndex);
    await persistMenuOrderList(reordered, '메뉴 순서가 변경되어 모든 기기에 반영됩니다.');
  };

  const handleConfirmApplyMgmPreset = async () => {
    setBusy(true);
    setError('');
    try {
      const existingConcessionIds = menus
        .filter((m) => m.zone === 'concession')
        .map((m) => m.id);
      await onApplyMgmPreset(existingConcessionIds);
      setSortMode('custom');
      setEditingId(null);
      setConfirmApplyPreset(false);
      flashFeedback('MGM 3-9 매점 메뉴 17종이 등록되었습니다. 모든 기기에 반영됩니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'MGM 3-9 메뉴 불러오기에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOrderRow = async (order: BoothOrder) => {
    setBusy(true);
    setError('');
    try {
      await onDeleteOrder(order.id);
      setConfirmDeleteOrderId(null);
      flashFeedback(`주문 ${formatOrderNumber(order.orderNumber)} 내역이 삭제되었습니다.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '주문 삭제에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearConcessionHistory = async () => {
    setBusy(true);
    setError('');
    try {
      await onClearOrders(concessionOrders.map((o) => o.id));
      setConfirmClearConcessionOrders(false);
      flashFeedback('매점 주문 내역이 초기화되었습니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '매점 주문 내역 초기화에 실패했습니다.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Admin Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DCE5F5] mb-6">
        <div>
          <p className="text-xs font-semibold text-[#0B3AA4] mb-1">MGM 3-9 운영 관리</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F1D3A]">
            관리자 모드
          </h1>
          <p className="text-sm text-[#4B5E82] mt-1">
            1팀·2팀 받은 티켓 집계 및 카운터·매점 포스 메뉴를 통합 관리합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-white border border-[#DCE5F5] rounded-xl">
            {(
              [
                { id: 'tickets', label: '티켓 집계' },
                { id: 'menus', label: '메뉴 관리' },
                { id: 'orders', label: '주문 내역' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAdminTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  adminTab === tab.id
                    ? 'bg-[#0B3AA4] text-white'
                    : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSettlementOpen(true)}
            data-testid="open-final-settlement-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3182F6] hover:bg-[#1B64DA] text-white text-sm font-bold whitespace-nowrap shadow-[0_4px_12px_rgba(49,130,246,0.22)] transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            <span>최종 결산하기</span>
          </button>
          <button
            type="button"
            onClick={onLockAdmin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#DCE5F5] hover:border-[#0B3AA4] text-xs font-semibold text-[#33486E] whitespace-nowrap transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            잠금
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
      {feedback && (
        <div className="mb-5 rounded-xl bg-[#EFF4FF] border border-[#BFD4FD] px-4 py-3 text-sm font-semibold text-[#0B3AA4]">
          {feedback}
        </div>
      )}

      {adminTab === 'tickets' && (
        <div className="space-y-6">
          {/* Grand Total Hero Card */}
          <section className="rounded-2xl bg-gradient-to-r from-[#0B3AA4] to-[#082A78] text-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#C8DCFF]">받은 티켓 총합계 (1팀 + 2팀)</p>
                <p
                  data-testid="grand-total-tickets"
                  className="text-5xl sm:text-6xl font-extrabold tabular-nums tracking-tight mt-2 leading-none"
                >
                  {totals.grandTotal.toLocaleString('ko-KR')}
                  <span className="text-xl sm:text-2xl font-bold ml-1 text-[#DCE8FF]">장</span>
                </p>
              </div>
              <div className="flex items-center gap-6 text-sm text-[#DCE8FF]">
                <div>
                  <p className="text-xs text-[#BFD4FD]">완료 주문</p>
                  <p className="text-xl font-bold text-white tabular-nums mt-0.5">
                    {completedOrdersCount}건
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmReset('all')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  전체 초기화
                </button>
              </div>
            </div>

            {/* Clean two-tone blue ratio bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs text-[#DCE8FF] mb-1.5 tabular-nums">
                <span>1팀 {totals.team1Percent}% ({formatTickets(totals.team1)})</span>
                <span>2팀 {totals.team2Percent}% ({formatTickets(totals.team2)})</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden flex">
                <div
                  className="h-full bg-white transition-all duration-300"
                  style={{ width: `${totals.team1Percent}%` }}
                />
                <div
                  className="h-full bg-[#6FA0FF] transition-all duration-300"
                  style={{ width: `${totals.team2Percent}%` }}
                />
              </div>
            </div>
          </section>

          {/* Team 1 & Team 2 Separate Tally Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(
              [
                { id: 'team1' as const, label: '1팀 받은 티켓', value: totals.team1 },
                { id: 'team2' as const, label: '2팀 받은 티켓', value: totals.team2 },
              ] as const
            ).map((teamCard) => (
              <section
                key={teamCard.id}
                className="rounded-2xl bg-white border border-[#DCE5F5] p-6 sm:p-7"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-extrabold text-[#0F1D3A]">{teamCard.label}</h2>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(teamCard.id)}
                    className="text-xs font-semibold text-[#6B7DA0] hover:text-[#B42318] transition-colors"
                  >
                    초기화
                  </button>
                </div>

                <p
                  data-testid={`${teamCard.id}-tickets`}
                  className="text-5xl font-extrabold text-[#0B3AA4] tabular-nums leading-none mb-6"
                >
                  {teamCard.value.toLocaleString('ko-KR')}
                  <span className="text-lg font-bold text-[#4B5E82] ml-1">장</span>
                </p>

                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    disabled={busy || teamCard.value === 0}
                    onClick={() => void handleAdjust(teamCard.id, -1)}
                    aria-label={`${teamCard.id === 'team1' ? '1팀' : '2팀'} 티켓 1장 빼기`}
                    className="h-12 rounded-xl border border-[#DCE5F5] bg-[#F8FAFE] hover:bg-[#FCE8E8] hover:border-[#F5C6C6] hover:text-[#B42318] disabled:opacity-45 text-sm font-bold text-[#33486E] tabular-nums transition-colors"
                  >
                    -1장
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAdjust(teamCard.id, 1)}
                    aria-label={`${teamCard.id === 'team1' ? '1팀' : '2팀'} 티켓 1장 추가`}
                    className="h-12 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] text-white text-sm font-bold tabular-nums transition-colors"
                  >
                    +1장
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAdjust(teamCard.id, 5)}
                    aria-label={`${teamCard.id === 'team1' ? '1팀' : '2팀'} 티켓 5장 추가`}
                    className="h-12 rounded-xl bg-[#EFF4FF] hover:bg-[#DCE7FE] text-[#0B3AA4] text-sm font-bold tabular-nums transition-colors"
                  >
                    +5장
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAdjust(teamCard.id, 10)}
                    aria-label={`${teamCard.id === 'team1' ? '1팀' : '2팀'} 티켓 10장 추가`}
                    className="h-12 rounded-xl bg-[#EFF4FF] hover:bg-[#DCE7FE] text-[#0B3AA4] text-sm font-bold tabular-nums transition-colors"
                  >
                    +10장
                  </button>
                </div>
              </section>
            ))}
          </div>

          {/* Ticket Tally Log */}
          <section className="rounded-2xl bg-white border border-[#DCE5F5] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E6ECF7] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0F1D3A]">최근 티켓 집계 기록</h2>
              <span className="text-xs text-[#5B6D91] tabular-nums">{logs.length}건</span>
            </div>
            {logs.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#6B7DA0]">
                아직 기록된 티켓 집계 내역이 없습니다.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EBF0FA] bg-[#F8FAFE] text-xs font-semibold text-[#5B6D91]">
                      <th className="py-3 px-6">시각</th>
                      <th className="py-3 px-4">구분</th>
                      <th className="py-3 px-4">내용</th>
                      <th className="py-3 px-6 text-right">변동</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F9] text-sm">
                    {logs.slice(0, 25).map((log) => (
                      <tr key={log.id} className="hover:bg-[#F8FAFE]">
                        <td className="py-3 px-6 text-[#5B6D91] tabular-nums whitespace-nowrap">
                          {formatTimeKo(log.createdAt)}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#0B3AA4] whitespace-nowrap">
                          {log.team === 'team1' ? '1팀' : '2팀'}
                        </td>
                        <td className="py-3 px-4 text-[#0F1D3A]">{log.reason}</td>
                        <td
                          className={`py-3 px-6 text-right font-bold tabular-nums whitespace-nowrap ${
                            log.delta >= 0 ? 'text-[#0B3AA4]' : 'text-[#B42318]'
                          }`}
                        >
                          {log.delta > 0 ? `+${log.delta}` : log.delta}장
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {adminTab === 'menus' && (
        <div className="space-y-4">
          <p className="text-xs font-medium text-[#4B5E82] bg-white border border-[#DCE5F5] rounded-xl px-4 py-2.5">
            저장한 메뉴 추가·수정·품절·삭제 내용은 연결된 모든 기기(손님용 키오스크 · 카운터 · 매점 포스)에 즉시 반영되고 자동 저장됩니다.
          </p>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Menu List by Zone */}
          <section className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-white border border-[#DCE5F5] rounded-xl">
                {(['counter', 'concession'] as const).map((zone) => {
                  const count = menus.filter((m) => m.zone === zone).length;
                  return (
                    <button
                      key={zone}
                      type="button"
                      onClick={() => handleSwitchMenuZone(zone)}
                      className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors ${
                        menuZoneTab === zone
                          ? 'bg-[#0B3AA4] text-white'
                          : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                      }`}
                    >
                      {getZoneLabel(zone)} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {menuZoneTab === 'concession' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmApplyPreset(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFF4FF] hover:bg-[#DCE7FE] text-xs font-bold text-[#0B3AA4] transition-colors whitespace-nowrap"
                  >
                    MGM 3-9 메뉴 불러오기
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resetForm(menuZoneTab)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCE5F5] hover:border-[#0B3AA4] text-xs font-bold text-[#0B3AA4] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />새 메뉴 입력
                </button>
              </div>
            </div>

            {zoneMenus.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-[#DCE5F5] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-xs font-semibold text-[#5B6D91] mr-1.5">정렬</span>
                  {(
                    [
                      { id: 'custom', label: '직접 순서' },
                      { id: 'name_asc', label: '이름순' },
                      { id: 'name_desc', label: '이름 역순' },
                      { id: 'tickets_asc', label: '티켓 적은순' },
                      { id: 'tickets_desc', label: '티켓 많은순' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortMode(opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                        sortMode === opt.id
                          ? 'bg-[#0B3AA4] text-white'
                          : 'bg-[#F4F7FC] text-[#4B5E82] hover:bg-[#E7EFFC] hover:text-[#0B3AA4]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {sortMode !== 'custom' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleApplyCurrentSort()}
                    className="px-3 py-1.5 rounded-lg bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] text-white text-xs font-bold whitespace-nowrap transition-colors"
                  >
                    현재 정렬 저장
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl bg-white border border-[#DCE5F5] overflow-hidden">
              {displayedMenus.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-base font-bold text-[#0F1D3A]">
                    등록된 {getZoneLabel(menuZoneTab)} 메뉴가 없습니다
                  </p>
                  <p className="text-sm text-[#5B6D91] mt-1">
                    오른쪽 입력창에서 첫 메뉴를 추가해 보세요.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E6ECF7] bg-[#F8FAFE] text-xs font-semibold text-[#5B6D91]">
                        <th className="py-3.5 pl-4 pr-2 w-28">순서</th>
                        <th className="py-3.5 px-3">메뉴명</th>
                        <th className="py-3.5 px-3 w-20">분류</th>
                        <th className="py-3.5 px-3 w-20 text-right">티켓</th>
                        <th className="py-3.5 px-4 w-36 text-right">관리</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF2F9] text-sm">
                      {displayedMenus.map((item, idx) => (
                        <tr
                          key={item.id}
                          draggable={!busy}
                          onDragStart={() => setDraggedMenuId(item.id)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (draggedMenuId && draggedMenuId !== item.id) {
                              setDragOverMenuId(item.id);
                            }
                          }}
                          onDragLeave={() => {
                            if (dragOverMenuId === item.id) setDragOverMenuId(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            void handleDropOnRow(item.id);
                          }}
                          onDragEnd={() => {
                            setDraggedMenuId(null);
                            setDragOverMenuId(null);
                          }}
                          className={`hover:bg-[#F8FAFE] transition-colors ${
                            editingId === item.id ? 'bg-[#EFF4FF]' : ''
                          } ${draggedMenuId === item.id ? 'opacity-45' : ''} ${
                            dragOverMenuId === item.id ? 'border-t-2 border-t-[#0B3AA4]' : ''
                          }`}
                        >
                          <td className="py-3 pl-3 pr-2 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <span
                                title="드래그해서 순서 변경"
                                className="cursor-grab active:cursor-grabbing text-[#8594B2] hover:text-[#0B3AA4] p-0.5"
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <span className="w-5 text-center text-xs font-bold text-[#5B6D91] tabular-nums">
                                {idx + 1}
                              </span>
                              <button
                                type="button"
                                disabled={busy || idx === 0}
                                aria-label={`${item.name} 위로 이동`}
                                onClick={() => void handleMoveMenu(idx, idx - 1)}
                                className="p-1 rounded-md border border-[#DCE5F5] text-[#4B5E82] hover:border-[#0B3AA4] hover:text-[#0B3AA4] disabled:opacity-30 disabled:hover:border-[#DCE5F5]"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={busy || idx === displayedMenus.length - 1}
                                aria-label={`${item.name} 아래로 이동`}
                                onClick={() => void handleMoveMenu(idx, idx + 1)}
                                className="p-1 rounded-md border border-[#DCE5F5] text-[#4B5E82] hover:border-[#0B3AA4] hover:text-[#0B3AA4] disabled:opacity-30 disabled:hover:border-[#DCE5F5]"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            <p className={`font-bold ${item.soldOut ? 'line-through text-[#8594B2]' : 'text-[#0F1D3A]'}`}>
                              {item.name}
                            </p>
                            {item.description && (
                              <p className="text-xs text-[#6B7DA0] truncate max-w-[260px]">
                                {item.description}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-[#4B5E82] whitespace-nowrap">
                            {item.category}
                          </td>
                          <td className="py-3.5 px-3 text-right font-bold text-[#0B3AA4] tabular-nums whitespace-nowrap">
                            {formatTickets(item.ticketCount)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void onToggleSoldOut(item.id, !item.soldOut)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                  item.soldOut
                                    ? 'bg-[#EFF4FF] text-[#0B3AA4] hover:bg-[#DCE7FE]'
                                    : 'bg-[#F4F7FC] text-[#4B5E82] hover:bg-[#E7EFFC]'
                                }`}
                              >
                                {item.soldOut ? '판매재개' : '품절'}
                              </button>
                              <button
                                type="button"
                                aria-label={`${item.name} 수정`}
                                onClick={() => startEditMenu(item)}
                                className="p-1.5 rounded-lg border border-[#DCE5F5] text-[#33486E] hover:border-[#0B3AA4] hover:text-[#0B3AA4]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteId === item.id ? (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDelete(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#B42318] text-white text-xs font-bold"
                                >
                                  삭제 확인
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`${item.name} 삭제`}
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="p-1.5 rounded-lg border border-[#DCE5F5] text-[#33486E] hover:border-[#B42318] hover:text-[#B42318]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Add / Edit Menu Form */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl bg-white border border-[#DCE5F5] p-5 sm:p-6">
            <h2 className="text-lg font-bold text-[#0F1D3A] pb-4 border-b border-[#E6ECF7] mb-4">
              {editingId ? '메뉴 수정' : '새 메뉴 추가'}
            </h2>

            <form onSubmit={(e) => void handleSaveMenu(e)} className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#33486E] mb-1.5">포스 구분</p>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4F7FC] rounded-xl">
                  {(['counter', 'concession'] as const).map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, zone: z }))}
                      className={`h-10 rounded-lg text-sm font-bold transition-colors ${
                        form.zone === z
                          ? 'bg-[#0B3AA4] text-white'
                          : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                      }`}
                    >
                      {getZoneLabel(z)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="menu-name" className="block text-xs font-semibold text-[#33486E] mb-1">
                  메뉴 이름
                </label>
                <input
                  id="menu-name"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.menuNameMax}
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="예: 블루 슬러시"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm focus:outline-none focus:border-[#0B3AA4] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="menu-tickets" className="block text-xs font-semibold text-[#33486E] mb-1">
                  티켓 개수 (장)
                </label>
                <input
                  id="menu-tickets"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.maxTicketsPerItem}
                  required
                  value={form.ticketCount}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ticketCount: Number(e.target.value) || 0 }))
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm font-bold text-[#0B3AA4] tabular-nums focus:outline-none focus:border-[#0B3AA4] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="menu-category" className="block text-xs font-semibold text-[#33486E] mb-1">
                  카테고리
                </label>
                <input
                  id="menu-category"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.menuCategoryMax}
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="게임, 체험, 음료, 간식, 세트 등"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm focus:outline-none focus:border-[#0B3AA4] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="menu-desc" className="block text-xs font-semibold text-[#33486E] mb-1">
                  간단 설명 (선택)
                </label>
                <input
                  id="menu-desc"
                  type="text"
                  maxLength={FIELD_LIMITS.menuDescMax}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="키오스크에 표시될 짧은 설명"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm focus:outline-none focus:border-[#0B3AA4] focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 h-12 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] text-white text-sm font-bold transition-colors"
                >
                  {editingId ? '수정 내용 저장' : '메뉴 추가하기'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => resetForm(menuZoneTab)}
                    className="px-4 h-12 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-sm font-semibold text-[#33486E]"
                  >
                    취소
                  </button>
                )}
              </div>
            </form>
          </aside>
        </div>
        </div>
      )}

      {adminTab === 'orders' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#DCE5F5] rounded-xl w-fit">
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: 'team1', label: '1팀' },
                  { id: 'team2', label: '2팀' },
                  { id: 'kiosk', label: '키오스크' },
                  { id: 'concession', label: '매점' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderFilter(f.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                    orderFilter === f.id
                      ? 'bg-[#0B3AA4] text-white'
                      : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {concessionOrders.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmClearConcessionOrders(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCE5F5] hover:border-[#B42318] hover:text-[#B42318] text-xs font-bold text-[#4B5E82] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                매점 주문 내역 초기화 ({concessionOrders.length}건)
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#DCE5F5] overflow-hidden">
            {filteredOrders.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#6B7DA0]">
                조건에 맞는 주문 내역이 없습니다.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6ECF7] bg-[#F8FAFE] text-xs font-semibold text-[#5B6D91]">
                      <th className="py-3.5 px-5">번호</th>
                      <th className="py-3.5 px-3">출처</th>
                      <th className="py-3.5 px-3">주문 메뉴</th>
                      <th className="py-3.5 px-3 text-right">티켓</th>
                      <th className="py-3.5 px-3">팀</th>
                      <th className="py-3.5 px-3">상태</th>
                      <th className="py-3.5 px-5 text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F9] text-sm">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#F8FAFE]">
                        <td className="py-3.5 px-5 font-mono font-bold text-[#0B3AA4] tabular-nums whitespace-nowrap">
                          {formatOrderNumber(order.orderNumber)}
                        </td>
                        <td className="py-3.5 px-3 text-[#4B5E82] whitespace-nowrap">
                          {order.source === 'kiosk'
                            ? '키오스크'
                            : order.source === 'counter'
                            ? '카운터'
                            : '매점'}
                        </td>
                        <td className="py-3.5 px-3 text-[#0F1D3A] max-w-[320px] truncate">
                          {order.items.map((i) => `${i.name} x${i.qty}`).join(', ')}
                        </td>
                        <td className="py-3.5 px-3 text-right font-bold text-[#0B3AA4] tabular-nums whitespace-nowrap">
                          {formatTickets(order.totalTickets)}
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-[#33486E] whitespace-nowrap">
                          {order.team === 'team1' ? '1팀' : order.team === 'team2' ? '2팀' : '-'}
                        </td>
                        <td className="py-3.5 px-3 text-xs font-semibold text-[#4B5E82] whitespace-nowrap">
                          {getStatusLabel(order.status)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {confirmDeleteOrderId === order.id ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteOrderRow(order)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#B42318] text-white text-xs font-bold"
                            >
                              삭제 확인
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`${formatOrderNumber(order.orderNumber)} 주문 삭제`}
                              onClick={() => setConfirmDeleteOrderId(order.id)}
                              className="p-1.5 rounded-lg border border-[#DCE5F5] text-[#33486E] hover:border-[#B42318] hover:text-[#B42318]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Reset Confirmation Modal */}
      {confirmReset && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071942]/55 p-4"
          onClick={() => setConfirmReset(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-[#DCE5F5] p-6 animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#0F1D3A]">
              {confirmReset === 'all'
                ? '전체 티켓 집계를 초기화할까요?'
                : `${confirmReset === 'team1' ? '1팀' : '2팀'} 티켓 집계를 초기화할까요?`}
            </h3>
            <p className="text-sm text-[#4B5E82] mt-2">
              초기화 기록은 최근 티켓 집계 기록에 남습니다.
            </p>
            <div className="flex items-center gap-2 mt-6">
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="flex-1 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-sm font-semibold text-[#33486E]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmReset()}
                className="flex-1 h-11 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-sm font-bold"
              >
                초기화
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Concession Orders Reset Confirmation Modal */}
      {confirmClearConcessionOrders && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071942]/55 p-4"
          onClick={() => setConfirmClearConcessionOrders(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-[#DCE5F5] p-6 animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#0F1D3A]">
              매점 주문 내역을 초기화할까요?
            </h3>
            <p className="text-sm text-[#4B5E82] mt-2">
              매점 관련 주문{' '}
              <strong className="text-[#0F1D3A] tabular-nums">{concessionOrders.length}건</strong>이 삭제됩니다.
              티켓 집계 합계는 유지됩니다.
            </p>
            <div className="flex items-center gap-2 mt-6">
              <button
                type="button"
                onClick={() => setConfirmClearConcessionOrders(false)}
                className="flex-1 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-sm font-semibold text-[#33486E]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleClearConcessionHistory()}
                className="flex-1 h-11 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-sm font-bold"
              >
                초기화 삭제
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MGM 3-9 Concession Preset Loader Confirmation Modal */}
      {confirmApplyPreset && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071942]/55 p-4"
          onClick={() => setConfirmApplyPreset(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#DCE5F5] p-6 animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-[#0F1D3A]">
              MGM 3-9 매점 메뉴 17종을 불러올까요?
            </h3>
            <p className="text-sm text-[#4B5E82] mt-2 leading-relaxed">
              기존 매점용 메뉴는 아래 17종으로 교체되며 모든 기기에 즉시 반영됩니다.
              카운터용 메뉴는 그대로 유지됩니다.
            </p>
            <ul className="mt-4 rounded-xl bg-[#F4F7FC] p-3.5 space-y-1.5 text-xs text-[#33486E]">
              <li><strong className="text-[#0B3AA4]">음료 (4):</strong> 청포도·레몬에이드 (S 1장 / J 2장)</li>
              <li><strong className="text-[#0B3AA4]">음식 (4):</strong> 야르 새우볶음밥·줴줴이야 김치볶음밥 (S 1장 / J 2장)</li>
              <li><strong className="text-[#0B3AA4]">간식 (4):</strong> 포스틱·오징어집·맵새우·꿀꽈배기 (각 1장, 수정 가능)</li>
              <li><strong className="text-[#0B3AA4]">세트 (5):</strong> T1·YoYi·Azas (2장), Wonder재빈 Oppa·당신은 사랑받기 위해 태어난 사람 (4장)</li>
            </ul>
            <div className="flex items-center gap-2 mt-6">
              <button
                type="button"
                onClick={() => setConfirmApplyPreset(false)}
                className="flex-1 h-11 rounded-xl bg-[#F4F7FC] hover:bg-[#E7EFFC] text-sm font-semibold text-[#33486E]"
              >
                취소
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmApplyMgmPreset()}
                className="flex-1 h-11 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] text-white text-sm font-bold"
              >
                불러오기 적용
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Final Settlement Modal (only opened via 최종 결산하기 button) */}
      {settlementOpen && finalSettlement && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="final-settlement-title"
          data-testid="final-settlement-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191F28]/45 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={() => setSettlementOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92dvh] rounded-3xl bg-white overflow-hidden shadow-[0_24px_60px_rgba(25,31,40,0.24)] flex flex-col animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-5 pb-3.5 border-b border-[#F2F4F6] flex items-start justify-between gap-3 shrink-0">
              <div>
                <h3 id="final-settlement-title" className="text-xl font-extrabold text-[#191F28] tracking-tight">
                  오늘의 최종 결산
                </h3>
                <p className="text-xs font-medium text-[#6B7684] mt-0.5 tabular-nums">
                  완료 주문 {finalSettlement.completedOrderCount}건 · 총 인원 {finalSettlement.totalVisitors}명
                </p>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setSettlementOpen(false)}
                className="p-1.5 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 kiosk-scroll">
              {/* Top Selling Menu Hero */}
              <div className="rounded-2xl bg-[#E8F3FF] border border-[#BFDBFE] p-3.5 flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#3182F6] text-white flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#3182F6]">
                    오늘의 최고 많이 팔린 메뉴
                  </p>
                  {finalSettlement.topMenu ? (
                    <>
                      <p
                        data-testid="settlement-top-menu"
                        className="text-base sm:text-lg font-extrabold text-[#191F28] leading-snug mt-0.5 break-keep"
                      >
                        {finalSettlement.tiedTopNames.length > 1
                          ? `${finalSettlement.tiedTopNames.join(', ')} (공동 1위)`
                          : finalSettlement.topMenu.name}
                      </p>
                      <p className="text-xs font-semibold text-[#4E5968] mt-0.5 tabular-nums">
                        총 {finalSettlement.topMenu.qty}개 판매
                      </p>
                    </>
                  ) : (
                    <p
                      data-testid="settlement-top-menu"
                      className="text-base font-bold text-[#6B7684] mt-0.5"
                    >
                      아직 완료된 판매 내역이 없습니다
                    </p>
                  )}
                </div>
              </div>

              {/* Ticket & Concession Delivered KPI Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2 rounded-2xl bg-[#191F28] text-white px-4 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#B0B8C1]">총 합계 티켓</p>
                    <p
                      data-testid="settlement-total-tickets"
                      className="text-2xl sm:text-3xl font-extrabold tabular-nums tracking-tight mt-0.5"
                    >
                      {formatTickets(finalSettlement.totalTickets)}
                    </p>
                  </div>
                  <div className="text-right text-xs font-semibold text-[#D1D6DB] tabular-nums">
                    <p>1팀 + 2팀 합산</p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F9FAFB] border border-[#E5E8EB] px-3.5 py-3">
                  <p className="text-xs font-semibold text-[#6B7684]">1팀 받은 티켓</p>
                  <p
                    data-testid="settlement-team1-tickets"
                    className="text-xl sm:text-2xl font-extrabold text-[#3182F6] tabular-nums mt-0.5"
                  >
                    {formatTickets(finalSettlement.team1Tickets)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F9FAFB] border border-[#E5E8EB] px-3.5 py-3">
                  <p className="text-xs font-semibold text-[#6B7684]">2팀 받은 티켓</p>
                  <p
                    data-testid="settlement-team2-tickets"
                    className="text-xl sm:text-2xl font-extrabold text-[#3182F6] tabular-nums mt-0.5"
                  >
                    {formatTickets(finalSettlement.team2Tickets)}
                  </p>
                </div>

                <div className="col-span-2 rounded-2xl bg-[#F9FAFB] border border-[#E5E8EB] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center shrink-0">
                      <UtensilsCrossed className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#6B7684]">매점이 내보낸 음식 수</p>
                      <p className="text-[11px] font-medium text-[#8B95A1] tabular-nums">
                        전달 완료 주문 {finalSettlement.concessionDeliveredOrders}건
                      </p>
                    </div>
                  </div>
                  <p
                    data-testid="settlement-concession-delivered"
                    className="text-xl sm:text-2xl font-extrabold text-[#191F28] tabular-nums shrink-0"
                  >
                    {finalSettlement.concessionDeliveredItems}개
                  </p>
                </div>
              </div>

              {/* Top 5 Ranking */}
              {finalSettlement.topMenus.length > 0 && (
                <div className="rounded-2xl border border-[#E5E8EB] overflow-hidden">
                  <div className="bg-[#F9FAFB] px-4 py-2 border-b border-[#E5E8EB]">
                    <p className="text-xs font-bold text-[#4E5968]">많이 팔린 메뉴 순위 (상위 5개)</p>
                  </div>
                  <ul className="divide-y divide-[#F2F4F6]">
                    {finalSettlement.topMenus.slice(0, 5).map((item, idx) => (
                      <li
                        key={item.name}
                        className="px-4 py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-5 h-5 sm:w-6 sm:h-6 rounded-lg text-[11px] font-extrabold tabular-nums flex items-center justify-center shrink-0 ${
                              idx === 0
                                ? 'bg-[#3182F6] text-white'
                                : 'bg-[#F2F4F6] text-[#6B7684]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-bold text-[#191F28] truncate">
                            {item.name}
                          </span>
                        </div>
                        <span className="font-extrabold text-[#3182F6] tabular-nums shrink-0">
                          {item.qty}개
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="px-4 sm:px-5 py-3 border-t border-[#F2F4F6] bg-white shrink-0">
              <button
                type="button"
                onClick={() => setSettlementOpen(false)}
                className="w-full h-12 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] text-white text-sm font-bold transition-colors"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
