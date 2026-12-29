import { useRef } from 'react';
import {
  ChevronRight,
  Clock,
  Home,
  ShoppingBag,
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
    <div className="h-dvh w-full overflow-hidden bg-[#F2F4F6] text-[#191F28] flex flex-col">
      <div className="w-full max-w-4xl mx-auto flex-1 min-h-0 flex flex-col px-4 sm:px-6 lg:px-8 pt-3 sm:pt-5 pb-3 sm:pb-5">
        {/* Top Bar */}
        <header className="shrink-0 flex items-center justify-between gap-3 pb-3 sm:pb-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleHomeLogoTap}
              aria-label="집 모양 홈 아이콘"
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] active:scale-95 text-white flex items-center justify-center shadow-[0_6px_16px_rgba(49,130,246,0.28)] transition-all shrink-0"
            >
              <Home className="w-5 h-5 stroke-[2.5]" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-none text-[#191F28]">
                MGM 3-9
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-[#6B7684] tracking-tight mt-0.5 truncate">
                티켓 전용 셀프 키오스크
              </p>
            </div>
          </div>

          <div
            aria-label={`현재 시각 ${timeLabel}, 현재 온도 ${temperatureLabel}`}
            className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-2xl bg-white border border-[#E5E8EB] text-[#191F28] text-xs sm:text-sm font-bold tabular-nums tracking-tight shrink-0 whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#3182F6] shrink-0" />
              <span>{timeLabel}</span>
            </span>
            <span aria-hidden="true" className="w-px h-3 bg-[#E5E8EB] shrink-0" />
            <span className="inline-flex items-center gap-0.5">
              <Thermometer className="w-3.5 h-3.5 text-[#3182F6] shrink-0" />
              <span>{temperatureLabel}</span>
            </span>
          </div>
        </header>

        {/* Main Center Choice */}
        <main className="flex-1 min-h-0 flex flex-col items-center justify-center gap-4 sm:gap-7">
          <div className="text-center shrink-0">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#191F28] leading-tight">
              어떤 주문을 하시겠어요?
            </h2>
            <p className="text-xs sm:text-base font-medium text-[#6B7684] mt-1.5">
              원하시는 메뉴를 눌러 바로 시작해 주세요
            </p>
          </div>

          <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5">
            {/* Box 1: 이용권 구매하기 */}
            <button
              type="button"
              onClick={onOpenPassKiosk}
              className="group rounded-3xl bg-white hover:bg-[#FAFCFF] active:scale-[0.985] border border-[#E5E8EB] hover:border-[#3182F6] shadow-[0_8px_24px_rgba(25,31,40,0.05)] p-5 sm:p-7 flex sm:flex-col items-center sm:items-stretch justify-between gap-4 text-left transition-all"
            >
              <div className="flex sm:flex-col items-center sm:items-center gap-4 sm:gap-5 min-w-0">
                <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-3xl bg-[#E8F3FF] text-[#3182F6] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                  <Ticket className="w-8 h-8 sm:w-12 sm:h-12 stroke-[2.2]" />
                </div>
                <div className="min-w-0 sm:text-center">
                  <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#191F28]">
                    이용권 구매하기
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-[#6B7684] mt-1">
                    이용권 · 패키지 상품
                  </p>
                </div>
              </div>

              <div className="hidden sm:flex w-full h-12 rounded-2xl bg-[#3182F6] group-hover:bg-[#1B64DA] text-white text-sm font-bold items-center justify-center gap-1 transition-colors mt-2">
                <span>선택하기</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </div>
              <ChevronRight className="w-5 h-5 text-[#B0B8C1] group-hover:text-[#3182F6] sm:hidden shrink-0" />
            </button>

            {/* Box 2: 매점가기 */}
            <button
              type="button"
              onClick={onOpenConcessionKiosk}
              className="group rounded-3xl bg-white hover:bg-[#FAFCFF] active:scale-[0.985] border border-[#E5E8EB] hover:border-[#3182F6] shadow-[0_8px_24px_rgba(25,31,40,0.05)] p-5 sm:p-7 flex sm:flex-col items-center sm:items-stretch justify-between gap-4 text-left transition-all"
            >
              <div className="flex sm:flex-col items-center sm:items-center gap-4 sm:gap-5 min-w-0">
                <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-3xl bg-[#F2F4F6] group-hover:bg-[#E8F3FF] text-[#191F28] group-hover:text-[#3182F6] flex items-center justify-center shrink-0 transition-all group-hover:scale-105">
                  <UtensilsCrossed className="w-8 h-8 sm:w-12 sm:h-12 stroke-[2.2]" />
                </div>
                <div className="min-w-0 sm:text-center">
                  <p className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#191F28]">
                    매점가기
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-[#6B7684] mt-1">
                    음료 · 음식 · 간식 · 세트
                  </p>
                </div>
              </div>

              <div className="hidden sm:flex w-full h-12 rounded-2xl bg-[#191F28] group-hover:bg-[#3182F6] text-white text-sm font-bold items-center justify-center gap-1 transition-colors mt-2">
                <span>이동하기</span>
                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
              </div>
              <ChevronRight className="w-5 h-5 text-[#B0B8C1] group-hover:text-[#3182F6] sm:hidden shrink-0" />
            </button>
          </div>

          {cartCount > 0 && onOpenCheckout && (
            <div className="w-full max-w-3xl rounded-2xl bg-white border border-[#E5E8EB] shadow-[0_6px_20px_rgba(25,31,40,0.06)] px-4 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#6B7684]">담긴 메뉴</p>
                <p className="text-sm sm:text-base font-extrabold text-[#191F28] tabular-nums">
                  {cartCount}개 · <span className="text-[#3182F6]">티켓 {formatTickets(totalTickets)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCheckout}
                className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-[#3182F6] hover:bg-[#1B64DA] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <ShoppingBag className="w-4 h-4 stroke-[2.4]" />
                <span>결제하기</span>
              </button>
            </div>
          )}
        </main>

        {/* Bottom Subtle Guide */}
        <footer className="shrink-0 text-center pt-2">
          <p className="text-[11px] sm:text-xs font-medium text-[#8B95A1]">
            주문 완료 후 카운터에서 티켓을 제출해 주세요
          </p>
        </footer>
      </div>
    </div>
  );
}
