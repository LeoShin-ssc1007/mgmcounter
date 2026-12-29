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
    <div className="h-dvh w-full overflow-hidden bg-[#F2F4F6] text-[#191F28] flex flex-col">
      <div className="w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col px-2.5 sm:px-5 pt-2.5 sm:pt-3.5 pb-2.5 sm:pb-3.5 gap-2">
        {/* 1) Top Header */}
        <header className="shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleHomeLogoTap}
              aria-label="집 모양 홈 아이콘"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#3182F6] hover:bg-[#1B64DA] active:scale-95 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(49,130,246,0.25)] transition-all shrink-0"
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
            </button>
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                aria-label="처음 화면으로"
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#E5E8EB] text-[#4E5968] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">처음</span>
              </button>
            )}
            <h1 className="text-base sm:text-xl font-extrabold tracking-tight leading-none text-[#191F28] whitespace-nowrap">
              매점 키오스크
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setAdminModalOpen(true)}
            aria-label={`현재 시각 ${timeLabel}, 현재 온도 ${temperatureLabel}, 매점 관리자 설정 열기`}
            title="클릭하여 뱃지 · 품절 · 메뉴 관리"
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#E5E8EB] text-[#191F28] text-xs font-bold tabular-nums transition-colors shrink-0 whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-[#3182F6] shrink-0" />
            <span>{timeLabel}</span>
            <span aria-hidden="true" className="w-px h-3 bg-[#E5E8EB]" />
            <Thermometer className="w-3.5 h-3.5 text-[#3182F6] shrink-0" />
            <span>{temperatureLabel}</span>
            <Settings2 className="w-3.5 h-3.5 text-[#8B95A1] shrink-0 hidden sm:block" />
          </button>
        </header>

        {/* 2) Segmented Category Bar */}
        <nav
          aria-label="메뉴 카테고리"
          className="shrink-0 grid grid-cols-5 sm:inline-flex sm:self-start p-1 rounded-2xl bg-[#E5E8EB]/80 gap-1"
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
                className={`h-8 sm:h-9 sm:px-5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white text-[#191F28] shadow-[0_2px_8px_rgba(25,31,40,0.08)]'
                    : 'text-[#6B7684] hover:text-[#191F28]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>

        {/* 3) Main White Menu Surface */}
        <section
          aria-label="메뉴 목록"
          className="relative flex-1 min-h-0 bg-white rounded-3xl border border-[#E5E8EB] shadow-[0_6px_24px_rgba(25,31,40,0.04)] px-2.5 sm:px-5 pt-2.5 sm:pt-4 pb-2 sm:pb-3 flex flex-col justify-between overflow-hidden"
        >
          {/* Grid Area */}
          {loading && mergedMenus.length === 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-3 flex-1">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#F2F4F6] bg-[#F9FAFB] animate-pulse"
                />
              ))}
            </div>
          ) : pageItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <p className="text-base font-extrabold text-[#191F28]">등록된 메뉴가 없습니다</p>
              <p className="text-xs font-medium text-[#6B7684] mt-1">
                우측 상단 시계 · 온도 설정 버튼에서 새 메뉴를 추가해 보세요.
              </p>
            </div>
          ) : (
            <div className="flex-1 min-h-0 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 lg:grid-rows-2 gap-1.5 sm:gap-2.5 overflow-y-auto lg:overflow-hidden kiosk-scroll content-stretch">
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
                    className={`relative rounded-2xl px-1.5 sm:px-2.5 pt-5 sm:pt-7 pb-1.5 sm:pb-2.5 flex flex-col items-center justify-between text-center transition-all overflow-hidden border min-h-[104px] sm:min-h-[132px] lg:min-h-0 ${
                      menu.soldOut
                        ? 'bg-[#F9FAFB] border-[#E5E8EB] cursor-not-allowed'
                        : isSelected
                        ? 'bg-[#3182F6] border-[#3182F6] text-white shadow-[0_6px_16px_rgba(49,130,246,0.28)]'
                        : 'bg-[#F9FAFB] hover:bg-white border-[#ECEFF2] hover:border-[#3182F6]'
                    }`}
                  >
                    {/* Badges */}
                    {menu.badges.length > 0 && (
                      <div
                        className={`absolute top-1 left-1 sm:top-1.5 sm:left-1.5 flex flex-wrap items-start gap-0.5 z-10 pointer-events-none ${
                          isSelected ? 'right-6' : 'right-1'
                        }`}
                      >
                        {menu.badges.slice(0, 2).map((badgeId) => {
                          const def = badgeLookup.get(badgeId);
                          if (!def) return null;
                          return (
                            <span
                              key={badgeId}
                              style={{
                                backgroundColor: def.bgColor,
                                color: def.textColor ?? '#FFFFFF',
                              }}
                              className="inline-flex items-center gap-0.5 px-1 sm:px-1.5 py-[2px] rounded text-[7.5px] sm:text-[8.5px] font-bold leading-none whitespace-nowrap"
                            >
                              {renderBadgeIcon(def.id)}
                              {def.label}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Selected qty */}
                    {isSelected && (
                      <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 min-w-[18px] h-[18px] sm:min-w-5 sm:h-5 px-1 rounded-full bg-white text-[#3182F6] text-[9px] sm:text-[10px] font-extrabold tabular-nums flex items-center justify-center z-10">
                        ×{selectedQty}
                      </span>
                    )}

                    {/* Product Image */}
                    <div className={`transition-opacity my-auto ${menu.soldOut ? 'opacity-40' : ''}`}>
                      <MenuIllustration
                        menuId={menu.id}
                        name={menu.name}
                        category={menu.category}
                        selected={isSelected}
                        className="w-12 h-12 sm:w-20 sm:h-20 lg:w-[116px] lg:h-[116px]"
                      />
                    </div>

                    {/* Name & Ticket Price */}
                    <div className="w-full mt-1">
                      <h2
                        className={`text-[10px] sm:text-xs font-bold tracking-tight leading-[1.2] line-clamp-2 break-keep ${
                          menu.soldOut
                            ? 'text-[#8B95A1]'
                            : isSelected
                            ? 'text-white'
                            : 'text-[#191F28]'
                        }`}
                      >
                        {menu.name}
                      </h2>

                      <div className="mt-0.5 flex items-center justify-center gap-1">
                        <span
                          className={`text-[10px] sm:text-xs font-extrabold tabular-nums ${
                            menu.soldOut
                              ? 'text-[#B0B8C1]'
                              : isSelected
                              ? 'text-white'
                              : 'text-[#3182F6]'
                          }`}
                        >
                          티켓 {formatTickets(menu.ticketCount)}
                        </span>
                        {hasOptions && !menu.soldOut && (
                          <span
                            className={`hidden sm:inline text-[9px] font-semibold ${
                              isSelected ? 'text-[#DCEBFF]' : 'text-[#8B95A1]'
                            }`}
                          >
                            ·옵션
                          </span>
                        )}
                      </div>
                    </div>

                    {menu.soldOut && (
                      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 bg-[#191F28]/80 py-1 text-center">
                        <span className="text-[10px] font-bold text-white">품절</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          <div className="shrink-0 mt-2 pt-2 border-t border-[#F2F4F6] flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              aria-label="이전 페이지"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2.5 rounded-lg bg-[#F2F4F6] hover:bg-[#E5E8EB] disabled:opacity-35 text-[11px] font-bold text-[#4E5968] inline-flex items-center gap-0.5 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>이전</span>
            </button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                aria-current={num === safePage ? 'page' : undefined}
                onClick={() => setPage(num)}
                className={`w-7 h-7 rounded-lg text-xs font-extrabold tabular-nums transition-colors ${
                  num === safePage
                    ? 'bg-[#3182F6] text-white'
                    : 'bg-white border border-[#E5E8EB] text-[#6B7684] hover:border-[#3182F6]'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              aria-label="다음 페이지"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 px-2.5 rounded-lg bg-[#F2F4F6] hover:bg-[#E5E8EB] disabled:opacity-35 text-[11px] font-bold text-[#4E5968] inline-flex items-center gap-0.5 transition-colors"
            >
              <span>다음</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* 4) Compact Shared Cart */}
        <SharedCartStrip
          passCart={passCart}
          concessionCart={concessionCart}
          emptyMessage="메뉴를 눌러 담아 주세요"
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

      {/* Kiosk Admin Settings Modal */}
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
