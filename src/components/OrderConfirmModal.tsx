import { CheckCircle2, X } from 'lucide-react';
import type { CartItem } from '../types';
import type { PassCartEntry } from '../utils/passConfig';
import {
  formatOrderNumber,
  formatSeatLabel,
  formatTickets,
  type SeatSelection,
} from '../utils/posLogic';
import { SeatPicker } from './SeatPicker';

interface OrderConfirmModalProps {
  open: boolean;
  passCart: PassCartEntry[];
  concessionCart: CartItem[];
  selectedSeat: SeatSelection;
  onSelectSeat: (seat: SeatSelection) => void;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export function OrderConfirmModal({
  open,
  passCart,
  concessionCart,
  selectedSeat,
  onSelectSeat,
  submitting,
  error,
  onClose,
  onConfirm,
}: OrderConfirmModalProps) {
  if (!open) return null;

  const totalItems =
    passCart.reduce((sum, e) => sum + e.qty, 0) +
    concessionCart.reduce((sum, e) => sum + e.qty, 0);
  const totalTickets =
    passCart.reduce((sum, e) => sum + e.pass.ticketCount * e.qty, 0) +
    concessionCart.reduce((sum, e) => sum + e.menu.ticketCount * e.qty, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shared-order-confirm-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-md max-h-[92vh] rounded-3xl bg-white overflow-hidden shadow-2xl flex flex-col animate-subtle-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <h2 id="shared-order-confirm-title" className="text-lg font-extrabold tracking-tight">
              자리 선택 및 주문 확인
            </h2>
            <p className="text-[11px] font-bold text-[#DCE6F7] mt-0.5">
              앉으신 자리를 고른 뒤 주문 확정을 눌러 주세요
            </p>
          </div>
          <button
            type="button"
            aria-label="닫기"
            disabled={submitting}
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Interactive Seating Chart */}
          <SeatPicker value={selectedSeat} onChange={onSelectSeat} />

          {/* Combined Order Summary */}
          <div className="rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] px-3.5 py-2.5">
            <p className="text-[11px] font-extrabold text-[#5C7099] mb-1.5">
              주문 내역 ({totalItems}개)
            </p>
            <ul className="divide-y divide-[#E7EEF9] max-h-36 overflow-y-auto">
              {passCart.map((entry) => (
                <li
                  key={`cp_${entry.cartKey}`}
                  className="py-1.5 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#0F1D3A] break-keep">
                      {entry.pass.name}{' '}
                      <span className="text-[#0038A8] tabular-nums">×{entry.qty}</span>
                    </p>
                    {entry.optionSummary && (
                      <p className="text-[10.5px] font-bold text-[#5C7099]">
                        선택: {entry.optionSummary}
                      </p>
                    )}
                  </div>
                  <span className="font-extrabold text-[#0038A8] tabular-nums shrink-0">
                    티켓 {formatTickets(entry.pass.ticketCount * entry.qty)}
                  </span>
                </li>
              ))}
              {concessionCart.map((entry) => (
                <li
                  key={`cc_${entry.cartKey ?? entry.menu.id}`}
                  className="py-1.5 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#0F1D3A] break-keep">
                      {entry.menu.name}{' '}
                      <span className="text-[#0038A8] tabular-nums">×{entry.qty}</span>
                    </p>
                    {entry.optionSummary && (
                      <p className="text-[10.5px] font-bold text-[#5C7099]">
                        선택: {entry.optionSummary}
                      </p>
                    )}
                  </div>
                  <span className="font-extrabold text-[#0038A8] tabular-nums shrink-0">
                    티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {error && (
            <p role="alert" className="text-xs font-extrabold text-[#E11D48]">
              {error}
            </p>
          )}

          <div className="rounded-2xl bg-[#EFF4FF] px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#002060]">
              총 사용 티켓 ({totalItems}개)
            </span>
            <span className="text-lg font-extrabold text-[#0038A8] tabular-nums">
              티켓 {formatTickets(totalTickets)}
            </span>
          </div>

          {selectedSeat === null && (
            <p className="text-center text-[11px] font-extrabold text-[#0038A8]">
              위 배치도에서 자리를 선택하면 주문 확정 버튼이 활성화됩니다.
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-12 px-5 rounded-2xl bg-[#EFF4FF] text-[#002060] text-sm font-extrabold"
            >
              취소
            </button>
            <button
              type="button"
              disabled={submitting || selectedSeat === null}
              onClick={onConfirm}
              className="flex-1 h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] disabled:cursor-not-allowed text-white text-sm font-extrabold transition-colors"
            >
              {submitting ? '접수 중...' : '주문 확정'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface OrderCompletedModalProps {
  receipt: {
    orderNumber: number;
    totalTickets: number;
    totalItems: number;
    seat: SeatSelection;
  } | null;
  onClose: () => void;
}

export function OrderCompletedModal({ receipt, onClose }: OrderCompletedModalProps) {
  if (!receipt) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-4 backdrop-blur-[2px]"
      onClick={onClose}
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

        <div className="my-5 rounded-2xl bg-[#F3F6FC] border border-[#DCE6F7] py-4 px-4 flex items-center justify-center gap-4">
          <div>
            <p className="text-[11px] font-bold text-[#5C7099]">주문 번호</p>
            <p className="text-4xl font-extrabold text-[#0038A8] tabular-nums tracking-tight mt-0.5">
              {formatOrderNumber(receipt.orderNumber)}
            </p>
          </div>
          {receipt.seat !== null && (
            <>
              <div className="w-px h-12 bg-[#DCE6F7]" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-bold text-[#5C7099]">자리</p>
                <p className="text-2xl font-black text-[#002060] tracking-tight mt-1">
                  {receipt.seat === 'takeout' ? '포장' : `${receipt.seat}번`}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
          <div className="rounded-xl bg-[#F8FAFE] py-2.5 px-3">
            <p className="font-bold text-[#5C7099]">주문 수량</p>
            <p className="text-sm font-extrabold text-[#002060] tabular-nums mt-0.5">
              {receipt.totalItems}개
            </p>
          </div>
          <div className="rounded-xl bg-[#F8FAFE] py-2.5 px-3">
            <p className="font-bold text-[#5C7099]">총 사용 티켓</p>
            <p className="text-sm font-extrabold text-[#0038A8] tabular-nums mt-0.5">
              티켓 {formatTickets(receipt.totalTickets)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] text-white text-sm font-extrabold"
        >
          확인
        </button>
      </div>
    </div>
  );
}
