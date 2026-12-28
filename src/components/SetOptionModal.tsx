import { useMemo, useState } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import {
  formatSetOptionSummary,
  getGroupSelectedCount,
  isSetSelectionComplete,
  type KioskMenuItem,
  type SetOptionSpec,
} from '../utils/kioskConfig';
import { formatTickets } from '../utils/posLogic';
import { MenuIllustration } from './MenuIllustration';

interface SetOptionModalProps {
  menu: KioskMenuItem;
  spec: SetOptionSpec;
  onClose: () => void;
  onConfirm: (optionSummary: string) => void;
}

export function SetOptionModal({ menu, spec, onClose, onConfirm }: SetOptionModalProps) {
  const [selections, setSelections] = useState<Record<string, Record<string, number>>>({});

  const complete = useMemo(
    () => isSetSelectionComplete(spec, selections),
    [spec, selections]
  );

  const summary = useMemo(
    () => formatSetOptionSummary(spec, selections),
    [spec, selections]
  );

  const handleSelectSingle = (groupId: string, choiceId: string) => {
    setSelections((prev) => ({
      ...prev,
      [groupId]: { [choiceId]: 1 },
    }));
  };

  const handleAdjustMulti = (
    groupId: string,
    choiceId: string,
    delta: number,
    requiredCount: number
  ) => {
    setSelections((prev) => {
      const groupMap = { ...(prev[groupId] ?? {}) };
      const currentTotal = getGroupSelectedCount(groupMap);
      const currentQty = groupMap[choiceId] ?? 0;

      if (delta > 0 && currentTotal >= requiredCount) return prev;
      const nextQty = Math.max(0, currentQty + delta);
      if (nextQty === 0) {
        delete groupMap[choiceId];
      } else {
        groupMap[choiceId] = nextQty;
      }
      return { ...prev, [groupId]: groupMap };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="set-option-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/65 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] max-h-[90vh] flex flex-col rounded-3xl bg-white overflow-hidden shadow-2xl animate-subtle-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/95 flex items-center justify-center shrink-0">
              <MenuIllustration
                menuId={menu.id}
                name={menu.name}
                category={menu.category}
                className="w-10 h-10"
              />
            </div>
            <div className="min-w-0">
              <h2 id="set-option-title" className="text-lg font-extrabold tracking-tight truncate">
                {menu.name}
              </h2>
              <p className="text-xs font-semibold text-[#DCE6F7] truncate">{menu.description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Option Groups */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 kiosk-scroll">
          {spec.groups.map((group) => {
            const groupCounts = selections[group.id] ?? {};
            const selectedCount = getGroupSelectedCount(groupCounts);
            const remaining = Math.max(0, group.requiredCount - selectedCount);

            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#002060] tracking-tight">
                    {group.title}
                  </h3>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                      remaining === 0
                        ? 'bg-[#10B981] text-white'
                        : 'bg-[#0038A8] text-white'
                    }`}
                  >
                    {remaining === 0 ? '선택 완료' : `${remaining}개 남음`}
                  </span>
                </div>

                {group.allowMultipleSame ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.choices.map((choice) => {
                      const qty = groupCounts[choice.id] ?? 0;
                      const active = qty > 0;
                      return (
                        <div
                          key={choice.id}
                          className={`rounded-2xl border-2 px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'border-[#0038A8] bg-[#EFF4FF]'
                              : 'border-[#DCE6F7] bg-white'
                          }`}
                        >
                          <span className="text-xs font-bold text-[#0F1D3A] leading-tight">
                            {choice.label}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={qty === 0}
                              aria-label={`${choice.label} 빼기`}
                              onClick={() =>
                                handleAdjustMulti(group.id, choice.id, -1, group.requiredCount)
                              }
                              className="w-7 h-7 rounded-lg bg-[#DCE6F7] text-[#0038A8] hover:bg-[#BFD4FD] disabled:opacity-35 flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                            <span className="w-5 text-center text-xs font-extrabold tabular-nums text-[#002060]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={remaining === 0}
                              aria-label={`${choice.label} 추가`}
                              onClick={() =>
                                handleAdjustMulti(group.id, choice.id, 1, group.requiredCount)
                              }
                              className="w-7 h-7 rounded-lg bg-[#0038A8] text-white hover:bg-[#002060] disabled:opacity-35 flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {group.choices.map((choice) => {
                      const active = (groupCounts[choice.id] ?? 0) > 0;
                      return (
                        <button
                          key={choice.id}
                          type="button"
                          onClick={() => handleSelectSingle(group.id, choice.id)}
                          className={`min-h-12 px-3 py-2.5 rounded-2xl border-2 text-left text-xs font-extrabold tracking-tight flex items-center justify-between gap-2 transition-all ${
                            active
                              ? 'bg-[#0038A8] border-[#0038A8] text-white shadow-sm'
                              : 'bg-white border-[#DCE6F7] text-[#0F1D3A] hover:border-[#0038A8]'
                          }`}
                        >
                          <span className="leading-tight">{choice.label}</span>
                          {active && <Check className="w-4 h-4 shrink-0 stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Footer */}
        <div className="border-t border-[#DCE6F7] bg-[#F8FAFE] px-5 py-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#5C7099] truncate pr-2">
              {summary ? `선택: ${summary}` : '모든 옵션을 선택해 주세요'}
            </span>
            <span className="text-[#0038A8] font-extrabold tabular-nums shrink-0">
              티켓 {formatTickets(menu.ticketCount)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 h-12 rounded-2xl bg-[#DCE6F7] hover:bg-[#CBD9F2] text-[#002060] text-sm font-extrabold"
            >
              취소
            </button>
            <button
              type="button"
              disabled={!complete}
              onClick={() => onConfirm(summary)}
              className="flex-1 h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] disabled:cursor-not-allowed text-white text-sm font-extrabold transition-colors"
            >
              장바구니 담기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
