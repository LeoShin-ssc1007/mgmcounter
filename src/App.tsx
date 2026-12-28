import { useEffect, useMemo, useState } from 'react';
import { AdminPinModal } from './components/AdminPinModal';
import { AdminView } from './components/AdminView';
import { ConcessionPosView } from './components/ConcessionPosView';
import { CounterPosView } from './components/CounterPosView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { KioskView } from './components/KioskView';
import { TopBar } from './components/TopBar';
import {
  acceptKioskOrder,
  adjustTeamTickets,
  applyMgmPresetMenus,
  cancelOrder,
  confirmOrderTicketReceived,
  createMenuItem,
  createOrder,
  clearOrdersByIds,
  deleteMenuItem,
  deleteOrder,
  ensureInitialBoothData,
  resetTeamTickets,
  saveMenuSortOrders,
  subscribeBoothStats,
  subscribeMenus,
  subscribeOrders,
  subscribeTicketLogs,
  toggleConcessionReady,
  toggleMenuSoldOut,
  updateMenuItem,
} from './services/boothService';
import type { AppMode, BoothOrder, BoothStats, CartItem, MenuItem, TeamId, TicketLog } from './types';
import { summarizeOrdersByChannel } from './utils/posLogic';

function BoothApp() {
  const [mode, setMode] = useState<AppMode>('kiosk');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<BoothOrder[]>([]);
  const [logs, setLogs] = useState<TicketLog[]>([]);
  const [stats, setStats] = useState<BoothStats>({
    team1Tickets: 0,
    team2Tickets: 0,
    orderSeq: 0,
    updatedAt: Date.now(),
  });
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    let active = true;
    const onError = (err: Error) => {
      if (!active) return;
      setSyncError(err.message || '실시간 데이터 연동에 문제가 발생했습니다.');
      setLoading(false);
    };

    const unsubMenus = subscribeMenus((data) => {
      if (!active) return;
      setMenus(data);
      setLoading(false);
    }, onError);

    const unsubOrders = subscribeOrders((data) => {
      if (!active) return;
      setOrders(data);
    }, onError);

    const unsubStats = subscribeBoothStats((data) => {
      if (!active) return;
      setStats(data);
    }, onError);

    const unsubLogs = subscribeTicketLogs((data) => {
      if (!active) return;
      setLogs(data);
    }, onError);

    void ensureInitialBoothData().catch((err) => {
      if (!active) return;
      console.error('Initial seed check error:', err);
    });

    return () => {
      active = false;
      unsubMenus();
      unsubOrders();
      unsubStats();
      unsubLogs();
    };
  }, []);

  const channelCounts = useMemo(() => summarizeOrdersByChannel(orders), [orders]);

  const handleOpenAdmin = () => {
    if (isAdminUnlocked) {
      setMode('admin');
    } else {
      setPinModalOpen(true);
    }
  };

  const handleAdminUnlockSuccess = () => {
    setIsAdminUnlocked(true);
    setPinModalOpen(false);
    setMode('admin');
  };

  const handleLockAdmin = () => {
    setIsAdminUnlocked(false);
    setMode('kiosk');
  };

  const handleKioskSubmit = (cart: CartItem[], customerLabel: string) =>
    createOrder({ cart, source: 'kiosk', customerLabel });

  const handleCounterDirectSale = (cart: CartItem[], team: TeamId, customerLabel: string) =>
    createOrder({ cart, source: 'counter', customerLabel, immediateTeam: team });

  const handleConcessionDirectSale = (cart: CartItem[], team: TeamId, customerLabel: string) =>
    createOrder({ cart, source: 'concession', customerLabel, immediateTeam: team });

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FC] text-[#0F1D3A]">
      <TopBar
        mode={mode}
        onSelectMode={(next) => setMode(next)}
        onOpenAdmin={handleOpenAdmin}
        isAdminUnlocked={isAdminUnlocked}
        waitingCounterCount={channelCounts.counterWaiting}
        pendingConcessionCount={channelCounts.concessionPending}
      />

      {syncError && (
        <div
          role="alert"
          className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-4"
        >
          <div className="rounded-xl bg-[#FDF2F2] border border-[#F5C6C6] px-4 py-3 text-sm font-semibold text-[#B42318]">
            데이터 연동 오류: {syncError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {mode === 'kiosk' && (
          <KioskView
            menus={menus}
            orders={orders}
            loading={loading}
            onSubmitOrder={handleKioskSubmit}
          />
        )}

        {mode === 'counter' && (
          <CounterPosView
            menus={menus}
            orders={orders}
            loading={loading}
            onAcceptOrder={acceptKioskOrder}
            onConfirmTicket={confirmOrderTicketReceived}
            onCancelOrder={cancelOrder}
            onDirectSale={handleCounterDirectSale}
          />
        )}

        {mode === 'concession' && (
          <ConcessionPosView
            menus={menus}
            orders={orders}
            onDirectSale={handleConcessionDirectSale}
            onToggleReady={toggleConcessionReady}
            onDeleteOrder={deleteOrder}
            onClearOrders={clearOrdersByIds}
          />
        )}

        {mode === 'admin' && isAdminUnlocked && (
          <AdminView
            stats={stats}
            menus={menus}
            orders={orders}
            logs={logs}
            onLockAdmin={handleLockAdmin}
            onAdjustTickets={adjustTeamTickets}
            onResetTickets={resetTeamTickets}
            onCreateMenu={createMenuItem}
            onUpdateMenu={updateMenuItem}
            onToggleSoldOut={toggleMenuSoldOut}
            onDeleteMenu={deleteMenuItem}
            onSaveMenuOrders={saveMenuSortOrders}
            onApplyMgmPreset={applyMgmPresetMenus}
            onDeleteOrder={deleteOrder}
            onClearOrders={clearOrdersByIds}
          />
        )}
      </main>

      <footer className="border-t border-[#E2EAF7] bg-white mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7DA0]">
          <span>MGM 3-9 포스 · 키오스크</span>
          <span>손님용 · 카운터 · 매점 실시간 연동</span>
        </div>
      </footer>

      <AdminPinModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onSuccess={handleAdminUnlockSuccess}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BoothApp />
    </ErrorBoundary>
  );
}
