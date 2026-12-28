import { Lock, ShieldCheck } from 'lucide-react';
import type { AppMode } from '../types';

interface TopBarProps {
  mode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onOpenAdmin: () => void;
  isAdminUnlocked: boolean;
  waitingCounterCount: number;
  pendingConcessionCount: number;
}

export function TopBar({
  mode,
  onSelectMode,
  onOpenAdmin,
  isAdminUnlocked,
  waitingCounterCount,
  pendingConcessionCount,
}: TopBarProps) {
  const navItems: Array<{ id: Exclude<AppMode, 'admin'>; label: string; count?: number }> = [
    { id: 'kiosk', label: '손님용 키오스크' },
    { id: 'counter', label: '카운터 포스', count: waitingCounterCount },
    { id: 'concession', label: '매점 포스', count: pendingConcessionCount },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#DCE5F5]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onSelectMode('kiosk')}
          className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0B3AA4] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3AA4] rounded-md px-1"
        >
          MGM 3-9
        </button>

        <nav
          aria-label="운영 화면 선택"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                className={`relative h-16 inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3AA4] ${
                  active
                    ? 'text-[#0B3AA4]'
                    : 'text-[#4B5E82] hover:text-[#0B3AA4]'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="tabular-nums text-xs font-bold text-[#0B3AA4]">
                    ({item.count})
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#0B3AA4] rounded-t-full" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3AA4] focus-visible:ring-offset-2 ${
              mode === 'admin'
                ? 'bg-[#092D80] text-white'
                : 'bg-[#0B3AA4] text-white hover:bg-[#092D80]'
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
        className="flex md:hidden border-t border-[#E6ECF7] bg-white px-2"
      >
        {navItems.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.id)}
              className={`flex-1 py-2.5 text-xs font-semibold whitespace-nowrap truncate transition-colors border-b-2 ${
                active
                  ? 'text-[#0B3AA4] border-[#0B3AA4]'
                  : 'text-[#4B5E82] border-transparent'
              }`}
            >
              {item.label.replace('손님용 ', '')}
              {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
