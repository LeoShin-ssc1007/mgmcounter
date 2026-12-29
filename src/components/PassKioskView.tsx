import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Home,
  Minus,
  Plus,
  Thermometer,
  Ticket,
  X,
} from 'lucide-react';
import { useLiveClockAndTemp } from '../hooks/useLiveClockAndTemp';
import type { CartItem } from '../types';
import {
  buildPassCartKey,
  buildPassOptionSummary,
  getPassOptionChoices,
  PASS_KIOSK_ITEMS,
  PASS_TABS,
  type PassCartEntry,
  type PassItemDef,
  type PassTab,
} from '../utils/passConfig';
import { advanceSecretTapState, formatTickets } from '../utils/posLogic';
import { SharedCartStrip } from './SharedCartStrip';

interface PassKioskViewProps {
  onBackToHome: () => void;
  onRequestStaffAccess?: () => void;
  passCart: PassCartEntry[];
  concessionCart: CartItem[];
  onAddPassEntry: (
    pass: PassItemDef,
    selectedOptions: PassCartEntry['selectedOptions']
  ) => void;
  onUpdatePassQty: (cartKey: string, nextQty: number) => void;
  onUpdateConcessionQty: (cartKey: string, delta: number) => void;
  onRemoveConcession: (cartKey: string) => void;
  onClearAllCart: () => void;
  onOpenCheckout: () => void;
  error?: string;
}

function PassCardGraphic({
  item,
  selected,
}: {
  item: PassItemDef;
  selected: boolean;
}) {
  const sizeClass = 'w-16 h-16 sm:w-[70px] sm:h-[70px]';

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
        <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-t-md bg-[#0038A8] text-white text-[8.5px] font-extrabold leading-none whitespace-nowrap">
          +이용권3
        </span>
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
        <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-t-md bg-[#002060] text-white text-[8.5px] font-extrabold leading-none whitespace-nowrap">
          +이용권2
        </span>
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
      <Ticket className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.2]" />
      <span
        className={`mt-0.5 text-[10px] font-extrabold tabular-nums leading-none ${
          selected ? 'text-white' : 'text-[#002060]'
        }`}
      >
        {item.passCount}매
      </span>
    </div>
  );
}

export function PassKioskView({
  onBackToHome,
  onRequestStaffAccess,
  passCart,
  concessionCart,
  onAddPassEntry,
  onUpdatePassQty,
  onUpdateConcessionQty,
  onRemoveConcession,
  onClearAllCart,
  onOpenCheckout,
  error,
}: PassKioskViewProps) {
  const { timeLabel, temperatureLabel } = useLiveClockAndTemp();
  const homeTapRef = useRef({ count: 0, lastTapAt: 0 });

  const [activeTab, setActiveTab] = useState<PassTab>('전체');
  const [optionTarget, setOptionTarget] = useState<PassItemDef | null>(null);
  const [optionCounts, setOptionCounts] = useState<Record<string, number>>({});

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
    for (const entry of passCart) {
      map.set(entry.pass.id, (map.get(entry.pass.id) ?? 0) + entry.qty);
    }
    return map;
  }, [passCart]);

  const handleCardClick = (item: PassItemDef) => {
    if (item.optionKind) {
      setOptionTarget(item);
      setOptionCounts({});
      return;
    }
    onAddPassEntry(item, []);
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

    // Reference key/summary helpers here just to ensure valid non-empty keys
    void buildPassCartKey(optionTarget.id, selected);
    void buildPassOptionSummary(selected);

    onAddPassEntry(optionTarget, selected);
    setOptionTarget(null);
    setOptionCounts({});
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

        {/* 4) Shared Bottom Selected Cart Panel */}
        <SharedCartStrip
          passCart={passCart}
          concessionCart={concessionCart}
          emptyMessage="위 이용권 · 패키지를 눌러 담아 주세요"
          onUpdatePassQty={onUpdatePassQty}
          onUpdateConcessionQty={onUpdateConcessionQty}
          onRemoveConcession={onRemoveConcession}
          onClearAll={onClearAllCart}
          onCheckout={onOpenCheckout}
          error={error}
        />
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
    </div>
  );
}
