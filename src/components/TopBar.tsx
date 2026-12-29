import { Home, Lock, ShieldCheck } from 'lucide-react';
import { useRef } from 'react';
import type { AppMode } from '../types';
import { advanceSecretTapState } from '../utils/posLogic';

interface TopBarProps {
  mode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onOpenAdmin: () => void;
  onReturnToKioskSecret: () => void;
  isAdminUnlocked: boolean;
  waitingCounterCount: number;
  pendingConcessionCount: number;
}

export function TopBar({
  mode,
  onSelectMode,
  onOpenAdmin,
  onReturnToKioskSecret,
  isAdminUnlocked,
  waitingCounterCount,
  pendingConcessionCount,
}: TopBarProps) {
  const tapRef = useRef({ count: 0, lastTapAt: 0 });

  const handleHomeTap = () => {
    const next = advanceSecretTapState(tapRef.current.count, tapRef.current.lastTapAt, Date.now());
    tapRef.current = { count: next.count, lastTapAt: next.lastTapAt };
    if (next.triggered) {
      onReturnToKioskSecret();
    }
  };

  const navItems: Array<{ id: Exclude<AppMode, 'admin' | 'kiosk'>; label: string; count?: number }> = [
    { id: 'counter', label: '카운터 포스', count: waitingCounterCount },
    { id: 'concession', label: '매점 포스', count: pendingConcessionCount },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E8EB]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleHomeTap}
            aria-label="집 모양 홈 아이콘"
            title="집 모양 아이콘 9번 터치 시 키오스크로 복귀"
            className="w-10 h-10 rounded-xl bg-[#3182F6] hover:bg-[#1B64DA] active:scale-95 text-white flex items-center justify-center transition-all shrink-0"
          >
            <Home className="w-5 h-5 stroke-[2.4]" />
          </button>
          <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#191F28] whitespace-nowrap select-none">
            MGM 3-9
          </span>
        </div>

        <nav
          aria-label="직원 운영 화면 선택"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                className={`relative h-16 inline-flex items-center gap-1.5 text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#3182F6]'
                    : 'text-[#6B7684] hover:text-[#191F28]'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="tabular-nums text-xs font-extrabold text-[#3182F6]">
                    ({item.count})
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#3182F6] rounded-t-full" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
              mode === 'admin'
                ? 'bg-[#191F28] text-white'
                : 'bg-[#E8F3FF] text-[#3182F6] hover:bg-[#3182F6] hover:text-white'
            }`}
          >
            {isAdminUnlocked ? (
              <ShieldCheck className="w-4 h-4" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>관리자 모드</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="모바일 화면 선택"
        className="flex md:hidden border-t border-[#F2F4F6] bg-white px-2"
      >
        {navItems.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.id)}
              className={`flex-1 py-2.5 text-xs font-bold whitespace-nowrap truncate transition-colors border-b-2 ${
                active
                  ? 'text-[#3182F6] border-[#3182F6]'
                  : 'text-[#6B7684] border-transparent'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
