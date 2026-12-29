import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Home,
  Minus,
  Plus,
  ShoppingCart,
  Thermometer,
  Ticket,
  X,
} from 'lucide-react';
import { useLiveClockAndTemp } from '../hooks/useLiveClockAndTemp';
import type { CartItem } from '../types';
import {
  buildPassCartKey,
  buildPassOptionSummary,
  calculatePassCartTotals,
  expandPassCartToOrderCart,
  getPassOptionChoices,
  PASS_KIOSK_ITEMS,
  PASS_TABS,
  type PassCartEntry,
  type PassItemDef,
  type PassTab,
} from '../utils/passConfig';
import {
  advanceSecretTapState,
  FIELD_LIMITS,
  formatOrderNumber,
  formatTickets,
} from '../utils/posLogic';

interface PassKioskViewProps {
  onBackToHome: () => void;
  onSubmitOrder: (
    cart: CartItem[],
    customerLabel: string
  ) => Promise<{ id: string; orderNumber: number }>;
  onRequestStaffAccess?: () => void;
}

function PassCardGraphic({
  item,
  selected,
  compact = false,
}: {
  item: PassItemDef;
  selected: boolean;
  compact?: boolean;
}) {
  const sizeClass = compact ? 'w-10 h-10' : 'w-16 h-16 sm:w-[70px] sm:h-[70px]';

  if (item.optionKind === 'drinks_s_2') {
    return (
      <div
        className={`relative rounded-xl overflow-hidden bg-white flex items-center justify-center shrink-0 ${
          selected ? 'ring-2 ring-white/90 shadow-sm' : 'border border-[#EEF3FB]'
        } ${sizeClass}`}
      >
        <div className="grid grid-cols-2 w-full h-full bg-white">
          <img
            src="/assets/aistudio/image_69dd145f.png"
            alt=""
            className="w-full h-full object-contain scale-[1.08] brightness-[1.03]"
          />
          <img
            src="/assets/aistudio/image_f184c3f1.png"
            alt=""
            className="w-full h-full object-contain scale-[1.08] brightness-[1.03]"
          />
        </div>
        {!compact && (
          <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-t-md bg-[#0038A8] text-white text-[8.5px] font-extrabold leading-none whitespace-nowrap">
            +이용권3
          </span>
        )}
      </div>
    );
  }

  if (item.optionKind === 'food_s_1') {
    return (
      <div
        className={`relative rounded-xl overflow-hidden bg-white flex items-center justify-center shrink-0 ${
          selected ? 'ring-2 ring-white/90 shadow-sm' : 'border border-[#EEF3FB]'
        } ${sizeClass}`}
      >
        <div className="grid grid-cols-2 w-full h-full bg-white">
          <img
            src="/assets/aistudio/image_3475906c.png"
            alt=""
            className="w-full h-full object-cover object-[41%_52%] scale-[1.22]"
          />
          <img
            src="/assets/aistudio/image_52577543.png"
            alt=""
            className="w-full h-full object-cover object-[43%_54%] scale-[1.22]"
          />
        </div>
        {!compact && (
          <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-t-md bg-[#002060] text-white text-[8.5px] font-extrabold leading-none whitespace-nowrap">
            +이용권2
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-2xl flex flex-col items-center justify-center shrink-0 ${
        selected
          ? 'bg-white/15 border border-white/30 text-white'
          : 'bg-[#EFF4FF] border border-[#DCE6F7] text-[#0038A8]'
      } ${sizeClass}`}
    >
      <Ticket className={compact ? 'w-5 h-5 stroke-[2.4]' : 'w-7 h-7 sm:w-8 sm:h-8 stroke-[2.2]'} />
      {!compact && (
        <span
          className={`mt-0.5 text-[10px] font-extrabold tabular-nums leading-none ${
            selected ? 'text-white' : 'text-[#002060]'
          }`}
        >
          {item.passCount}매
        </span>
      )}
    </div>
  );
}

export function PassKioskView({
  onBackToHome,
  onSubmitOrder,
  onRequestStaffAccess,
}: PassKioskViewProps) {
  const { timeLabel, temperatureLabel } = useLiveClockAndTemp();
  const homeTapRef = useRef({ count: 0, lastTapAt: 0 });

  const [activeTab, setActiveTab] = useState<PassTab>('전체');
  const [cart, setCart] = useState<PassCartEntry[]>([]);
  const [customerLabel, setCustomerLabel] = useState('');
  const [error, setError] = useState('');

  // Package option modal state
  const [optionTarget, setOptionTarget] = useState<PassItemDef | null>(null);
  const [optionCounts, setOptionCounts] = useState<Record<string, number>>({});

  // Order confirmation / completion modals
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completedReceipt, setCompletedReceipt] = useState<{
    orderNumber: number;
    totalTickets: number;
    totalItems: number;
  } | null>(null);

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

  const passItems = useMemo(
    () => PASS_KIOSK_ITEMS.filter((i) => i.section === '이용권'),
    []
  );
  const packageItems = useMemo(
    () => PASS_KIOSK_ITEMS.filter((i) => i.section === '패키지'),
    []
  );

  const selectedQtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cart) {
      map.set(entry.pass.id, (map.get(entry.pass.id) ?? 0) + entry.qty);
    }
    return map;
  }, [cart]);

  const totals = useMemo(() => calculatePassCartTotals(cart), [cart]);

  const addEntryToCart = (
    pass: PassItemDef,
    selectedOptions: PassCartEntry['selectedOptions']
  ) => {
    const cartKey = buildPassCartKey(pass.id, selectedOptions);
    const optionSummary = buildPassOptionSummary(selectedOptions) || undefined;

    setCart((prev) => {
      const idx = prev.findIndex((e) => e.cartKey === cartKey);
      if (idx >= 0) {
        return prev.map((e, i) => (i === idx ? { ...e, qty: e.qty + 1 } : e));
      }
      return [...prev, { cartKey, pass, qty: 1, selectedOptions, optionSummary }];
    });
    setError('');
  };

  const handleCardClick = (item: PassItemDef) => {
    if (item.optionKind) {
      setOptionTarget(item);
      setOptionCounts({});
      return;
    }
    addEntryToCart(item, []);
  };

  const updateCartQty = (cartKey: string, nextQty: number) => {
    setCart((prev) =>
      nextQty <= 0
        ? prev.filter((e) => e.cartKey !== cartKey)
        : prev.map((e) => (e.cartKey === cartKey ? { ...e, qty: nextQty } : e))
    );
  };

  const handleConfirmPackageOption = () => {
    if (!optionTarget || !optionTarget.optionKind || !optionTarget.requiredOptionCount) return;
    const choices = getPassOptionChoices(optionTarget.optionKind);
    const selected = choices
      .map((c) => ({
        menuId: c.menuId,
        name: c.name,
        shortName: c.shortName,
        qty: optionCounts[c.menuId] ?? 0,
      }))
      .filter((o) => o.qty > 0);

    const totalPicked = selected.reduce((sum, o) => sum + o.qty, 0);
    if (totalPicked !== optionTarget.requiredOptionCount) return;

    addEntryToCart(optionTarget, selected);
    setOptionTarget(null);
    setOptionCounts({});
  };

  const handleConfirmOrder = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const expandedCart = expandPassCartToOrderCart(cart);
      const res = await onSubmitOrder(expandedCart, customerLabel.trim());
      setCompletedReceipt({
        orderNumber: res.orderNumber,
        totalTickets: totals.totalTickets,
        totalItems: totals.totalItems,
      });
      setCart([]);
      setCustomerLabel('');
      setConfirmOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '주문을 접수하지 못했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderPassCard = (item: PassItemDef) => {
    const selectedQty = selectedQtyById.get(item.id) ?? 0;
    const isSelected = selectedQty > 0;
    const isPackage = item.section === '패키지';

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleCardClick(item)}
        className={`relative rounded-2xl p-3 sm:p-3.5 pt-7 flex flex-col items-center justify-between text-center gap-2 transition-all active:scale-[0.98] ${
          isPackage ? 'min-h-[168px]' : 'min-h-[160px]'
        } ${
          isSelected
            ? 'bg-[#0038A8] text-white border-2 border-[#0038A8] shadow-[0_8px_18px_rgba(0,56,168,0.28)]'
            : 'bg-white text-[#0F1D3A] border border-[#DCE6F7] hover:border-[#0038A8]/45 shadow-[0_3px_10px_rgba(0,32,96,0.06)]'
        }`}
      >
        {item.badge && (
          <span
            className={`absolute top-2 left-2 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold leading-none text-white ${
              item.badge === 'BEST' ? 'bg-[#E11D48]' : 'bg-[#F59E0B]'
            }`}
          >
            {item.badge}
          </span>
        )}

        {isSelected && (
          <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1.5 rounded-full bg-white text-[#0038A8] text-[10px] font-extrabold tabular-nums flex items-center justify-center shadow-sm">
            ×{selectedQty}
          </span>
        )}

        <PassCardGraphic item={item} selected={isSelected} />

        <div className="w-full">
          <h3
            className={`text-xs sm:text-[13px] font-extrabold tracking-tight leading-snug break-keep ${
              isSelected ? 'text-white' : 'text-[#0F1D3A]'
            }`}
          >
            {item.name}
          </h3>
          <p
            className={`text-[10.5px] font-bold mt-0.5 leading-tight ${
              isSelected ? 'text-[#DCE6F7]' : 'text-[#5C7099]'
            }`}
          >
            {item.description}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 tabular-nums">
          <span
            className={`text-xs sm:text-[13px] font-extrabold ${
              isSelected ? 'text-white' : 'text-[#0038A8]'
            }`}
          >
            티켓 {formatTickets(item.ticketCount)}
          </span>
          {isPackage && (
            <span
              className={`text-[9.5px] font-bold ${
                isSelected ? 'text-[#BFD4FD]' : 'text-[#5C7099]'
              }`}
            >
              · 선택
            </span>
          )}
        </div>
      </button>
    );
  };

  const optionChoices = optionTarget?.optionKind
    ? getPassOptionChoices(optionTarget.optionKind)
    : [];
  const totalPickedOptions = optionChoices.reduce(
    (sum, c) => sum + (optionCounts[c.menuId] ?? 0),
    0
  );
  const requiredOptions = optionTarget?.requiredOptionCount ?? 0;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#002F87] via-[#0038A8] to-[#0044CC] flex flex-col items-center justify-between">
      <div className="w-full max-w-[640px] flex-1 flex flex-col px-2.5 sm:px-4 pt-3 pb-3 gap-0">
        {/* 1) Top Header */}
        <header className="flex items-center justify-between gap-3 px-2 sm:px-3 pt-1 pb-2 text-white">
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
                이용권 키오스크
              </h1>
              <p className="text-[11px] font-bold text-[#DCE6F7] tracking-tight mt-0.5">
                MGM 3-9 이용권 · 패키지 주문
              </p>
            </div>
          </div>

          <div
            aria-label={`현재 시각 ${timeLabel}, 현재 온도 ${temperatureLabel}`}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-[#002060]/85 border border-white/20 text-white text-xs sm:text-sm font-extrabold tabular-nums tracking-tight shadow-sm shrink-0 whitespace-nowrap"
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
          </div>
        </header>

        {/* Sub-nav back button */}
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

        {/* 2) Folder-style Category Tabs */}
        <nav aria-label="이용권 카테고리" className="grid grid-cols-3 gap-1 px-0.5 relative z-10">
          {PASS_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`h-11 sm:h-12 text-xs sm:text-sm font-extrabold tracking-tight transition-all rounded-t-2xl ${
                  active
                    ? 'bg-white text-[#0038A8] -mb-[2px] pb-[2px] shadow-[0_-4px_12px_rgba(0,21,64,0.08)]'
                    : 'bg-[#DCE6F7] text-[#5C7099] hover:text-[#0038A8] hover:bg-[#E8EFFB] mt-1'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </nav>

        {/* 3) Main White Container with 이용권 & 패키지 sections */}
        <section
          aria-label="이용권 및 패키지 목록"
          className="bg-white rounded-b-[28px] rounded-tr-[28px] shadow-[0_12px_28px_rgba(0,21,64,0.22)] p-4 sm:p-5 space-y-6 flex-1"
        >
          {(activeTab === '전체' || activeTab === '이용권') && (
            <div>
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#EEF3FB]">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#002060]">
                  이용권
                </h2>
                <span className="text-[11px] font-extrabold text-[#0038A8]">
                  티켓 1장 = 이용권 1매
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {passItems.map(renderPassCard)}
              </div>
            </div>
          )}

          {(activeTab === '전체' || activeTab === '패키지') && (
            <div>
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#EEF3FB]">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#002060]">
                  패키지
                </h2>
                <span className="text-[11px] font-extrabold text-[#0038A8]">
                  이용권 + 매점 메뉴 구성
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {packageItems.map(renderPassCard)}
              </div>
            </div>
          )}
        </section>

        {/* 4) Bottom Selected Cart Panel */}
        <section
          aria-label="선택 메뉴"
          className="mt-3 bg-white rounded-[24px] shadow-[0_10px_24px_rgba(0,21,64,0.24)] p-3.5 sm:p-4"
        >
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-[#002060] tracking-tight">
                선택 메뉴
              </h2>
              {totals.totalItems > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#0038A8] text-[11px] font-extrabold tabular-nums">
                  {totals.totalItems}개
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setCart([])}
              className="text-xs font-extrabold text-[#5C7099] hover:text-[#E11D48] disabled:opacity-35 transition-colors px-2 py-1 rounded-lg hover:bg-[#F3F6FC]"
            >
              비우기
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch">
            {/* Cart strip */}
            <div className="flex-1 min-w-0">
              {cart.length === 0 ? (
                <div className="h-[88px] rounded-2xl border-2 border-dashed border-[#DCE6F7] bg-[#F8FAFE] flex items-center justify-center px-3">
                  <p className="text-xs font-bold text-[#6B7DA0] text-center">
                    위 이용권 · 패키지를 눌러 담아 주세요
                  </p>
                </div>
              ) : (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {cart.map((entry) => (
                    <div
                      key={entry.cartKey}
                      className="relative w-[160px] shrink-0 rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] p-2.5 flex flex-col justify-between gap-2"
                    >
                      <button
                        type="button"
                        aria-label={`${entry.pass.name} 삭제`}
                        onClick={() => updateCartQty(entry.cartKey, 0)}
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white border border-[#DCE6F7] text-[#5C7099] hover:text-[#E11D48] hover:border-[#E11D48] flex items-center justify-center"
                      >
                        <X className="w-3 h-3 stroke-[2.5]" />
                      </button>

                      <div className="flex items-start gap-1.5 pr-4">
                        <PassCardGraphic item={entry.pass} selected={false} compact />
                        <div className="min-w-0 text-left">
                          <p className="text-[10.5px] font-extrabold text-[#0F1D3A] leading-tight line-clamp-2 break-keep">
                            {entry.pass.name}
                          </p>
                          {entry.optionSummary && (
                            <p className="text-[9.5px] font-bold text-[#5C7099] leading-tight line-clamp-1 mt-0.5">
                              {entry.optionSummary}
                            </p>
                          )}
                          <p className="text-[10px] font-extrabold text-[#0038A8] tabular-nums mt-0.5">
                            티켓 {formatTickets(entry.pass.ticketCount * entry.qty)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          aria-label={`${entry.pass.name} 수량 감소`}
                          onClick={() => updateCartQty(entry.cartKey, entry.qty - 1)}
                          className="w-6 h-6 rounded-lg bg-[#0038A8] text-white flex items-center justify-center active:scale-95"
                        >
                          <Minus className="w-3 h-3 stroke-[3]" />
                        </button>
                        <span className="text-xs font-extrabold text-[#002060] tabular-nums">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`${entry.pass.name} 수량 증가`}
                          onClick={() => updateCartQty(entry.cartKey, entry.qty + 1)}
                          className="w-6 h-6 rounded-lg bg-[#0038A8] text-white flex items-center justify-center active:scale-95"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Summary & Order button */}
            <div className="sm:w-[162px] shrink-0 sm:border-l sm:border-[#EEF3FB] sm:pl-3 flex sm:flex-col items-center sm:items-end justify-between gap-2">
              <div className="text-left sm:text-right">
                <p className="text-[11px] font-bold text-[#5C7099]">총 티켓</p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#0038A8] tabular-nums tracking-tight leading-none mt-0.5">
                  티켓 {formatTickets(totals.totalTickets)}
                </p>
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setError('');
                  setConfirmOpen(true);
                }}
                className="flex-1 sm:flex-none sm:w-full h-12 px-4 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#BFD0EE] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
                주문하기
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Package Option Selection Modal */}
      {optionTarget && optionTarget.optionKind && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pass-option-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-4 backdrop-blur-[2px]"
          onClick={() => setOptionTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white overflow-hidden shadow-2xl animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 id="pass-option-title" className="text-lg font-extrabold tracking-tight truncate">
                  {optionTarget.name}
                </h2>
                <p className="text-xs font-semibold text-[#DCE6F7] mt-0.5">
                  {optionTarget.optionKind === 'drinks_s_2'
                    ? '음료(S) 2잔을 선택해 주세요 (중복 가능)'
                    : '음식(S) 1개를 선택해 주세요'}
                </p>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setOptionTarget(null)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#002060]">
                  선택 현황 ({totalPickedOptions}/{requiredOptions})
                </span>
                <span className="text-[#0038A8] tabular-nums">
                  티켓 {formatTickets(optionTarget.ticketCount)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {optionChoices.map((choice) => {
                  const count = optionCounts[choice.menuId] ?? 0;
                  const isRadio = requiredOptions === 1;
                  const picked = count > 0;

                  if (isRadio) {
                    return (
                      <button
                        key={choice.menuId}
                        type="button"
                        onClick={() => setOptionCounts({ [choice.menuId]: 1 })}
                        className={`w-full rounded-2xl p-3 border-2 flex items-center justify-between gap-3 text-left transition-all ${
                          picked
                            ? 'bg-[#EFF4FF] border-[#0038A8]'
                            : 'bg-white border-[#DCE6F7] hover:border-[#0038A8]/45'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#EEF3FB] shrink-0">
                            <img
                              src={choice.image}
                              alt={choice.name}
                              className={`w-full h-full ${
                                choice.fit === 'cover'
                                  ? `object-cover ${choice.positionClass ?? 'object-center'}`
                                  : 'object-contain scale-[1.08]'
                              }`}
                            />
                          </div>
                          <span className="text-sm font-extrabold text-[#0F1D3A] break-keep">
                            {choice.name}
                          </span>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            picked ? 'bg-[#0038A8] text-white' : 'border-2 border-[#BFD4FD]'
                          }`}
                        >
                          {picked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={choice.menuId}
                      className={`w-full rounded-2xl p-3 border-2 flex items-center justify-between gap-3 transition-all ${
                        picked ? 'bg-[#EFF4FF] border-[#0038A8]' : 'bg-white border-[#DCE6F7]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#EEF3FB] shrink-0">
                          <img
                            src={choice.image}
                            alt={choice.name}
                            className="w-full h-full object-contain scale-[1.08]"
                          />
                        </div>
                        <span className="text-sm font-extrabold text-[#0F1D3A] break-keep">
                          {choice.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-label={`${choice.name} 빼기`}
                          disabled={count <= 0}
                          onClick={() =>
                            setOptionCounts((prev) => ({
                              ...prev,
                              [choice.menuId]: Math.max(0, (prev[choice.menuId] ?? 0) - 1),
                            }))
                          }
                          className="w-8 h-8 rounded-xl bg-white border border-[#DCE6F7] disabled:opacity-35 text-[#0038A8] flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                        <span className="w-5 text-center text-sm font-extrabold text-[#002060] tabular-nums">
                          {count}
                        </span>
                        <button
                          type="button"
                          aria-label={`${choice.name} 추가`}
                          disabled={totalPickedOptions >= requiredOptions}
                          onClick={() =>
                            setOptionCounts((prev) => ({
                              ...prev,
                              [choice.menuId]: (prev[choice.menuId] ?? 0) + 1,
                            }))
                          }
                          className="w-8 h-8 rounded-xl bg-[#0038A8] disabled:bg-[#BFD0EE] text-white flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOptionTarget(null)}
                  className="h-12 px-5 rounded-2xl bg-[#EFF4FF] text-[#002060] text-sm font-extrabold"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={totalPickedOptions !== requiredOptions}
                  onClick={handleConfirmPackageOption}
                  className="flex-1 h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#BFD0EE] text-white text-sm font-extrabold"
                >
                  선택 완료 ({totalPickedOptions}/{requiredOptions})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pass-order-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-4 backdrop-blur-[2px]"
          onClick={() => !submitting && setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white overflow-hidden shadow-2xl animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between">
              <h2 id="pass-order-confirm-title" className="text-lg font-extrabold tracking-tight">
                주문 내역 확인
              </h2>
              <button
                type="button"
                aria-label="닫기"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <ul className="divide-y divide-[#EEF3FB] max-h-60 overflow-y-auto">
                {cart.map((entry) => (
                  <li key={entry.cartKey} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-[#0F1D3A] break-keep">
                        {entry.pass.name}{' '}
                        <span className="text-[#0038A8] tabular-nums">×{entry.qty}</span>
                      </p>
                      {entry.optionSummary && (
                        <p className="text-xs font-bold text-[#5C7099] mt-0.5">
                          선택: {entry.optionSummary}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-extrabold text-[#0038A8] tabular-nums shrink-0">
                      티켓 {formatTickets(entry.pass.ticketCount * entry.qty)}
                    </span>
                  </li>
                ))}
              </ul>

              <div>
                <label
                  htmlFor="pass-customer-label"
                  className="block text-xs font-extrabold text-[#002060] mb-1.5"
                >
                  호출명 / 메모 (선택)
                </label>
                <input
                  id="pass-customer-label"
                  type="text"
                  maxLength={FIELD_LIMITS.customerLabelMax}
                  value={customerLabel}
                  onChange={(e) => setCustomerLabel(e.target.value)}
                  placeholder="예: 3학년 9반 김민수"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DCE6F7] bg-[#F8FAFE] text-sm font-bold text-[#0F1D3A] focus:outline-none focus:ring-2 focus:ring-[#0038A8]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-extrabold text-[#E11D48]">
                  {error}
                </p>
              )}

              <div className="rounded-2xl bg-[#EFF4FF] px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#002060]">
                  총 사용 티켓 ({totals.totalItems}개)
                </span>
                <span className="text-lg font-extrabold text-[#0038A8] tabular-nums">
                  티켓 {formatTickets(totals.totalTickets)}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmOpen(false)}
                  className="h-12 px-5 rounded-2xl bg-[#EFF4FF] text-[#002060] text-sm font-extrabold"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmOrder}
                  className="flex-1 h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:opacity-50 text-white text-sm font-extrabold"
                >
                  {submitting ? '접수 중...' : '주문 확정'}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-4 backdrop-blur-[2px]"
          onClick={() => setCompletedReceipt(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-[#EFF4FF] text-[#0038A8] flex items-center justify-center mb-3">
              <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
            </div>
            <h2 className="text-xl font-extrabold text-[#002060] tracking-tight">
              주문이 완료되었습니다
            </h2>
            <p className="text-xs font-bold text-[#5C7099] mt-1">
              카운터에 주문이 전송되었습니다. 티켓을 제출해 주세요.
            </p>

            <div className="my-5 rounded-2xl bg-[#F3F6FC] border border-[#DCE6F7] py-4">
              <p className="text-[11px] font-bold text-[#5C7099]">주문 번호</p>
              <p className="text-4xl font-extrabold text-[#0038A8] tabular-nums tracking-tight mt-0.5">
                {formatOrderNumber(completedReceipt.orderNumber)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
              <div className="rounded-xl bg-[#F8FAFE] py-2.5 px-3">
                <p className="font-bold text-[#5C7099]">주문 수량</p>
                <p className="text-sm font-extrabold text-[#002060] tabular-nums mt-0.5">
                  {completedReceipt.totalItems}개
                </p>
              </div>
              <div className="rounded-xl bg-[#F8FAFE] py-2.5 px-3">
                <p className="font-bold text-[#5C7099]">총 사용 티켓</p>
                <p className="text-sm font-extrabold text-[#0038A8] tabular-nums mt-0.5">
                  티켓 {formatTickets(completedReceipt.totalTickets)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCompletedReceipt(null);
                onBackToHome();
              }}
              className="w-full h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] text-white text-sm font-extrabold"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
