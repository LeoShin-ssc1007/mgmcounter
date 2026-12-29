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
  const sizeClass = 'w-14 h-14 sm:w-[74px] sm:h-[74px] lg:w-24 lg:h-24';

  if (item.optionKind === 'drinks_s_2') {
    return (
      <div
        className={`relative rounded-2xl overflow-hidden bg-white flex items-center justify-center shrink-0 border ${
          selected ? 'border-white/30' : 'border-[#E5E8EB]'
        } ${sizeClass}`}
      >
        <div className="grid grid-cols-2 w-full h-full bg-white">
          <img
            src="/assets/aistudio/image_69dd145f.png"
            alt=""
            className="w-full h-full object-contain scale-[1.08]"
          />
          <img
            src="/assets/aistudio/image_f184c3f1.png"
            alt=""
            className="w-full h-full object-contain scale-[1.08]"
          />
        </div>
        <span className="absolute bottom-0 inset-x-0 py-0.5 bg-[#3182F6] text-white text-[8.5px] font-bold leading-none text-center">
          +이용권3
        </span>
      </div>
    );
  }

  if (item.optionKind === 'food_s_1') {
    return (
      <div
        className={`relative rounded-2xl overflow-hidden bg-white flex items-center justify-center shrink-0 border ${
          selected ? 'border-white/30' : 'border-[#E5E8EB]'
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
        <span className="absolute bottom-0 inset-x-0 py-0.5 bg-[#191F28] text-white text-[8.5px] font-bold leading-none text-center">
          +이용권2
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-2xl flex flex-col items-center justify-center shrink-0 ${
        selected
          ? 'bg-white/20 text-white'
          : 'bg-[#E8F3FF] text-[#3182F6]'
      } ${sizeClass}`}
    >
      <Ticket className="w-6 h-6 sm:w-8 sm:h-8 stroke-[2.2]" />
      <span
        className={`mt-0.5 text-[10px] font-extrabold tabular-nums leading-none ${
          selected ? 'text-white' : 'text-[#191F28]'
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
        className={`relative rounded-2xl p-2.5 sm:p-5 lg:p-6 flex sm:flex-col items-center sm:items-center justify-between sm:justify-center text-left sm:text-center gap-3 sm:gap-3 lg:min-h-[280px] transition-all active:scale-[0.985] border ${
          isSelected
            ? 'bg-[#3182F6] text-white border-[#3182F6] shadow-[0_8px_20px_rgba(49,130,246,0.25)]'
            : 'bg-[#F9FAFB] hover:bg-white text-[#191F28] border-[#E5E8EB] hover:border-[#3182F6]'
        }`}
      >
        {item.badge && (
          <span
            className={`hidden sm:inline-block absolute top-2.5 left-2.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold leading-none ${
              isSelected
                ? 'bg-white/20 text-white'
                : item.badge === 'BEST'
                ? 'bg-[#FFF0F1] text-[#E11D48]'
                : 'bg-[#FFF8E6] text-[#B45309]'
            }`}
          >
            {item.badge}
          </span>
        )}

        {isSelected && (
          <span className="absolute top-2 right-2 min-w-5 h-5 px-1.5 rounded-full bg-white text-[#3182F6] text-[10px] font-extrabold tabular-nums flex items-center justify-center">
            ×{selectedQty}
          </span>
        )}

        <div className="flex sm:flex-col items-center gap-3 sm:gap-2.5 min-w-0">
          <PassCardGraphic item={item} selected={isSelected} />
          <div className="min-w-0">
            <h3
              className={`text-sm font-extrabold tracking-tight leading-snug break-keep ${
                isSelected ? 'text-white' : 'text-[#191F28]'
              }`}
            >
              {item.name}
            </h3>
            <p
              className={`text-[11px] font-medium mt-0.5 leading-tight ${
                isSelected ? 'text-[#DCEBFF]' : 'text-[#6B7684]'
              }`}
            >
              {item.description}
            </p>
          </div>
        </div>

        <div className="shrink-0 sm:mt-1 inline-flex items-center gap-1 tabular-nums">
          <span
            className={`text-xs sm:text-sm font-extrabold whitespace-nowrap ${
              isSelected ? 'text-white' : 'text-[#3182F6]'
            }`}
          >
            티켓 {formatTickets(item.ticketCount)}
          </span>
          {isPackage && (
            <span
              className={`hidden sm:inline text-[10px] font-semibold ${
                isSelected ? 'text-[#DCEBFF]' : 'text-[#8B95A1]'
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
    <div className="h-dvh w-full overflow-hidden bg-[#F2F4F6] text-[#191F28] flex flex-col">
      <div className="w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col px-3 sm:px-5 pt-2.5 sm:pt-3.5 pb-2.5 sm:pb-3.5 gap-2.5">
        {/* 1) Header */}
        <header className="shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleHomeLogoTap}
              aria-label="집 모양 홈 아이콘"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#3182F6] hover:bg-[#1B64DA] active:scale-95 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(49,130,246,0.25)] transition-all shrink-0"
            >
              <Home className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={onBackToHome}
              aria-label="처음 화면으로"
              className="h-9 px-2.5 sm:px-3 rounded-xl bg-white hover:bg-[#F9FAFB] border border-[#E5E8EB] text-[#4E5968] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">처음</span>
            </button>
            <h1 className="text-base sm:text-xl font-extrabold tracking-tight leading-none text-[#191F28] whitespace-nowrap">
              이용권 키오스크
            </h1>
          </div>

          <div
            aria-label={`현재 시각 ${timeLabel}, 현재 온도 ${temperatureLabel}`}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-[#E5E8EB] text-[#191F28] text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-[#3182F6] shrink-0" />
            <span>{timeLabel}</span>
            <span aria-hidden="true" className="w-px h-3 bg-[#E5E8EB]" />
            <Thermometer className="w-3.5 h-3.5 text-[#3182F6] shrink-0" />
            <span>{temperatureLabel}</span>
          </div>
        </header>

        {/* 2) Segmented Tabs */}
        <nav
          aria-label="이용권 카테고리"
          className="shrink-0 inline-flex self-start p-1 rounded-2xl bg-[#E5E8EB]/80 gap-1"
        >
          {PASS_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 sm:px-5 h-9 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-white text-[#191F28] shadow-[0_2px_8px_rgba(25,31,40,0.08)]'
                    : 'text-[#6B7684] hover:text-[#191F28]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </nav>

        {/* 3) Main Surface (side-by-side in landscape, clean stack in portrait) */}
        <section
          aria-label="이용권 및 패키지 목록"
          className="flex-1 min-h-0 bg-white rounded-3xl border border-[#E5E8EB] shadow-[0_6px_24px_rgba(25,31,40,0.04)] p-3 sm:p-5 overflow-y-auto kiosk-scroll flex flex-col justify-center"
        >
          <div
            className={`grid gap-4 sm:gap-6 ${
              activeTab === '전체' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
            }`}
          >
            {(activeTab === '전체' || activeTab === '이용권') && (
              <div className={activeTab === '전체' ? 'lg:col-span-7' : ''}>
                <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#191F28]">
                    이용권
                  </h2>
                  <span className="text-[11px] font-semibold text-[#8B95A1]">
                    티켓 1장 = 이용권 1매
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                  {passItems.map(renderPassCard)}
                </div>
              </div>
            )}

            {(activeTab === '전체' || activeTab === '패키지') && (
              <div
                className={
                  activeTab === '전체'
                    ? 'lg:col-span-5 lg:border-l lg:border-[#F2F4F6] lg:pl-6'
                    : ''
                }
              >
                <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-3">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#191F28]">
                    패키지
                  </h2>
                  <span className="text-[11px] font-semibold text-[#8B95A1]">
                    이용권 + 매점 메뉴
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                  {packageItems.map(renderPassCard)}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4) Shared Bottom Cart */}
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

      {/* Package Option Modal */}
      {optionTarget && optionTarget.optionKind && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pass-option-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191F28]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setOptionTarget(null)}
        >
          <div
            className="w-full max-w-md max-h-[92dvh] rounded-3xl bg-white overflow-hidden shadow-2xl flex flex-col animate-subtle-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-5 pb-3 border-b border-[#F2F4F6] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="pass-option-title" className="text-lg font-extrabold tracking-tight text-[#191F28] truncate">
                  {optionTarget.name}
                </h2>
                <p className="text-xs font-medium text-[#6B7684] mt-0.5">
                  {optionTarget.optionKind === 'drinks_s_2'
                    ? '음료(S) 2잔을 선택해 주세요 (중복 가능)'
                    : '음식(S) 1개를 선택해 주세요'}
                </p>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setOptionTarget(null)}
                className="p-1.5 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-[#4E5968]">
                  선택 현황 ({totalPickedOptions}/{requiredOptions})
                </span>
                <span className="text-[#3182F6] tabular-nums">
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
                            ? 'bg-[#E8F3FF] border-[#3182F6]'
                            : 'bg-white border-[#E5E8EB] hover:border-[#3182F6]/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#F2F4F6] shrink-0">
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
                          <span className="text-sm font-bold text-[#191F28] break-keep">
                            {choice.name}
                          </span>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            picked ? 'bg-[#3182F6] text-white' : 'border-2 border-[#D1D6DB]'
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
                        picked ? 'bg-[#E8F3FF] border-[#3182F6]' : 'bg-white border-[#E5E8EB]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#F2F4F6] shrink-0">
                          <img
                            src={choice.image}
                            alt={choice.name}
                            className="w-full h-full object-contain scale-[1.08]"
                          />
                        </div>
                        <span className="text-sm font-bold text-[#191F28] break-keep">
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
                          className="w-8 h-8 rounded-xl bg-white border border-[#E5E8EB] disabled:opacity-35 text-[#191F28] flex items-center justify-center"
                        >
                          <Minus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                        <span className="w-5 text-center text-sm font-extrabold text-[#191F28] tabular-nums">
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
                          className="w-8 h-8 rounded-xl bg-[#3182F6] disabled:bg-[#B0D0FF] text-white flex items-center justify-center"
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
                  className="h-12 px-5 rounded-2xl bg-[#F2F4F6] text-[#4E5968] text-sm font-bold"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={totalPickedOptions !== requiredOptions}
                  onClick={handleConfirmPackageOption}
                  className="flex-1 h-12 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] disabled:bg-[#B0D0FF] text-white text-sm font-bold transition-colors"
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
