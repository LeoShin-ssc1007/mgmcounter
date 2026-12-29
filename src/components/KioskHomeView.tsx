import { useRef } from 'react';
import {
  ArrowRight,
  Clock,
  Home,
  ShoppingCart,
  Thermometer,
  Ticket,
  UtensilsCrossed,
} from 'lucide-react';
import { useLiveClockAndTemp } from '../hooks/useLiveClockAndTemp';
import { advanceSecretTapState, formatTickets } from '../utils/posLogic';

interface KioskHomeViewProps {
  onOpenPassKiosk: () => void;
  onOpenConcessionKiosk: () => void;
  onRequestStaffAccess?: () => void;
  cartCount?: number;
  totalTickets?: number;
  onOpenCheckout?: () => void;
}

export function KioskHomeView({
  onOpenPassKiosk,
  onOpenConcessionKiosk,
  onRequestStaffAccess,
  cartCount = 0,
  totalTickets = 0,
  onOpenCheckout,
}: KioskHomeViewProps) {
  const { timeLabel, temperatureLabel } = useLiveClockAndTemp();
  const homeTapRef = useRef({ count: 0, lastTapAt: 0 });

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

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#002F87] via-[#0038A8] to-[#0044CC] flex flex-col items-center">
      <div className="w-full max-w-[640px] flex-1 flex flex-col px-3 sm:px-4 pt-3 pb-6">
        {/* Top Header */}
        <header className="flex items-center justify-between gap-3 px-1 sm:px-2 pt-1 pb-4 text-white">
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
                MGM 3-9
              </h1>
              <p className="text-[11px] font-bold text-[#DCE6F7] tracking-tight mt-0.5">
                티켓 전용 셀프 키오스크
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

        {/* Centered 2-Box Choice Section */}
        <main className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              무엇을 이용하시겠어요?
            </h2>
            <p className="text-sm font-bold text-[#DCE6F7] mt-1.5 tracking-tight">
              원하시는 서비스를 선택해 주세요
            </p>
          </div>

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Box 1: 이용권 구매하기 */}
            <button
              type="button"
              onClick={onOpenPassKiosk}
              className="group relative rounded-[28px] bg-white hover:bg-[#F8FAFE] active:scale-[0.985] p-6 sm:p-7 flex flex-col items-center text-center shadow-[0_14px_34px_rgba(0,21,64,0.28)] border-2 border-white hover:border-[#BFD4FD] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 min-h-[250px] sm:min-h-[300px] justify-between"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#EFF4FF] group-hover:bg-[#DCE6F7] text-[#0038A8] flex items-center justify-center transition-colors shadow-inner">
                <Ticket className="w-10 h-10 sm:w-12 sm:h-12 stroke-[2.2]" />
              </div>

              <div className="my-4">
                <p className="text-2xl font-extrabold tracking-tight text-[#002060]">
                  이용권 구매하기
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#5C7099] mt-1.5 tracking-tight">
                  이용권 · 패키지 상품 주문
                </p>
              </div>

              <div className="w-full h-12 rounded-2xl bg-[#0038A8] group-hover:bg-[#002060] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors">
                <span>선택하기</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            {/* Box 2: 매점가기 */}
            <button
              type="button"
              onClick={onOpenConcessionKiosk}
              className="group relative rounded-[28px] bg-white hover:bg-[#F8FAFE] active:scale-[0.985] p-6 sm:p-7 flex flex-col items-center text-center shadow-[0_14px_34px_rgba(0,21,64,0.28)] border-2 border-white hover:border-[#BFD4FD] transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 min-h-[250px] sm:min-h-[300px] justify-between"
            >
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-[#EFF4FF] group-hover:bg-[#DCE6F7] text-[#002060] flex items-center justify-center transition-colors shadow-inner">
                <UtensilsCrossed className="w-10 h-10 sm:w-12 sm:h-12 stroke-[2.2]" />
              </div>

              <div className="my-4">
                <p className="text-2xl font-extrabold tracking-tight text-[#002060]">
                  매점가기
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#5C7099] mt-1.5 tracking-tight">
                  음료 · 음식 · 간식 · 세트 주문
                </p>
              </div>

              <div className="w-full h-12 rounded-2xl bg-[#002060] group-hover:bg-[#001540] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors">
                <span>이동하기</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>

          {cartCount > 0 && onOpenCheckout && (
            <div className="w-full mt-5 rounded-2xl bg-white/95 shadow-[0_10px_24px_rgba(0,21,64,0.24)] p-3 sm:px-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#5C7099]">현재 담긴 메뉴</p>
                <p className="text-sm sm:text-base font-extrabold text-[#002060] tabular-nums">
                  {cartCount}개 · <span className="text-[#0038A8]">티켓 {formatTickets(totalTickets)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCheckout}
                className="h-11 px-4 rounded-xl bg-[#002060] hover:bg-[#001540] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
                <span>주문하기</span>
              </button>
            </div>
          )}
        </main>

        {/* Bottom Subtle Guide (no staff links visible) */}
        <footer className="text-center pt-2">
          <p className="text-xs font-bold text-[#DCE6F7]/90 tracking-tight">
            주문 완료 후 카운터에서 티켓을 제출해 주세요
          </p>
        </footer>
      </div>
    </div>
  );
}
