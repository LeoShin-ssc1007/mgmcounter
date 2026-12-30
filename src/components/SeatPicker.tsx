import { Check, Lock, ShoppingBag, Store, User } from 'lucide-react';
import type { TableState } from '../types';
import {
  formatSeatLabel,
  getTableRecommendedCapacity,
  isTableOccupied,
  type SeatNumber,
  type SeatSelection,
} from '../utils/posLogic';

interface SeatPickerProps {
  value: SeatSelection;
  onChange: (seat: SeatSelection) => void;
  occupiedTables?: Map<SeatNumber, TableState>;
}

function GuestIcons({
  count,
  iconClassName,
  textClassName,
}: {
  count: number;
  iconClassName: string;
  textClassName: string;
}) {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) return null;
  const visibleIcons = safeCount > 6 ? 5 : safeCount;
  const overflow = safeCount - visibleIcons;

  return (
    <span
      className={`inline-flex items-center justify-center gap-0.5 flex-wrap leading-none ${textClassName}`}
      aria-label={`체크된 인원 ${safeCount}명`}
    >
      <span className="inline-flex items-center -space-x-0.5">
        {Array.from({ length: visibleIcons }).map((_, idx) => (
          <User key={idx} className={iconClassName} />
        ))}
      </span>
      {overflow > 0 && <span className="text-[9px] font-black tabular-nums">+{overflow}</span>}
      <span className="text-[10px] font-extrabold tabular-nums ml-0.5">{safeCount}명</span>
    </span>
  );
}

/**
 * Interactive seating chart matching the MGM 3-9 hand-drawn floor plan:
 *   Left column (top → bottom):   3, 2, 1 (4인용 권장)
 *   Right column (staggered):     5, 4 (2인용 권장), 카운터 (bottom-right)
 */
