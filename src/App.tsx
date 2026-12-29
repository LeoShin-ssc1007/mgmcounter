import { useEffect, useMemo, useState } from 'react';
import { Monitor, ShieldCheck, UtensilsCrossed, X } from 'lucide-react';
import { AdminPinModal } from './components/AdminPinModal';
import { AdminView } from './components/AdminView';
import { ConcessionPosView } from './components/ConcessionPosView';
import { CounterPosView } from './components/CounterPosView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { KioskHomeView } from './components/KioskHomeView';
import { KioskView } from './components/KioskView';
import { PassKioskView } from './components/PassKioskView';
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
  sendOrderToConcession,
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
  const [kioskScreen, setKioskScreen] = useState<'home' | 'pass' | 'concession'>('home');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinPurpose, setPinPurpose] = useState<'admin' | 'staff_switch'>('staff_switch');
  const [staffPickerOpen, setStaffPickerOpen] = useState(false);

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

  // Triggered when leaving Kiosk via 9 taps on Home icon (requires PIN 0309)
  const handleRequestStaffAccess = () => {
    setPinPurpose('staff_switch');
    setPinModalOpen(true);
  };

  // Triggered when returning to Kiosk via 9 taps on Home icon in staff mode (NO PIN required)
  const handleReturnToKioskSecret = () => {
    setStaffPickerOpen(false);
    setPinModalOpen(false);
    setKioskScreen('home');
    setMode('kiosk');
  };

  const handleOpenAdmin = () => {
    if (isAdminUnlocked) {
      setMode('admin');
    } else {
      setPinPurpose('admin');
      setPinModalOpen(true);
    }
  };

  const handlePinSuccess = () => {
    setPinModalOpen(false);
    setIsAdminUnlocked(true);
    if (pinPurpose === 'staff_switch') {
      setStaffPickerOpen(true);
    } else {
      setMode('admin');
    }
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

  const handleSyncMenuSoldOut = (menuId: string, soldOut: boolean) => {
    void toggleMenuSoldOut(menuId, soldOut).catch((err) => {
      console.error('Sold-out sync skipped:', err);
    });
  };

  const staffPickerModal = staffPickerOpen && (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-mode-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-4 backdrop-blur-[2px]"
      onClick={() => setStaffPickerOpen(false)}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white overflow-hidden shadow-2xl animate-subtle-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <h2 id="staff-mode-title" className="text-lg font-extrabold tracking-tight">
              직원 모드 선택
            </h2>
            <p className="text-xs font-semibold text-[#DCE6F7]">
              키오스크로 돌아올 때는 집 모양 아이콘을 9번 누르세요
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStaffPickerOpen(false)}
            aria-label="닫기"
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setStaffPickerOpen(false);
              setMode('counter');
            }}
            className="w-full h-14 px-4 rounded-2xl bg-[#0038A8] hover:bg-[#002060] text-white text-sm font-extrabold flex items-center justify-between transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              <Monitor className="w-5 h-5" />
              카운터 직원용 포스
            </span>
            {channelCounts.counterWaiting > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-white text-[#0038A8] text-xs font-extrabold tabular-nums">
                {channelCounts.counterWaiting}건 대기
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStaffPickerOpen(false);
              setMode('concession');
            }}
            className="w-full h-14 px-4 rounded-2xl bg-[#EFF4FF] hover:bg-[#DCE6F7] border border-[#BFD4FD] text-[#002060] text-sm font-extrabold flex items-center justify-between transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              <UtensilsCrossed className="w-5 h-5 text-[#0038A8]" />
              매점 직원용 포스
            </span>
            {channelCounts.concessionPending > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-[#0038A8] text-white text-xs font-extrabold tabular-nums">
                {channelCounts.concessionPending}건 대기
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setStaffPickerOpen(false);
              setMode('admin');
            }}
            className="w-full h-14 px-4 rounded-2xl bg-white hover:bg-[#F8FAFE] border border-[#DCE6F7] text-[#0F1D3A] text-sm font-extrabold flex items-center justify-between transition-colors"
          >
            <span className="inline-flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#0038A8]" />
              부스 통합 관리자
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  if (mode === 'kiosk') {
    return (
      <div className="min-h-screen w-full bg-[#002F87]">
        {kioskScreen === 'home' && (
          <KioskHomeView
            onOpenPassKiosk={() => setKioskScreen('pass')}
            onOpenConcessionKiosk={() => setKioskScreen('concession')}
            onRequestStaffAccess={handleRequestStaffAccess}
          />
        )}

        {kioskScreen === 'pass' && (
          <PassKioskView
            onBackToHome={() => setKioskScreen('home')}
            onSubmitOrder={handleKioskSubmit}
            onRequestStaffAccess={handleRequestStaffAccess}
          />
        )}

        {kioskScreen === 'concession' && (
          <KioskView
            menus={menus}
            orders={orders}
            loading={loading}
            onSubmitOrder={handleKioskSubmit}
            onRequestStaffAccess={handleRequestStaffAccess}
            onSyncMenuSoldOut={handleSyncMenuSoldOut}
            onBackToHome={() => setKioskScreen('home')}
          />
        )}

        <AdminPinModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          onSuccess={handlePinSuccess}
        />

        {staffPickerModal}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FC] text-[#0F1D3A]">
      <TopBar
        mode={mode}
        onSelectMode={(next) => setMode(next)}
        onOpenAdmin={handleOpenAdmin}
        onReturnToKioskSecret={handleReturnToKioskSecret}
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
        {mode === 'counter' && (
          <CounterPosView
            menus={menus}
            orders={orders}
            stats={stats}
            loading={loading}
            onAcceptOrder={acceptKioskOrder}
            onConfirmTicket={confirmOrderTicketReceived}
            onSendToConcession={sendOrderToConcession}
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
          <span>집 모양 아이콘 9번 터치 시 키오스크 복귀</span>
        </div>
      </footer>

      <AdminPinModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onSuccess={handlePinSuccess}
      />

      {staffPickerModal}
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
