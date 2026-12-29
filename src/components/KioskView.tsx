import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Home,
  Minus,
  Plus,
  Settings2,
  ShoppingCart,
  Snowflake,
  Sparkles,
  Thermometer,
  X,
} from 'lucide-react';
import { useLiveClockAndTemp } from '../hooks/useLiveClockAndTemp';
import type { BoothOrder, CartItem, MenuItem } from '../types';
import {
  createDefaultKioskConfig,
  getAllBadges,
  getSetOptionSpec,
  KIOSK_CATEGORIES,
  KIOSK_PAGE_SIZE,
  loadKioskConfig,
  makeCartLineKey,
  mergeKioskMenus,
  paginateItems,
  saveKioskConfig,
  type BadgeDef,
  type KioskAdminConfig,
  type KioskCategory,
  type KioskMenuItem,
} from '../utils/kioskConfig';
import {
  advanceSecretTapState,
  FIELD_LIMITS,
  formatOrderNumber,
  formatTickets,
} from '../utils/posLogic';
import { KioskAdminModal } from './KioskAdminModal';
import { MenuIllustration } from './MenuIllustration';
import { SetOptionModal } from './SetOptionModal';

interface KioskViewProps {
  menus: MenuItem[];
  orders: BoothOrder[];
  loading: boolean;
  onSubmitOrder: (
    cart: CartItem[],
    customerLabel: string
  ) => Promise<{ id: string; orderNumber: number }>;
  onRequestStaffAccess?: () => void;
  onSyncMenuSoldOut?: (menuId: string, soldOut: boolean) => void;
  onBackToHome?: () => void;
}

function renderBadgeIcon(badgeId: string) {
  if (badgeId === 'HOT') return <Flame className="w-2.5 h-2.5 shrink-0" />;
  if (badgeId === 'ICE') return <Snowflake className="w-2.5 h-2.5 shrink-0" />;
  if (badgeId === 'EVENT') return <Sparkles className="w-2.5 h-2.5 shrink-0" />;
  return null;
}

