import { Minus, Plus, ShoppingBag, Ticket, X } from 'lucide-react';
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
      className="shrink-0 bg-white rounded-3xl border border-[#E5E8EB] shadow-[0_6px_24px_rgba(25,31,40,0.05)] px-3 sm:px-4 py-2.5 sm:py-3 flex flex-col gap-2"
    >
      {/* Top Row: Label + Items Scroll + Checkout */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Scrollable horizontal cart list */}
        <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto kiosk-scroll min-h-[58px] sm:min-h-[64px]">
          {isEmpty ? (
            <div className="flex-1 h-[58px] sm:h-[64px] rounded-2xl bg-[#F9FAFB] border border-dashed border-[#D1D6DB] flex items-center justify-center px-3 text-center">
              <p className="text-[11px] sm:text-xs font-semibold text-[#8B95A1] truncate">
                {emptyMessage}
              </p>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={onClearAll}
                className="shrink-0 h-[58px] sm:h-[64px] px-2.5 rounded-2xl bg-[#F2F4F6] hover:bg-[#FEE2E2] text-[10px] sm:text-[11px] font-bold text-[#6B7684] hover:text-[#DC2626] transition-colors flex flex-col items-center justify-center"
              >
                <span>전체</span>
                <span>비우기</span>
              </button>

              {passCart.map((entry) => (
                <div
                  key={`pass_${entry.cartKey}`}
                  className="relative shrink-0 h-[58px] sm:h-[64px] rounded-2xl border border-[#BFDBFE] bg-[#E8F3FF]/70 px-2.5 flex items-center gap-2"
                >
                  <div className="w-8 h-8 rounded-xl bg-white text-[#3182F6] flex items-center justify-center shrink-0">
                    <Ticket className="w-4 h-4 stroke-[2.3]" />
                  </div>
                  <div className="min-w-0 max-w-[96px] sm:max-w-[120px] text-left">
                    <p className="text-[10.5px] font-bold text-[#191F28] truncate">
                      {entry.pass.name}
                    </p>
                    <p className="text-[10px] font-extrabold text-[#3182F6] tabular-nums">
                      티켓 {formatTickets(entry.pass.ticketCount * entry.qty)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`${entry.pass.name} 수량 감소`}
                      onClick={() => onUpdatePassQty(entry.cartKey, entry.qty - 1)}
                      className="w-6 h-6 rounded-lg bg-white border border-[#DCEBFF] text-[#191F28] flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3 stroke-[2.5]" />
                    </button>
                    <span className="w-4 text-center text-[11px] font-extrabold tabular-nums text-[#191F28]">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`${entry.pass.name} 수량 증가`}
                      onClick={() => onUpdatePassQty(entry.cartKey, entry.qty + 1)}
                      className="w-6 h-6 rounded-lg bg-[#3182F6] text-white flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`${entry.pass.name} 삭제`}
                    onClick={() => onUpdatePassQty(entry.cartKey, 0)}
                    className="ml-0.5 w-5 h-5 rounded-full text-[#6B7684] hover:text-[#DC2626] flex items-center justify-center"
                  >
                    <X className="w-3 h-3 stroke-[2.5]" />
                  </button>
                </div>
              ))}

              {concessionCart.map((entry) => {
                const key = entry.cartKey ?? entry.menu.id;
                return (
                  <div
                    key={`con_${key}`}
                    className="relative shrink-0 h-[58px] sm:h-[64px] rounded-2xl border border-[#E5E8EB] bg-[#F9FAFB] px-2.5 flex items-center gap-2"
                  >
                    <MenuIllustration
                      menuId={entry.menu.id}
                      name={entry.menu.name}
                      category={entry.menu.category}
                      className="w-8 h-8 shrink-0"
                    />
                    <div className="min-w-0 max-w-[96px] sm:max-w-[120px] text-left">
                      <p className="text-[10.5px] font-bold text-[#191F28] truncate">
                        {entry.menu.name}
                      </p>
                      <p className="text-[10px] font-extrabold text-[#3182F6] tabular-nums">
                        티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 감소`}
                        onClick={() => onUpdateConcessionQty(key, -1)}
                        className="w-6 h-6 rounded-lg bg-white border border-[#E5E8EB] text-[#191F28] flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3 stroke-[2.5]" />
                      </button>
                      <span className="w-4 text-center text-[11px] font-extrabold tabular-nums text-[#191F28]">
                        {entry.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`${entry.menu.name} 수량 증가`}
                        onClick={() => onUpdateConcessionQty(key, 1)}
                        className="w-6 h-6 rounded-lg bg-[#3182F6] text-white flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3 stroke-[2.5]" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`${entry.menu.name} 삭제`}
                      onClick={() => onRemoveConcession(key)}
                      className="ml-0.5 w-5 h-5 rounded-full text-[#6B7684] hover:text-[#DC2626] flex items-center justify-center"
                    >
                      <X className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Right Total + CTA */}
        <div className="shrink-0 flex items-center gap-2.5 sm:gap-3 pl-2 sm:pl-3 border-l border-[#F2F4F6]">
          <div className="text-right">
            <p className="text-[10px] sm:text-[11px] font-semibold text-[#8B95A1] leading-none">
              {totalItems > 0 ? `총 ${totalItems}개` : '총 티켓'}
            </p>
            <p
              data-testid="kiosk-total-tickets"
              className="text-base sm:text-xl font-extrabold text-[#3182F6] tabular-nums tracking-tight leading-tight mt-0.5 whitespace-nowrap"
            >
              티켓 {formatTickets(totalTickets)}
            </p>
          </div>

          <button
            type="button"
            disabled={isEmpty}
            onClick={onCheckout}
            className="h-12 sm:h-[58px] px-4 sm:px-6 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] disabled:bg-[#D1D6DB] disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold tracking-tight inline-flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(49,130,246,0.22)] disabled:shadow-none transition-colors shrink-0 whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 stroke-[2.4]" />
            <span>주문하기</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-bold text-[#DC2626] px-1">
          {error}
        </p>
      )}
    </section>
  );
}
