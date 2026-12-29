import { Minus, Plus, ShoppingCart, Ticket, X } from 'lucide-react';
import type { CartItem } from '../types';
import type { PassCartEntry } from '../utils/passConfig';
import { formatTickets } from '../utils/posLogic';
import { MenuIllustration } from './MenuIllustration';

interface SharedCartStripProps {
  passCart: PassCartEntry[];
  concessionCart: CartItem[];
  emptyMessage: string;
  onUpdatePassQty: (cartKey: string, nextQty: number) => void;
  onUpdateConcessionQty: (cartKey: string, delta: number) => void;
  onRemoveConcession: (cartKey: string) => void;
  onClearAll: () => void;
  onCheckout: () => void;
  error?: string;
}

export function SharedCartStrip({
  passCart,
  concessionCart,
  emptyMessage,
  onUpdatePassQty,
  onUpdateConcessionQty,
  onRemoveConcession,
  onClearAll,
  onCheckout,
  error,
}: SharedCartStripProps) {
  const passItems = passCart.reduce((sum, e) => sum + e.qty, 0);
  const concessionItems = concessionCart.reduce((sum, e) => sum + e.qty, 0);
  const totalItems = passItems + concessionItems;

  const passTickets = passCart.reduce((sum, e) => sum + e.pass.ticketCount * e.qty, 0);
  const concessionTickets = concessionCart.reduce(
    (sum, e) => sum + e.menu.ticketCount * e.qty,
    0
  );
  const totalTickets = passTickets + concessionTickets;
  const isEmpty = passCart.length === 0 && concessionCart.length === 0;

  return (
    <section
      aria-label="선택 메뉴"
      className="mt-3 bg-white rounded-[24px] shadow-[0_10px_24px_rgba(0,21,64,0.22)] p-3.5 sm:p-4 flex flex-col gap-2.5"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm sm:text-base font-extrabold text-[#002060] tracking-tight">
            선택 메뉴
          </h2>
          {totalItems > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#EFF4FF] text-[#0038A8] text-[11px] font-extrabold tabular-nums">
              {totalItems}개
            </span>
          )}
        </div>
        <button
          type="button"
          disabled={isEmpty}
          onClick={onClearAll}
          className="px-3 py-1 rounded-lg bg-[#EEF2F7] hover:bg-[#DCE6F7] disabled:opacity-40 text-[11px] font-extrabold text-[#5C7099] hover:text-[#E11D48] transition-colors"
        >
          비우기
        </button>
      </div>

      {/* Cart Body: Horizontal Scroll Cards + Right Checkout Block */}
      <div className="flex flex-col sm:flex-row items-stretch gap-3">
        <div className="flex-1 min-w-0 flex items-stretch gap-2 overflow-x-auto pb-1 kiosk-scroll min-h-[112px]">
          {isEmpty ? (
            <div className="flex-1 rounded-2xl border-2 border-dashed border-[#DCE6F7] bg-[#F8FAFE] flex items-center justify-center px-4 py-6 text-center">
              <p className="text-xs font-bold text-[#7A8FB5]">{emptyMessage}</p>
            </div>
          ) : (
            <>
              {/* Pass / Package entries */}
              {passCart.map((entry) => (
                <div
                  key={`pass_${entry.cartKey}`}
                  className="relative w-[156px] shrink-0 rounded-2xl border border-[#BFD4FD] bg-[#EFF4FF]/65 p-2.5 flex flex-col justify-between gap-1"
                >
                  <button
                    type="button"
                    aria-label={`${entry.pass.name} 삭제`}
                    onClick={() => onUpdatePassQty(entry.cartKey, 0)}
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white border border-[#DCE6F7] text-[#5C7099] hover:text-[#E11D48] hover:border-[#E11D48] flex items-center justify-center"
                  >
                    <X className="w-3 h-3 stroke-[2.5]" />
                  </button>

                  <div className="flex items-center gap-1.5 pr-4">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#DCE6F7] text-[#0038A8] flex items-center justify-center shrink-0">
                      <Ticket className="w-4 h-4 stroke-[2.4]" />
                    </div>
                    <div className="min-w-0 text-left">
                      <p className="text-[10.5px] font-extrabold text-[#0F1D3A] leading-tight line-clamp-2 break-keep">
                        {entry.pass.name}
                      </p>
                      <p className="text-[10px] font-extrabold text-[#0038A8] tabular-nums mt-0.5">
                        티켓 {formatTickets(entry.pass.ticketCount * entry.qty)}
                      </p>
                    </div>
                  </div>

                  {entry.optionSummary && (
                    <p className="text-[9px] font-bold text-[#5C7099] leading-tight truncate bg-white rounded-md px-1.5 py-0.5 border border-[#E5ECF8]">
                      {entry.optionSummary}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      aria-label={`${entry.pass.name} 수량 감소`}
                      onClick={() => onUpdatePassQty(entry.cartKey, entry.qty - 1)}
                      className="w-6 h-6 rounded-lg bg-[#0038A8] hover:bg-[#002060] text-white flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3 stroke-[3]" />
                    </button>
                    <span className="text-xs font-extrabold tabular-nums text-[#002060]">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`${entry.pass.name} 수량 증가`}
                      onClick={() => onUpdatePassQty(entry.cartKey, entry.qty + 1)}
                      className="w-6 h-6 rounded-lg bg-[#0038A8] hover:bg-[#002060] text-white flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3 stroke-[3]" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Concession entries */}
              {concessionCart.map((entry) => {
                const key = entry.cartKey ?? entry.menu.id;
                return (
                  <div
                    key={`con_${key}`}
                    className="relative w-[148px] shrink-0 rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] p-2.5 flex flex-col justify-between gap-1"
                  >
                    <button
                      type="button"
                      aria-label={`${entry.menu.name} 삭제`}
                      onClick={() => onRemoveConcession(key)}
                      className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white border border-[#DCE6F7] text-[#5C7099] hover:text-[#E11D48] hover:border-[#E11D48] flex items-center justify-center"
                    >
                      <X className="w-3 h-3 stroke-[2.5]" />
                    </button>

                    <div className="flex items-center gap-1.5 pr-4">
                      <MenuIllustration
                        menuId={entry.menu.id}
                        name={entry.menu.name}
                        category={entry.menu.category}
                        className="w-9 h-9 shrink-0"
                      />
                      <div className="min-w-0 text-left">
                        <p className="text-[10.5px] font-extrabold text-[#0F1D3A] leading-tight line-clamp-2 break-keep">
                          {entry.menu.name}
                        </p>
                        <p className="text-[10px] font-extrabold text-[#0038A8] tabular-nums mt-0.5">
                          티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                        </p>
                      </div>
                    </div>

                    {entry.optionSummary && (
                      <p className="text-[9px] font-bold text-[#5C7099] leading-tight truncate bg-white rounded-md px-1.5 py-0.5 border border-[#E5ECF8]">
                        {entry.optionSummary}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-0.5">
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 감소`}
                        onClick={() => onUpdateConcessionQty(key, -1)}
                        className="w-6 h-6 rounded-lg bg-[#0038A8] hover:bg-[#002060] text-white flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3 stroke-[3]" />
                      </button>
                      <span className="text-xs font-extrabold tabular-nums text-[#002060]">
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 증가`}
                        onClick={() => onUpdateConcessionQty(key, 1)}
                        className="w-6 h-6 rounded-lg bg-[#0038A8] hover:bg-[#002060] text-white flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3 stroke-[3]" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Right Payment Summary Column */}
        <div className="sm:w-[154px] shrink-0 flex flex-row sm:flex-col items-center sm:items-stretch justify-between gap-2 sm:border-l sm:border-[#DCE6F7] sm:pl-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#EDF2FA]">
          <div className="text-left sm:text-right">
            <p className="text-[11px] font-bold text-[#5C7099]">총 티켓</p>
            <p
              data-testid="kiosk-total-tickets"
              className="text-xl sm:text-2xl font-extrabold text-[#0038A8] tabular-nums tracking-tight leading-tight"
            >
              티켓 {formatTickets(totalTickets)}
            </p>
          </div>

          <button
            type="button"
            disabled={isEmpty}
            onClick={onCheckout}
            className="h-12 sm:h-14 px-5 sm:px-3 rounded-2xl bg-[#002060] hover:bg-[#001540] disabled:bg-[#B7C7E4] disabled:cursor-not-allowed text-white text-sm font-extrabold tracking-tight flex items-center justify-center gap-1.5 shadow-[0_4px_14px_rgba(0,32,96,0.3)] transition-colors shrink-0"
          >
            <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
            <span>주문하기</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-extrabold text-[#E11D48] px-1">
          {error}
        </p>
      )}
    </section>
  );
}
