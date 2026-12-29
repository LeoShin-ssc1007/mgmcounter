import { AlertTriangle, X } from 'lucide-react';
import type { CartItem, TableState } from '../types';
import type { PassCartEntry } from '../utils/passConfig';
import {
  formatOrderNumber,
  formatTickets,
  type SeatNumber,
  type SeatSelection,
} from '../utils/posLogic';
import { SeatPicker } from './SeatPicker';

interface OrderConfirmModalProps {
  open: boolean;
  passCart: PassCartEntry[];
  concessionCart: CartItem[];
  selectedSeat: SeatSelection;
  onSelectSeat: (seat: SeatSelection) => void;
  occupiedTables?: Map<SeatNumber, TableState>;
  seatConflictNotice?: string;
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
  occupiedTables,
  seatConflictNotice,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191F28]/45 p-3 sm:p-4 backdrop-blur-[2px]"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-md max-h-[94dvh] rounded-3xl bg-white overflow-hidden shadow-[0_20px_60px_rgba(25,31,40,0.22)] flex flex-col animate-subtle-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-3 border-b border-[#F2F4F6] flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 id="shared-order-confirm-title" className="text-lg font-extrabold tracking-tight text-[#191F28]">
              자리 선택 및 주문 확인
            </h2>
            <p className="text-xs font-medium text-[#6B7684] mt-0.5">
              앉으신 자리를 고른 뒤 주문 확정을 눌러 주세요
            </p>
          </div>
          <button
            type="button"
            aria-label="닫기"
            disabled={submitting}
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 kiosk-scroll">
          <SeatPicker
            value={selectedSeat}
            onChange={onSelectSeat}
            occupiedTables={occupiedTables}
          />

          {seatConflictNotice && (
            <div
              role="alert"
              className="rounded-2xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs font-bold text-[#B42318]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{seatConflictNotice}</span>
            </div>
          )}

          {/* Combined Order Summary */}
          <div className="rounded-2xl border border-[#E5E8EB] bg-[#F9FAFB] px-3.5 py-2.5">
            <p className="text-[11px] font-bold text-[#6B7684] mb-1.5">
              주문 내역 ({totalItems}개)
            </p>
            <ul className="divide-y divide-[#ECEFF2] max-h-32 overflow-y-auto kiosk-scroll">
              {passCart.map((entry) => (
                <li
                  key={`cp_${entry.cartKey}`}
                  className="py-1.5 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#191F28] break-keep">
                      {entry.pass.name}{' '}
                      <span className="text-[#3182F6] tabular-nums">×{entry.qty}</span>
                    </p>
                    {entry.optionSummary && (
                      <p className="text-[10.5px] font-medium text-[#6B7684]">
                        선택: {entry.optionSummary}
                      </p>
                    )}
                  </div>
                  <span className="font-extrabold text-[#3182F6] tabular-nums shrink-0">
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
                    <p className="font-bold text-[#191F28] break-keep">
                      {entry.menu.name}{' '}
                      <span className="text-[#3182F6] tabular-nums">×{entry.qty}</span>
                    </p>
                    {entry.optionSummary && (
                      <p className="text-[10.5px] font-medium text-[#6B7684]">
                        선택: {entry.optionSummary}
                      </p>
                    )}
                  </div>
                  <span className="font-extrabold text-[#3182F6] tabular-nums shrink-0">
                    티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-[#DC2626]">
              {error}
            </p>
          )}

          <div className="rounded-2xl bg-[#E8F3FF] px-4 py-3 flex items-center justify-between">
            <span className="text-xs font-bold text-[#191F28]">
              총 사용 티켓 ({totalItems}개)
            </span>
            <span className="text-lg font-extrabold text-[#3182F6] tabular-nums">
              티켓 {formatTickets(totalTickets)}
            </span>
          </div>

          {selectedSeat === null && (
            <p className="text-center text-[11px] font-semibold text-[#6B7684]">
              위 배치도에서 자리를 선택하면 주문 확정 버튼이 활성화됩니다.
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-12 px-5 rounded-2xl bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968] text-sm font-bold transition-colors"
            >
              취소
            </button>
            <button
              type="button"
              disabled={submitting || selectedSeat === null}
              onClick={onConfirm}
              className="flex-1 h-12 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] disabled:bg-[#B0D0FF] disabled:cursor-not-allowed text-white text-sm font-bold transition-colors"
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
    orderId: string;
    orderNumber: number;
    totalTickets: number;
    totalItems: number;
    seat: SeatSelection;
  } | null;
  isPaid: boolean;
  onClose: () => void;
}

export function OrderCompletedModal({ receipt, isPaid, onClose }: OrderCompletedModalProps) {
  if (!receipt) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid={isPaid ? 'payment-complete-modal' : 'order-waiting-modal'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2F4F6] p-4 sm:p-6"
    >
      <div className="w-full max-w-md max-h-[94dvh] rounded-3xl bg-white border border-[#E5E8EB] shadow-[0_12px_40px_rgba(25,31,40,0.08)] p-6 sm:p-8 text-center flex flex-col items-center justify-center animate-subtle-enter">
        {isPaid ? (
          <div className="w-full flex flex-col items-center">
            {/* Animated Toss-Pay Blue Circle + Checkmark SVG */}
            <div className="relative w-28 h-28 flex items-center justify-center mb-5">
              <span
                aria-hidden="true"
                className="absolute inset-2 rounded-full bg-[#3182F6]/20 animate-toss-pulse"
              />
              <svg
                viewBox="0 0 100 100"
                className="w-28 h-28 overflow-visible"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="#E8F3FF"
                  stroke="#3182F6"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                  className="animate-toss-circle"
                />
                <path
                  d="M32 51.5 L44.5 64 L69 38.5"
                  fill="none"
                  stroke="#3182F6"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-toss-check"
                />
              </svg>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#191F28] tracking-tight">
              결제가 완료되었습니다
            </h2>
            <p className="text-sm font-medium text-[#6B7684] mt-1.5">
              티켓 확인이 완료되었어요. 잠시만 기다려 주세요!
            </p>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* Subtle waiting indicator */}
            <div className="w-20 h-20 rounded-full bg-[#E8F3FF] flex items-center justify-center gap-1.5 mb-5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3182F6] animate-toss-dot" style={{ animationDelay: '0ms' }} />
              <span className="w-2.5 h-2.5 rounded-full bg-[#3182F6] animate-toss-dot" style={{ animationDelay: '180ms' }} />
              <span className="w-2.5 h-2.5 rounded-full bg-[#3182F6] animate-toss-dot" style={{ animationDelay: '360ms' }} />
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#191F28] tracking-tight">
              주문이 접수되었어요
            </h2>
            <p className="text-sm font-medium text-[#6B7684] mt-1.5">
              카운터에서 티켓을 제출해 주세요
            </p>
            <p className="text-xs font-bold text-[#3182F6] mt-2">
              결제 확인을 기다리고 있습니다
            </p>
          </div>
        )}

        {/* Order Number + Seat Box */}
        <div className="w-full my-6 rounded-2xl bg-[#F9FAFB] border border-[#E5E8EB] py-4 px-5 flex items-center justify-center gap-6">
          <div>
            <p className="text-[11px] font-semibold text-[#6B7684]">주문 번호</p>
            <p className="text-4xl font-extrabold text-[#3182F6] tabular-nums tracking-tight leading-none mt-1">
              {formatOrderNumber(receipt.orderNumber)}
            </p>
          </div>
          {receipt.seat !== null && (
            <>
              <div className="w-px h-12 bg-[#E5E8EB]" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold text-[#6B7684]">자리</p>
                <p className="text-2xl font-extrabold text-[#191F28] tracking-tight leading-none mt-2">
                  {receipt.seat === 'takeout' ? '포장' : `${receipt.seat}번`}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Summary Row */}
        <div className="w-full grid grid-cols-2 gap-2.5 mb-6 text-xs">
          <div className="rounded-2xl bg-[#F2F4F6] py-3 px-3">
            <p className="font-semibold text-[#6B7684]">주문 수량</p>
            <p className="text-base font-extrabold text-[#191F28] tabular-nums mt-0.5">
              {receipt.totalItems}개
            </p>
          </div>
          <div className="rounded-2xl bg-[#E8F3FF] py-3 px-3">
            <p className="font-semibold text-[#4E5968]">사용 티켓</p>
            <p className="text-base font-extrabold text-[#3182F6] tabular-nums mt-0.5">
              티켓 {formatTickets(receipt.totalTickets)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full h-13 rounded-2xl text-sm font-bold transition-colors ${
            isPaid
              ? 'bg-[#3182F6] hover:bg-[#1B64DA] text-white shadow-[0_6px_16px_rgba(49,130,246,0.28)]'
              : 'bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[#4E5968]'
          }`}
        >
          {isPaid ? '확인 (처음으로)' : '처음으로 돌아가기'}
        </button>
      </div>
    </div>
  );
}
