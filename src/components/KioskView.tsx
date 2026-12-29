import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Home,
  Settings2,
  Snowflake,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import { useLiveClockAndTemp } from '../hooks/useLiveClockAndTemp';
import type { CartItem, MenuItem } from '../types';
import {
  createDefaultKioskConfig,
  getAllBadges,
  getSetOptionSpec,
  KIOSK_CATEGORIES,
  KIOSK_PAGE_SIZE,
  loadKioskConfig,
  mergeKioskMenus,
  paginateItems,
  saveKioskConfig,
  type BadgeDef,
  type KioskAdminConfig,
  type KioskCategory,
  type KioskMenuItem,
} from '../utils/kioskConfig';
import type { PassCartEntry } from '../utils/passConfig';
import { advanceSecretTapState, formatTickets } from '../utils/posLogic';
import { KioskAdminModal } from './KioskAdminModal';
import { MenuIllustration } from './MenuIllustration';
import { SetOptionModal } from './SetOptionModal';
import { SharedCartStrip } from './SharedCartStrip';

interface KioskViewProps {
  menus: MenuItem[];
  loading: boolean;
  onRequestStaffAccess?: () => void;
  onSyncMenuSoldOut?: (menuId: string, soldOut: boolean) => void;
  onBackToHome?: () => void;
  passCart: PassCartEntry[];
  concessionCart: CartItem[];
  onAddConcessionItem: (menu: KioskMenuItem, optionSummary?: string) => void;
  onSyncConcessionMenus: (liveMenus: KioskMenuItem[]) => void;
  onUpdatePassQty: (cartKey: string, nextQty: number) => void;
  onUpdateConcessionQty: (cartKey: string, delta: number) => void;
  onRemoveConcession: (cartKey: string) => void;
  onClearAllCart: () => void;
  onOpenCheckout: () => void;
  error?: string;
}

function renderBadgeIcon(badgeId: string) {
  if (badgeId === 'HOT') return <Flame className="w-2.5 h-2.5 shrink-0" />;
  if (badgeId === 'ICE') return <Snowflake className="w-2.5 h-2.5 shrink-0" />;
  if (badgeId === 'EVENT') return <Sparkles className="w-2.5 h-2.5 shrink-0" />;
  return null;
}

export function KioskView({
  menus,
  loading,
  onRequestStaffAccess,
  onSyncMenuSoldOut,
  onBackToHome,
  passCart,
  concessionCart,
  onAddConcessionItem,
  onSyncConcessionMenus,
  onUpdatePassQty,
  onUpdateConcessionQty,
  onRemoveConcession,
  onClearAllCart,
  onOpenCheckout,
  error,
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

  // Modals
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [optionTargetMenu, setOptionTargetMenu] = useState<KioskMenuItem | null>(null);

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

  // Keep shared concession cart synced with any edited names/tickets or newly sold-out items
  useEffect(() => {
    if (concessionCart.length === 0) return;
    onSyncConcessionMenus(mergedMenus);
  }, [mergedMenus, concessionCart.length, onSyncConcessionMenus]);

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

  const selectedQtyByMenuId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of concessionCart) {
      map.set(entry.menu.id, (map.get(entry.menu.id) ?? 0) + entry.qty);
    }
    return map;
  }, [concessionCart]);

  const handleCardClick = (menu: KioskMenuItem) => {
    if (menu.soldOut) return;
    const spec = getSetOptionSpec(menu);
    if (spec) {
      setOptionTargetMenu(menu);
      return;
    }
    onAddConcessionItem(menu);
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

        {/* 4) Bottom Shared '선택 메뉴' Cart Panel */}
        <SharedCartStrip
          passCart={passCart}
          concessionCart={concessionCart}
          emptyMessage="위 메뉴 카드를 눌러 담아 주세요"
          onUpdatePassQty={onUpdatePassQty}
          onUpdateConcessionQty={onUpdateConcessionQty}
          onRemoveConcession={onRemoveConcession}
          onClearAll={onClearAllCart}
          onCheckout={onOpenCheckout}
          error={error}
        />
      </div>

      {/* Set Option Modal */}
      {optionTargetMenu && activeSpec && (
        <SetOptionModal
          menu={optionTargetMenu}
          spec={activeSpec}
          onClose={() => setOptionTargetMenu(null)}
          onConfirm={(optionSummary) => {
            onAddConcessionItem(optionTargetMenu, optionSummary);
            setOptionTargetMenu(null);
          }}
        />
      )}

      {/* Kiosk Admin Settings Modal (opened via clock/temp badge) */}
      <KioskAdminModal
        open={adminModalOpen}
        menus={mergedMenus}
        config={config}
        onClose={() => setAdminModalOpen(false)}
        onUpdateConfig={(updater) => setConfig((prev) => updater(prev))}
        onResetConfig={() => setConfig(createDefaultKioskConfig())}
        onSyncMenuSoldOut={onSyncMenuSoldOut}
      />
    </div>
  );
}
