import { Check, Lock, ShoppingBag, Store } from 'lucide-react';
import type { TableState } from '../types';
import {
  formatSeatLabel,
  isTableOccupied,
  type SeatNumber,
  type SeatSelection,
} from '../utils/posLogic';

interface SeatPickerProps {
  value: SeatSelection;
  onChange: (seat: SeatSelection) => void;
  occupiedTables?: Map<SeatNumber, TableState>;
}

/**
 * Interactive seating chart matching the MGM 3-9 hand-drawn floor plan:
 *   Left column (top → bottom):   3, 2, 1
 *   Right column (staggered):     5 (between 3 & 2), 4 (between 2 & 1), 카운터 (bottom-right)
 */
export function SeatPicker({ value, onChange, occupiedTables }: SeatPickerProps) {
  const renderTable = (num: SeatNumber) => {
    const occupied = isTableOccupied(occupiedTables, num);
    const selected = !occupied && value === num;

    return (
      <button
        type="button"
        disabled={occupied}
        onClick={() => {
          if (!occupied) onChange(num);
        }}
        aria-pressed={selected}
        aria-disabled={occupied}
        aria-label={occupied ? `${num}번 테이블 사용 중 (선택 불가)` : `${num}번 테이블 선택`}
        className={`relative w-full h-[72px] sm:h-[78px] rounded-2xl border-2 flex flex-col items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0038A8]/25 ${
          occupied
            ? 'bg-[#E9EEF7] border-[#CBD5E1] text-[#64748B] cursor-not-allowed'
            : selected
            ? 'bg-[#0038A8] border-[#002060] text-white shadow-[0_8px_18px_rgba(0,56,168,0.3)] active:scale-[0.97]'
            : 'bg-white border-[#BFD4FD] hover:border-[#0038A8] text-[#002060] shadow-[0_3px_8px_rgba(0,32,96,0.06)] active:scale-[0.97]'
        }`}
      >
        {selected && (
          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white text-[#0038A8] flex items-center justify-center shadow-sm">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        )}
        {occupied && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#CBD5E1] text-[#475569] flex items-center justify-center"
          >
            <Lock className="w-3 h-3 stroke-[2.5]" />
          </span>
        )}
        <span className="text-2xl sm:text-[26px] font-black leading-none tabular-nums">
          {num}
        </span>
        <span
          className={`text-[10px] font-extrabold mt-1 leading-none ${
            occupied
              ? 'text-[#64748B]'
              : selected
              ? 'text-[#DCE6F7]'
              : 'text-[#16794C]'
          }`}
        >
          {occupied ? '사용 중' : selected ? '선택됨' : '빈 테이블'}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-extrabold text-[#002060]">
          좌석 선택 (배치도에서 자리를 눌러 주세요)
        </span>
        <span
          className={`text-xs font-extrabold tabular-nums ${
            value !== null ? 'text-[#0038A8]' : 'text-[#6B7DA0]'
          }`}
        >
          {value !== null ? `선택: ${formatSeatLabel(value)}` : '미선택'}
        </span>
      </div>

      {/* Compact availability legend */}
      <div className="flex items-center gap-3 text-[11px] font-bold text-[#5C7099]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-white border-2 border-[#BFD4FD]" aria-hidden="true" />
          빈 테이블
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#0038A8] border border-[#002060]" aria-hidden="true" />
          내 선택
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#E9EEF7] border-2 border-[#CBD5E1]" aria-hidden="true" />
          사용 중 (선택 불가)
        </span>
      </div>

      {/* Floor Plan Container matching attached sketch */}
      <div
        role="group"
        aria-label="부스 좌석 배치도"
        className="relative rounded-2xl bg-[#F3F6FC] border-2 border-[#DCE6F7] p-3.5 sm:p-4"
      >
        {/* Subtle vertical aisle walkway line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 bottom-4 left-1/2 -translate-x-1/2 border-l-2 border-dashed border-[#CBD9F2]"
        />

        {/* Staggered 2-column grid matching notebook layout:
            Left: 3 (top), 2 (mid), 1 (bottom)
            Right: 5 (between 3 & 2), 4 (between 2 & 1), 카운터 (bottom) */}
        <div className="relative grid grid-cols-2 gap-x-6 sm:gap-x-9 items-stretch">
          {/* Left column: 3, 2, 1 */}
          <div className="flex flex-col justify-between gap-4 sm:gap-5">
            {renderTable(3)}
            {renderTable(2)}
            {renderTable(1)}
          </div>

          {/* Right column: 5 (upper-mid), 4 (lower-mid), 카운터 (bottom) */}
          <div className="flex flex-col justify-between gap-4 sm:gap-5 pt-7 sm:pt-9">
            {renderTable(5)}
            {renderTable(4)}
            <div
              aria-label="카운터 위치"
              className="w-full h-[72px] sm:h-[78px] rounded-2xl bg-[#002060] text-white border-2 border-[#001540] flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Store className="w-4 h-4 text-[#93C5FD] shrink-0" />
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
            ? 'bg-[#0038A8] border-[#002060] text-white shadow-sm'
            : 'bg-white border-[#DCE6F7] hover:border-[#0038A8]/50 text-[#5C7099] hover:text-[#002060]'
        }`}
      >
        <ShoppingBag className="w-4 h-4 shrink-0" />
        <span>포장 / 자리 없음 (서서 대기)</span>
        {value === 'takeout' && <Check className="w-4 h-4 stroke-[3] ml-0.5" />}
      </button>
    </div>
  );
}