export function KioskView({
  menus,
  orders,
  loading,
  onSubmitOrder,
  onRequestStaffAccess,
  onSyncMenuSoldOut,
  onBackToHome,
}: KioskViewProps) {
  const [config, setConfig] = useState<KioskAdminConfig>(() => loadKioskConfig());
  const { timeLabel, temperatureLabel } = useLiveClockAndTemp();
  const homeTapRef = useRef({ count: 0, lastTapAt: 0 });

  const handleHomeLogoTap = () => {
    const next = advanceSecretTapState(
      homeTapRef.current.count,
      homeTapRef.current.lastTapAt,
      Date.now()
    );
    homeTapRef.current = { count: next.count, lastTapAt: next.lastTapAt };
    if (next.triggered) {
      onRequestStaffAccess?.();
    }
  };
  const [activeCategory, setActiveCategory] = useState<KioskCategory>('전체');
  const [page, setPage] = useState(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerLabel, setCustomerLabel] = useState('');
  const [error, setError] = useState('');

  // Modals
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [optionTargetMenu, setOptionTargetMenu] = useState<KioskMenuItem | null>(null);
  const [confirmOrderOpen, setConfirmOrderOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<{
    orderNumber: number;
    totalTickets: number;
    totalItems: number;
    offlineFallback?: boolean;
  } | null>(null);

  useEffect(() => {
    saveKioskConfig(config);
  }, [config]);

  const allBadges = useMemo(() => getAllBadges(config), [config]);
  const badgeLookup = useMemo(() => {
    const map = new Map<string, BadgeDef>();
    for (const b of allBadges) map.set(b.id, b);
    return map;
  }, [allBadges]);

  const mergedMenus = useMemo(() => mergeKioskMenus(menus, config), [menus, config]);

  // Keep cart synced with any edited names/tickets or newly sold-out items
  useEffect(() => {
    if (cart.length === 0) return;
    const menuMap = new Map(mergedMenus.map((m) => [m.id, m]));
    setCart((prev) => {
      let changed = false;
      const next: CartItem[] = [];
      for (const entry of prev) {
        const live = menuMap.get(entry.menu.id);
        if (!live || live.soldOut) {
          changed = true;
          continue;
        }
        if (live.name !== entry.menu.name || live.ticketCount !== entry.menu.ticketCount) {
          changed = true;
          next.push({ ...entry, menu: live });
        } else {
          next.push(entry);
        }
      }
      return changed ? next : prev;
    });
  }, [mergedMenus, cart.length]);

  const categoryMenus = useMemo(() => {
    if (activeCategory === '전체') return mergedMenus;
    return mergedMenus.filter((m) => m.category === activeCategory);
  }, [mergedMenus, activeCategory]);

  const { pageItems, totalPages, safePage } = useMemo(
    () => paginateItems(categoryMenus, page, KIOSK_PAGE_SIZE),
    [categoryMenus, page]
  );

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const totalTickets = useMemo(
    () => cart.reduce((sum, item) => sum + item.menu.ticketCount * item.qty, 0),
    [cart]
  );
  const totalItems = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  const selectedQtyByMenuId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cart) {
      map.set(entry.menu.id, (map.get(entry.menu.id) ?? 0) + entry.qty);
    }
    return map;
  }, [cart]);

  const addLineToCart = (menu: KioskMenuItem, optionSummary?: string) => {
    const cartKey = makeCartLineKey(menu.id, optionSummary);
    setError('');
    setCart((prev) => {
      const idx = prev.findIndex((item) => (item.cartKey ?? item.menu.id) === cartKey);
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? { ...item, qty: item.qty + 1 } : item));
      }
      if (prev.length >= FIELD_LIMITS.maxOrderItems) return prev;
      return [...prev, { menu, qty: 1, cartKey, optionSummary }];
    });
  };

  const handleCardClick = (menu: KioskMenuItem) => {
    if (menu.soldOut) return;
    const spec = getSetOptionSpec(menu);
    if (spec) {
      setOptionTargetMenu(menu);
      return;
    }
    addLineToCart(menu);
  };

  const handleUpdateLineQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          (item.cartKey ?? item.menu.id) === cartKey
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveLine = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => (item.cartKey ?? item.menu.id) !== cartKey));
  };

  const handleConfirmOrder = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setError('');
    const snapshotTickets = totalTickets;
    const snapshotItems = totalItems;
    try {
      const res = await onSubmitOrder(cart, customerLabel);
      setConfirmOrderOpen(false);
      setCompletedReceipt({
        orderNumber: res.orderNumber,
        totalTickets: snapshotTickets,
        totalItems: snapshotItems,
      });
    } catch {
      // Graceful local order number fallback if Firestore is temporarily unreachable
      const nextFallback = (orders[0]?.orderNumber ?? 0) + 1;
      setConfirmOrderOpen(false);
      setCompletedReceipt({
        orderNumber: nextFallback,
        totalTickets: snapshotTickets,
        totalItems: snapshotItems,
        offlineFallback: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishReceipt = () => {
    setCompletedReceipt(null);
    setCart([]);
    setCustomerLabel('');
  };

  const activeSpec = optionTargetMenu ? getSetOptionSpec(optionTargetMenu) : null;
  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, i) => i + 1),
    [totalPages]
  );

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#002F87] via-[#0038A8] to-[#0044CC] flex flex-col items-center justify-between">
      {/* Centered Vertical Kiosk Shell (max-w-[640px] on desktop, full width on mobile/tablet) */}
      <div className="w-full max-w-[640px] flex-1 flex flex-col px-2.5 sm:px-4 pt-3 pb-3 gap-0">
        {/* 1) Top Header */}
        <header className="flex items-center justify-between gap-3 px-2 sm:px-3 pt-1 pb-3 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleHomeLogoTap}
              aria-label="집 모양 홈 아이콘"
              className="w-10 h-10 rounded-2xl bg-white hover:bg-[#EFF4FF] active:scale-95 text-[#0038A8] flex items-center justify-center shadow-[0_4px_12px_rgba(0,21,64,0.28)] transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Home className="w-5 h-5 stroke-[2.5]" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-none text-white">
                매점 키오스크
              </h1>
              <p className="text-[11px] font-bold text-[#DCE6F7] tracking-tight mt-0.5">
                MGM 3-9 티켓 전용 셀프 주문
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            aria-label={`현재 시각 ${timeLabel}, 현재 온도 ${temperatureLabel}, 매점 관리자 설정 열기`}
            title="클릭하여 뱃지 · 품절 · 메뉴 관리"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-[#002060]/85 hover:bg-[#001540] border border-white/20 text-white text-xs sm:text-sm font-extrabold tabular-nums tracking-tight shadow-sm transition-colors shrink-0 whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#93C5FD] shrink-0" />
              <span>{timeLabel}</span>
            </span>
            <span aria-hidden="true" className="w-px h-3 bg-white/25 shrink-0" />
            <span className="inline-flex items-center gap-0.5">
              <Thermometer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#93C5FD] shrink-0" />
              <span>{temperatureLabel}</span>
            </span>
            <Settings2 className="w-3.5 h-3.5 text-[#BFD4FD] shrink-0 hidden sm:block" />
          </button>
        </header>

        {onBackToHome && (
          <div className="px-1.5 pb-2">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold tracking-tight transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
              처음 화면으로
            </button>
          </div>
        )}

        {/* 2) Folder-style Category Tabs */}
        <nav
          aria-label="메뉴 카테고리"
          className="grid grid-cols-5 gap-1 px-0.5 relative z-10"
        >
          {KIOSK_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setPage(1);
                }}
                className={`h-11 sm:h-12 text-xs sm:text-sm font-extrabold tracking-tight transition-all rounded-t-2xl ${
                  active
                    ? 'bg-white text-[#0038A8] -mb-[2px] pb-[2px] shadow-[0_-4px_12px_rgba(0,21,64,0.08)]'
                    : 'bg-[#DCE6F7] text-[#5C7099] hover:text-[#0038A8] hover:bg-[#E8EFFB] mt-1'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>

        {/* 3) Main Menu Grid Area (White Rounded Container) */}
        <section
          aria-label="메뉴 목록"
          className={`relative bg-white px-5 sm:px-8 pt-4 pb-3.5 shadow-[0_10px_30px_rgba(0,21,64,0.22)] flex-1 flex flex-col justify-between min-h-[430px] sm:min-h-[490px] ${
            activeCategory === '전체'
              ? 'rounded-b-3xl rounded-tr-3xl'
              : activeCategory === '세트'
              ? 'rounded-b-3xl rounded-tl-3xl'
              : 'rounded-3xl'
          }`}
        >
          {/* Left Outer Arrow */}
          <button
            type="button"
            disabled={safePage <= 1}
            aria-label="이전 페이지"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="hidden sm:flex absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-12 rounded-lg bg-[#0038A8] hover:bg-[#002060] disabled:bg-[#DCE6F7] disabled:text-[#94A3B8] text-white items-center justify-center shadow-sm transition-colors"
          >
            <ChevronLeft className="w-4 h-4 stroke-[3]" />
          </button>

          {/* Right Outer Arrow */}
          <button
            type="button"
            disabled={safePage >= totalPages}
            aria-label="다음 페이지"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="hidden sm:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-6 h-12 rounded-lg bg-[#0038A8] hover:bg-[#002060] disabled:bg-[#DCE6F7] disabled:text-[#94A3B8] text-white items-center justify-center shadow-sm transition-colors"
          >
            <ChevronRight className="w-4 h-4 stroke-[3]" />
          </button>

          {/* 4×3 Menu Grid */}
          {loading && mergedMenus.length === 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] h-36 animate-pulse"
                />
              ))}
            </div>
          ) : pageItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <p className="text-base font-extrabold text-[#002060]">등록된 메뉴가 없습니다</p>
              <p className="text-xs font-bold text-[#5C7099] mt-1">
                우측 상단 시계 · 온도 설정 버튼에서 새 메뉴를 추가해 보세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 content-start">
              {pageItems.map((menu) => {
                const selectedQty = selectedQtyByMenuId.get(menu.id) ?? 0;
                const isSelected = selectedQty > 0 && !menu.soldOut;
                const hasOptions = Boolean(getSetOptionSpec(menu));

                return (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={menu.soldOut}
                    onClick={() => handleCardClick(menu)}
                    className={`relative rounded-2xl px-2 pt-7 pb-2.5 flex flex-col items-center justify-between min-h-[148px] sm:min-h-[152px] text-center transition-all overflow-hidden border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0038A8] ${
                      menu.soldOut
                        ? 'bg-[#F8FAFC] border-[#CBD5E1] cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#0038A8] border-[#0038A8] text-white shadow-[0_6px_16px_rgba(0,56,168,0.32)] scale-[1.01]'
                        : 'bg-white border-[#E5ECF8] hover:border-[#0038A8] shadow-[0_3px_10px_rgba(0,32,96,0.08)]'
                    }`}
                  >
                    {/* Multi-Badges Stack (top-left) */}
                    {menu.badges.length > 0 && (
                      <div
                        className={`absolute top-1.5 left-1.5 flex flex-wrap items-start gap-1 z-10 pointer-events-none ${
                          isSelected ? 'right-7' : 'right-1.5'
                        }`}
                      >
                        {menu.badges.map((badgeId) => {
                          const def = badgeLookup.get(badgeId);
                          if (!def) return null;
                          return (
                            <span
                              key={badgeId}
                              style={{
                                backgroundColor: def.bgColor,
                                color: def.textColor ?? '#FFFFFF',
                              }}
                              className="inline-flex items-center gap-0.5 px-1.5 py-[2px] rounded-[5px] text-[8.5px] font-extrabold leading-none tracking-tight shadow-xs whitespace-nowrap"
                            >
                              {renderBadgeIcon(def.id)}
                              {def.label}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Selected quantity corner tag */}
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1 rounded-full bg-white text-[#0038A8] text-[10px] font-extrabold tabular-nums flex items-center justify-center shadow-sm z-10">
                        ×{selectedQty}
                      </span>
                    )}

                    {/* Illustration */}
                    <div className={`my-0.5 transition-opacity ${menu.soldOut ? 'opacity-40' : ''}`}>
                      <MenuIllustration
                        menuId={menu.id}
                        name={menu.name}
                        category={menu.category}
                        selected={isSelected}
                        className="w-16 h-16 sm:w-[68px] sm:h-[68px]"
                      />
                    </div>

                    {/* Menu Name (max 2 lines) */}
                    <h2
                      className={`text-[11px] sm:text-[11.5px] font-extrabold tracking-tight leading-[1.24] line-clamp-2 break-keep w-full px-0.5 ${
                        menu.soldOut
                          ? 'text-[#64748B]'
                          : isSelected
                          ? 'text-white'
                          : 'text-[#0F1D3A]'
                      }`}
                    >
                      {menu.name}
                    </h2>

                    {/* Price in Tickets */}
                    <div className="mt-1 flex items-center justify-center gap-1">
                      <span
                        className={`text-[11px] sm:text-xs font-extrabold tabular-nums tracking-tight ${
                          menu.soldOut
                            ? 'text-[#94A3B8]'
                            : isSelected
                            ? 'text-white'
                            : 'text-[#0038A8]'
                        }`}
                      >
                        티켓 {formatTickets(menu.ticketCount)}
                      </span>
                      {hasOptions && !menu.soldOut && (
                        <span
                          className={`text-[9px] font-extrabold ${
                            isSelected ? 'text-[#DCE6F7]' : 'text-[#5C7099]'
                          }`}
                        >
                          ·옵션
                        </span>
                      )}
                    </div>

                    {/* SOLD OUT Center Horizontal Navy Band */}
                    {menu.soldOut && (
                      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 bg-[#001A4D]/88 py-1.5 text-center shadow-sm">
                        <span className="text-[11px] font-extrabold tracking-tight text-white">
                          품 절 (SOLD OUT)
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Bottom Central Pagination */}
          <div className="mt-3 pt-2.5 border-t border-[#EDF2FA] flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 h-7 rounded-lg bg-[#EFF4FF] hover:bg-[#DCE6F7] disabled:opacity-40 text-[11px] font-extrabold text-[#0038A8] transition-colors"
            >
              이전
            </button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                aria-current={num === safePage ? 'page' : undefined}
                onClick={() => setPage(num)}
                className={`w-7 h-7 rounded-lg text-xs font-extrabold tabular-nums transition-colors ${
                  num === safePage
                    ? 'bg-[#0038A8] text-white shadow-sm'
                    : 'bg-white border border-[#DCE6F7] text-[#0038A8] hover:border-[#0038A8]'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 h-7 rounded-lg bg-[#EFF4FF] hover:bg-[#DCE6F7] disabled:opacity-40 text-[11px] font-extrabold text-[#0038A8] transition-colors"
            >
              다음
            </button>
          </div>
        </section>

        {/* 4) Bottom '선택 메뉴' Cart Panel */}
        <section
          aria-label="선택 메뉴"
          className="mt-3 rounded-3xl bg-white p-3.5 sm:p-4 shadow-[0_10px_28px_rgba(0,21,64,0.25)] space-y-2.5"
        >
          {/* Cart Header */}
          <div className="flex items-center justify-between px-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#002060] tracking-tight">
                선택 메뉴
              </h2>
              {totalItems > 0 && (
                <span className="text-xs font-extrabold text-[#0038A8] tabular-nums">
                  {totalItems}개
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setCart([])}
              className="px-3 py-1 rounded-lg bg-[#EEF2F7] hover:bg-[#DCE6F7] disabled:opacity-40 text-[11px] font-extrabold text-[#5C7099] transition-colors"
            >
              비우기
            </button>
          </div>

          {/* Cart Body: Horizontal Scroll Cards + Right Checkout Block */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            {/* Left Horizontal Scroll Area */}
            <div className="flex-1 min-w-0 flex items-stretch gap-2 overflow-x-auto pb-1 kiosk-scroll min-h-[112px]">
              {cart.length === 0 ? (
                <div className="flex-1 rounded-2xl border-2 border-dashed border-[#DCE6F7] bg-[#F8FAFE] flex items-center justify-center px-4 py-6 text-center">
                  <p className="text-xs font-bold text-[#7A8FB5]">
                    위 메뉴 카드를 눌러 담아 주세요
                  </p>
                </div>
              ) : (
                cart.map((entry) => {
                  const key = entry.cartKey ?? entry.menu.id;
                  return (
                    <div
                      key={key}
                      className="relative w-[148px] shrink-0 rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] p-2.5 flex flex-col justify-between gap-1"
                    >
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 삭제`}
                        onClick={() => handleRemoveLine(key)}
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white border border-[#DCE6F7] text-[#5C7099] hover:text-[#E11D48] hover:border-[#E11D48] flex items-center justify-center"
                      >
                        <X className="w-3 h-3 stroke-[2.5]" />
                      </button>

                      <div className="flex items-center gap-1.5 pr-4">
                        <MenuIllustration
                          menuId={entry.menu.id}
                          name={entry.menu.name}
                          category={entry.menu.category}
                          className="w-9 h-9 shrink-0"
                        />
                        <div className="min-w-0 text-left">
                          <p className="text-[10.5px] font-extrabold text-[#0F1D3A] leading-tight line-clamp-2 break-keep">
                            {entry.menu.name}
                          </p>
                          <p className="text-[10px] font-extrabold text-[#0038A8] tabular-nums mt-0.5">
                            티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                          </p>
                        </div>
                      </div>

                      {entry.optionSummary && (
                        <p className="text-[9px] font-bold text-[#5C7099] leading-tight truncate bg-white rounded-md px-1.5 py-0.5 border border-[#E5ECF8]">
                          {entry.optionSummary}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-0.5">
                        <button
                          type="button"
                          aria-label={`${entry.menu.name} 수량 감소`}
                          onClick={() => handleUpdateLineQty(key, -1)}
                          className="w-6 h-6 rounded-lg bg-[#0038A8] hover:bg-[#002060] text-white flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3 stroke-[3]" />
                        </button>
                        <span className="text-xs font-extrabold tabular-nums text-[#002060]">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`${entry.menu.name} 수량 증가`}
                          onClick={() => handleUpdateLineQty(key, 1)}
                          className="w-6 h-6 rounded-lg bg-[#0038A8] hover:bg-[#002060] text-white flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right Payment Summary Column */}
            <div className="sm:w-[154px] shrink-0 flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-2 sm:border-l sm:border-[#DCE6F7] sm:pl-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#EDF2FA]">
              <div className="text-left sm:text-right">
                <p className="text-[11px] font-bold text-[#5C7099]">총 티켓</p>
                <p
                  data-testid="kiosk-total-tickets"
                  className="text-xl sm:text-2xl font-extrabold text-[#0038A8] tabular-nums tracking-tight leading-tight"
                >
                  티켓 {formatTickets(totalTickets)}
                </p>
              </div>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setConfirmOrderOpen(true)}
                className="h-12 sm:h-14 px-5 sm:px-3 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] disabled:cursor-not-allowed text-white text-sm font-extrabold tracking-tight flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(0,32,96,0.3)] transition-colors shrink-0"
              >
                <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
                <span>주문하기</span>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-extrabold text-[#E11D48] px-1">
              {error}
            </p>
          )}
        </section>
      </div>

      {/* Set Option Modal */}
      {optionTargetMenu && activeSpec && (
        <SetOptionModal
          menu={optionTargetMenu}
          spec={activeSpec}
          onClose={() => setOptionTargetMenu(null)}
          onConfirm={(optionSummary) => {
            addLineToCart(optionTargetMenu, optionSummary);
            setOptionTargetMenu(null);
          }}
        />
      )}

      {/* Kiosk Admin Settings Modal (opened via 24.0 badge) */}
      <KioskAdminModal
        open={adminModalOpen}
        menus={mergedMenus}
        config={config}
        onClose={() => setAdminModalOpen(false)}
        onUpdateConfig={(updater) => setConfig((prev) => updater(prev))}
        onResetConfig={() => setConfig(createDefaultKioskConfig())}
        onSyncMenuSoldOut={onSyncMenuSoldOut}
      />

      {/* Order Receipt Confirmation Modal */}
      {confirmOrderOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kiosk-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-4 backdrop-blur-[2px]"
          onClick={() => !submitting && setConfirmOrderOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white overflow-hidden shadow-2xl animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between">
              <h2 id="kiosk-confirm-title" className="text-lg font-extrabold tracking-tight">
                주문 내역 확인
              </h2>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOrderOpen(false)}
                aria-label="닫기"
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <ul className="divide-y divide-[#EDF2FA] max-h-[240px] overflow-y-auto kiosk-scroll pr-1">
                {cart.map((entry) => (
                  <li
                    key={entry.cartKey ?? entry.menu.id}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0F1D3A] leading-snug">
                        {entry.menu.name}{' '}
                        <span className="text-[#0038A8] tabular-nums">×{entry.qty}</span>
                      </p>
                      {entry.optionSummary && (
                        <p className="text-xs font-bold text-[#5C7099] mt-0.5">
                          옵션: {entry.optionSummary}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-extrabold text-[#0038A8] tabular-nums shrink-0">
                      티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div>
                <label
                  htmlFor="kiosk-caller-label"
                  className="block text-xs font-extrabold text-[#002060] mb-1"
                >
                  호출명 / 메모 (선택)
                </label>
                <input
                  id="kiosk-caller-label"
                  type="text"
                  maxLength={FIELD_LIMITS.customerLabelMax}
                  value={customerLabel}
                  onChange={(e) => setCustomerLabel(e.target.value)}
                  placeholder="예: 3학년 9반 김민수"
                  className="w-full h-11 px-3.5 rounded-xl border-2 border-[#DCE6F7] bg-[#F8FAFE] text-sm font-bold text-[#0F1D3A] focus:outline-none focus:border-[#0038A8] focus:bg-white"
                />
              </div>

              <div className="rounded-2xl bg-[#EFF4FF] border border-[#BFD4FD] px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#002060]">
                  총 사용 티켓 ({totalItems}개)
                </span>
                <span className="text-2xl font-extrabold text-[#0038A8] tabular-nums">
                  티켓 {formatTickets(totalTickets)}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmOrderOpen(false)}
                  className="px-5 h-12 rounded-2xl bg-[#DCE6F7] hover:bg-[#CBD9F2] text-[#002060] text-sm font-extrabold"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirmOrder()}
                  className="flex-1 h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] text-white text-sm font-extrabold transition-colors"
                >
                  {submitting ? '주문 전송 중...' : '주문 확정'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Completed Modal */}
      {completedReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kiosk-done-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/72 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl animate-subtle-enter">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF4FF] text-[#0038A8] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-9 h-9 stroke-[2.4]" />
            </div>
            <h2 id="kiosk-done-title" className="text-xl font-extrabold text-[#002060] tracking-tight">
              주문이 완료되었습니다
            </h2>
            <p className="text-xs font-bold text-[#5C7099] mt-1.5">
              {completedReceipt.offlineFallback
                ? '카운터에서 아래 주문 번호를 말씀해 주세요.'
                : '카운터에 주문이 전송되었습니다. 티켓을 제출해 주세요.'}
            </p>

            <div className="my-5 rounded-2xl bg-gradient-to-b from-[#002F87] to-[#0038A8] text-white py-5 px-4 shadow-md">
              <p className="text-[11px] font-bold text-[#DCE6F7] mb-1">주문 번호</p>
              <p className="font-mono text-5xl font-extrabold tracking-tight tabular-nums">
                {formatOrderNumber(completedReceipt.orderNumber)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F4F7FC] p-3 mb-5">
              <div>
                <p className="text-[10px] font-bold text-[#5C7099]">주문 수량</p>
                <p className="text-sm font-extrabold text-[#0F1D3A] tabular-nums mt-0.5">
                  {completedReceipt.totalItems}개
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#5C7099]">총 사용 티켓</p>
                <p className="text-sm font-extrabold text-[#0038A8] tabular-nums mt-0.5">
                  티켓 {formatTickets(completedReceipt.totalTickets)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishReceipt}
              className="w-full h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] text-white text-sm font-extrabold transition-colors"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