export function SeatPicker({ value, onChange, occupiedTables }: SeatPickerProps) {
  const renderTable = (num: SeatNumber) => {
    const state = occupiedTables?.get(num);
    const occupied = isTableOccupied(occupiedTables, num);
    const selected = !occupied && value === num;
    const capacity = getTableRecommendedCapacity(num);
    const guestCount = occupied ? Math.max(0, Math.floor(state?.guestCount ?? 0)) : 0;

    return (
      <button
        type="button"
        disabled={occupied}
        data-testid={`seat-table-${num}`}
        onClick={() => {
          if (!occupied) onChange(num);
        }}
        aria-pressed={selected}
        aria-disabled={occupied}
        aria-label={
          occupied
            ? `${num}번 테이블 (${capacity.label}) 사용 중${guestCount > 0 ? ` ${guestCount}명` : ''} (선택 불가)`
            : `${num}번 테이블 (${capacity.label}) 선택`
        }
        className={`relative w-full min-h-[82px] sm:min-h-[88px] px-2 py-2 rounded-2xl border-2 flex flex-col items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#3182F6]/25 ${
          occupied
            ? 'bg-[#F2F4F6] border-[#D1D6DB] text-[#6B7684] cursor-not-allowed'
            : selected
            ? 'bg-[#3182F6] border-[#1B64DA] text-white shadow-[0_8px_18px_rgba(49,130,246,0.28)] active:scale-[0.97]'
            : 'bg-white border-[#E5E8EB] hover:border-[#3182F6] text-[#191F28] shadow-[0_2px_8px_rgba(25,31,40,0.04)] active:scale-[0.97]'
        }`}
      >
        {selected && (
          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white text-[#3182F6] flex items-center justify-center shadow-sm">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        )}
        {occupied && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#D1D6DB] text-[#4E5968] flex items-center justify-center"
          >
            <Lock className="w-3 h-3 stroke-[2.5]" />
          </span>
        )}

        <div className="flex items-baseline gap-0.5 leading-none">
          <span className="text-2xl sm:text-[26px] font-black tabular-nums">{num}</span>
          <span
            className={`text-[11px] font-bold ${
              occupied ? 'text-[#8B95A1]' : selected ? 'text-[#DBEAFE]' : 'text-[#6B7684]'
            }`}
          >
            번
          </span>
        </div>

        <span
          className={`text-[10px] font-bold mt-0.5 leading-none ${
            occupied ? 'text-[#8B95A1]' : selected ? 'text-[#DBEAFE]' : 'text-[#6B7684]'
          }`}
        >
          {capacity.label}
        </span>

        {occupied && guestCount > 0 ? (
          <div className="mt-1 flex flex-col items-center gap-0.5">
            <span className="text-[10px] font-extrabold text-[#4E5968] leading-none">사용 중</span>
            <GuestIcons
              count={guestCount}
              iconClassName="w-3 h-3 stroke-[2.5]"
              textClassName="text-[#4E5968]"
            />
          </div>
        ) : (
          <span
            className={`text-[10px] font-extrabold mt-1 leading-none ${
              occupied
                ? 'text-[#6B7684]'
                : selected
                ? 'text-white'
                : 'text-[#059669]'
            }`}
          >
            {occupied ? '사용 중' : selected ? '선택됨' : '빈 테이블'}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-extrabold text-[#191F28]">
          좌석 선택 (배치도에서 자리를 눌러 주세요)
        </span>
        <span
          className={`text-xs font-extrabold tabular-nums ${
            value !== null ? 'text-[#3182F6]' : 'text-[#8B95A1]'
          }`}
        >
          {value !== null ? `선택: ${formatSeatLabel(value)}` : '미선택'}
        </span>
      </div>

      {/* Compact availability legend */}
      <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-[#6B7684]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-white border-2 border-[#E5E8EB]" aria-hidden="true" />
          빈 테이블
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#3182F6] border border-[#1B64DA]" aria-hidden="true" />
          내 선택
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#F2F4F6] border-2 border-[#D1D6DB]" aria-hidden="true" />
          사용 중 (선택 불가)
        </span>
      </div>

      {/* Floor Plan Container matching attached sketch */}
      <div
        role="group"
        aria-label="부스 좌석 배치도"
        className="relative rounded-2xl bg-[#F9FAFB] border border-[#E5E8EB] p-3.5 sm:p-4"
      >
        {/* Subtle vertical aisle walkway line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 bottom-4 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[#D1D6DB]"
        />

        {/* Staggered 2-column grid matching notebook layout:
            Left: 3 (top), 2 (mid), 1 (bottom) - 4인용 권장
            Right: 5 (upper-mid), 4 (lower-mid) - 2인용 권장, 카운터 (bottom) */}
        <div className="relative grid grid-cols-2 gap-x-6 sm:gap-x-9 items-stretch">
          {/* Left column: 3, 2, 1 */}
          <div className="flex flex-col justify-between gap-3.5 sm:gap-4">
            {renderTable(3)}
            {renderTable(2)}
            {renderTable(1)}
          </div>

          {/* Right column: 5 (upper-mid), 4 (lower-mid), 카운터 (bottom) */}
          <div className="flex flex-col justify-between gap-3.5 sm:gap-4 pt-7 sm:pt-9">
            {renderTable(5)}
            {renderTable(4)}
            <div
              aria-label="카운터 위치"
              className="w-full min-h-[82px] sm:min-h-[88px] rounded-2xl bg-[#191F28] text-white border-2 border-[#191F28] flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Store className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span className="text-base sm:text-lg font-extrabold tracking-tight">카운터</span>
            </div>
          </div>
        </div>
      </div>

      {/* Takeout / No-seat option */}
      <button
        type="button"
        onClick={() => onChange('takeout')}
        aria-pressed={value === 'takeout'}
        className={`w-full h-11 rounded-xl border-2 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-all ${
          value === 'takeout'
            ? 'bg-[#3182F6] border-[#1B64DA] text-white shadow-sm'
            : 'bg-white border-[#E5E8EB] hover:border-[#3182F6]/50 text-[#4E5968] hover:text-[#191F28]'
        }`}
      >
        <ShoppingBag className="w-4 h-4 shrink-0" />
        <span>포장 / 자리 없음 (서서 대기)</span>
        {value === 'takeout' && <Check className="w-4 h-4 stroke-[3] ml-0.5" />}
      </button>
    </div>
  );
}
