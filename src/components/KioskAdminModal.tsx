import { useState } from 'react';
import { Minus, Plus, RotateCcw, Settings2, Trash2, X } from 'lucide-react';
import {
  BADGE_COLOR_SWATCHES,
  getAllBadges,
  type BadgeDef,
  type KioskAdminConfig,
  type KioskMenuItem,
} from '../utils/kioskConfig';

interface KioskAdminModalProps {
  open: boolean;
  menus: KioskMenuItem[];
  config: KioskAdminConfig;
  onClose: () => void;
  onUpdateConfig: (updater: (prev: KioskAdminConfig) => KioskAdminConfig) => void;
  onResetConfig: () => void;
  onSyncMenuSoldOut?: (menuId: string, soldOut: boolean) => void;
}

const MENU_CATEGORIES = ['음료', '음식', '간식', '세트'] as const;

export function KioskAdminModal({
  open,
  menus,
  config,
  onClose,
  onUpdateConfig,
  onResetConfig,
  onSyncMenuSoldOut,
}: KioskAdminModalProps) {
  const [tab, setTab] = useState<'badges' | 'custom_badge' | 'add_menu'>('badges');
  const [feedback, setFeedback] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Custom badge form
  const [badgeLabel, setBadgeLabel] = useState('');
  const [badgeColor, setBadgeColor] = useState(BADGE_COLOR_SWATCHES[0].hex);

  // Add menu form
  const [newCategory, setNewCategory] = useState<(typeof MENU_CATEGORIES)[number]>('음료');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTickets, setNewTickets] = useState(1);
  const [newBadges, setNewBadges] = useState<string[]>([]);

  if (!open) return null;

  const allBadges = getAllBadges(config);

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 2200);
  };

  const toggleMenuBadge = (menu: KioskMenuItem, badgeId: string) => {
    const current = menu.badges;
    const exists = current.includes(badgeId);
    const next = exists ? current.filter((b) => b !== badgeId) : [...current, badgeId];
    onUpdateConfig((prev) => ({
      ...prev,
      badgesByMenuId: {
        ...prev.badgesByMenuId,
        [menu.id]: next,
      },
    }));
  };

  const toggleMenuSoldOut = (menu: KioskMenuItem) => {
    const next = !menu.soldOut;
    onUpdateConfig((prev) => ({
      ...prev,
      soldOutByMenuId: {
        ...prev.soldOutByMenuId,
        [menu.id]: next,
      },
    }));
    if (!menu.isCustom && onSyncMenuSoldOut) {
      onSyncMenuSoldOut(menu.id, next);
    }
  };

  const adjustMenuTickets = (menu: KioskMenuItem, delta: number) => {
    const next = Math.max(0, Math.min(100, menu.ticketCount + delta));
    onUpdateConfig((prev) => ({
      ...prev,
      ticketOverrides: {
        ...prev.ticketOverrides,
        [menu.id]: next,
      },
    }));
  };

  const renameMenu = (menuId: string, nextName: string) => {
    onUpdateConfig((prev) => ({
      ...prev,
      nameOverrides: {
        ...prev.nameOverrides,
        [menuId]: nextName,
      },
    }));
  };

  const handleDeleteCustomMenu = (menuId: string) => {
    onUpdateConfig((prev) => ({
      ...prev,
      customMenus: prev.customMenus.filter((m) => m.id !== menuId),
    }));
    flash('추가한 메뉴가 삭제되었습니다.');
  };

  const handleCreateCustomBadge = (e: React.FormEvent) => {
    e.preventDefault();
    const label = badgeLabel.trim();
    if (!label) return;
    const newBadge: BadgeDef = {
      id: `custom_${Date.now().toString(36)}`,
      label: label.slice(0, 12),
      bgColor: badgeColor,
      textColor: '#FFFFFF',
      isBuiltin: false,
    };
    onUpdateConfig((prev) => ({
      ...prev,
      customBadges: [...prev.customBadges, newBadge],
    }));
    setBadgeLabel('');
    flash(`'${newBadge.label}' 뱃지가 추가되었습니다.`);
  };

  const handleDeleteCustomBadge = (badgeId: string) => {
    onUpdateConfig((prev) => {
      const nextBadgesByMenu: Record<string, string[]> = {};
      for (const [menuId, list] of Object.entries(prev.badgesByMenuId)) {
        nextBadgesByMenu[menuId] = list.filter((id) => id !== badgeId);
      }
      return {
        ...prev,
        customBadges: prev.customBadges.filter((b) => b.id !== badgeId),
        badgesByMenuId: nextBadgesByMenu,
      };
    });
    flash('커스텀 뱃지가 삭제되었습니다.');
  };

  const handleAddCustomMenu = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const newItem: KioskMenuItem = {
      id: `custom_menu_${Date.now().toString(36)}`,
      name: name.slice(0, 60),
      zone: 'concession',
      price: 0,
      ticketCount: Math.max(0, Math.min(100, Math.round(newTickets))),
      category: newCategory,
      description: newDesc.trim().slice(0, 120),
      soldOut: false,
      sortOrder: 100 + config.customMenus.length,
      badges: [...newBadges],
      isCustom: true,
    };
    onUpdateConfig((prev) => ({
      ...prev,
      customMenus: [...prev.customMenus, newItem],
    }));
    setNewName('');
    setNewDesc('');
    setNewTickets(1);
    setNewBadges([]);
    flash(`'${newItem.name}' 메뉴가 키오스크에 추가되었습니다.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kiosk-admin-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001540]/70 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[620px] max-h-[90vh] flex flex-col rounded-3xl bg-white overflow-hidden shadow-2xl animate-subtle-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#002F87] to-[#0038A8] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Settings2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="kiosk-admin-title" className="text-lg font-extrabold tracking-tight">
                매점 관리자 설정
              </h2>
              <p className="text-[11px] font-semibold text-[#DCE6F7]">
                뱃지 · 품절 · 새 메뉴 설정은 이 기기에 자동 저장됩니다
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center gap-1.5 px-4 pt-3 pb-2 bg-[#EEF3FC] border-b border-[#DCE6F7]">
          {(
            [
              { id: 'badges', label: '뱃지 & 품절 관리' },
              { id: 'custom_badge', label: '커스텀 뱃지 만들기' },
              { id: 'add_menu', label: '새 메뉴 추가' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2.5 px-2 rounded-xl text-xs font-extrabold tracking-tight whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-[#0038A8] text-white shadow-sm'
                  : 'bg-[#DCE6F7] text-[#5C7099] hover:text-[#0038A8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {feedback && (
          <div className="mx-4 mt-3 rounded-xl bg-[#EFF4FF] border border-[#BFD4FD] px-3.5 py-2 text-xs font-extrabold text-[#0038A8]">
            {feedback}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 kiosk-scroll">
          {tab === 'badges' && (
            <div className="space-y-3">
              {menus.map((menu) => (
                <div
                  key={menu.id}
                  className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
                    menu.soldOut
                      ? 'border-[#CBD5E1] bg-[#F8FAFC]'
                      : 'border-[#DCE6F7] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#DCE6F7] text-[#0038A8] text-[10px] font-extrabold shrink-0">
                      {menu.category}
                    </span>
                    <input
                      type="text"
                      value={menu.name}
                      onChange={(e) => renameMenu(menu.id, e.target.value)}
                      aria-label={`${menu.name} 이름 수정`}
                      className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-transparent hover:border-[#DCE6F7] focus:border-[#0038A8] bg-transparent focus:bg-white text-sm font-extrabold text-[#0F1D3A] focus:outline-none"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`${menu.name} 티켓 감소`}
                        onClick={() => adjustMenuTickets(menu, -1)}
                        className="w-7 h-7 rounded-lg bg-[#DCE6F7] text-[#0038A8] hover:bg-[#BFD4FD] flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                      <span className="w-11 text-center text-xs font-extrabold text-[#0038A8] tabular-nums">
                        {menu.ticketCount}장
                      </span>
                      <button
                        type="button"
                        aria-label={`${menu.name} 티켓 증가`}
                        onClick={() => adjustMenuTickets(menu, 1)}
                        className="w-7 h-7 rounded-lg bg-[#0038A8] text-white hover:bg-[#002060] flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    </div>
                    {menu.isCustom && (
                      <button
                        type="button"
                        aria-label={`${menu.name} 삭제`}
                        onClick={() => handleDeleteCustomMenu(menu.id)}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#E11D48] hover:bg-[#FFF1F2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Badge & Sold Out toggle chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {allBadges.map((badge) => {
                      const active = menu.badges.includes(badge.id);
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() => toggleMenuBadge(menu, badge.id)}
                          style={
                            active
                              ? { backgroundColor: badge.bgColor, borderColor: badge.bgColor, color: badge.textColor ?? '#FFFFFF' }
                              : undefined
                          }
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition-all ${
                            active
                              ? 'shadow-sm'
                              : 'bg-[#F8FAFE] border-[#DCE6F7] text-[#5C7099] hover:border-[#0038A8]'
                          }`}
                        >
                          {badge.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => toggleMenuSoldOut(menu)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition-all ${
                        menu.soldOut
                          ? 'bg-[#002060] border-[#002060] text-white'
                          : 'bg-[#F8FAFE] border-[#CBD5E1] text-[#475569] hover:border-[#002060]'
                      }`}
                    >
                      SOLD OUT
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'custom_badge' && (
            <div className="space-y-5">
              <form
                onSubmit={handleCreateCustomBadge}
                className="rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] p-4 space-y-4"
              >
                <div>
                  <label htmlFor="custom-badge-label" className="block text-xs font-extrabold text-[#002060] mb-1.5">
                    뱃지 문구 (예: 추천, 한정판, 매진임박)
                  </label>
                  <input
                    id="custom-badge-label"
                    type="text"
                    required
                    maxLength={12}
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder="예: 한정판"
                    className="w-full h-11 px-3.5 rounded-xl border-2 border-[#DCE6F7] bg-white text-sm font-bold text-[#0F1D3A] focus:outline-none focus:border-[#0038A8]"
                  />
                </div>

                <div>
                  <p className="text-xs font-extrabold text-[#002060] mb-2">뱃지 색상 선택</p>
                  <div className="grid grid-cols-4 gap-2">
                    {BADGE_COLOR_SWATCHES.map((swatch) => {
                      const active = badgeColor === swatch.hex;
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => setBadgeColor(swatch.hex)}
                          className={`h-10 rounded-xl border-2 flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all ${
                            active ? 'border-[#002060] scale-[1.02]' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: swatch.hex, color: '#FFFFFF' }}
                        >
                          {swatch.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#DCE6F7]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#5C7099]">미리보기</span>
                    <span
                      style={{ backgroundColor: badgeColor, color: '#FFFFFF' }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-extrabold shadow-sm"
                    >
                      {badgeLabel.trim() || '새 뱃지'}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-xl bg-[#0038A8] hover:bg-[#002060] text-white text-xs font-extrabold"
                  >
                    뱃지 추가
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-extrabold text-[#5C7099]">만든 커스텀 뱃지</h3>
                {config.customBadges.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#DCE6F7] py-6 text-center text-xs font-bold text-[#7A8FB5]">
                    아직 만든 커스텀 뱃지가 없습니다.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {config.customBadges.map((b) => (
                      <div
                        key={b.id}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#DCE6F7] px-2.5 py-1.5"
                      >
                        <span
                          style={{ backgroundColor: b.bgColor, color: b.textColor ?? '#FFFFFF' }}
                          className="px-2 py-0.5 rounded-md text-[11px] font-extrabold"
                        >
                          {b.label}
                        </span>
                        <button
                          type="button"
                          aria-label={`${b.label} 뱃지 삭제`}
                          onClick={() => handleDeleteCustomBadge(b.id)}
                          className="p-0.5 text-[#94A3B8] hover:text-[#E11D48]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'add_menu' && (
            <form
              onSubmit={handleAddCustomMenu}
              className="rounded-2xl border border-[#DCE6F7] bg-[#F8FAFE] p-4 space-y-4"
            >
              <div>
                <p className="text-xs font-extrabold text-[#002060] mb-1.5">카테고리</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {MENU_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCategory(cat)}
                      className={`h-10 rounded-xl text-xs font-extrabold transition-colors ${
                        newCategory === cat
                          ? 'bg-[#0038A8] text-white'
                          : 'bg-[#DCE6F7] text-[#5C7099] hover:text-[#0038A8]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="kiosk-new-menu-name" className="block text-xs font-extrabold text-[#002060] mb-1">
                  메뉴명
                </label>
                <input
                  id="kiosk-new-menu-name"
                  type="text"
                  required
                  maxLength={60}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: 블루 슬러시 (J)"
                  className="w-full h-11 px-3.5 rounded-xl border-2 border-[#DCE6F7] bg-white text-sm font-bold text-[#0F1D3A] focus:outline-none focus:border-[#0038A8]"
                />
              </div>

              <div>
                <label htmlFor="kiosk-new-menu-desc" className="block text-xs font-extrabold text-[#002060] mb-1">
                  간단 설명
                </label>
                <input
                  id="kiosk-new-menu-desc"
                  type="text"
                  maxLength={120}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="예: 시원한 블루 레몬 슬러시"
                  className="w-full h-11 px-3.5 rounded-xl border-2 border-[#DCE6F7] bg-white text-sm font-bold text-[#0F1D3A] focus:outline-none focus:border-[#0038A8]"
                />
              </div>

              <div>
                <label htmlFor="kiosk-new-menu-tickets" className="block text-xs font-extrabold text-[#002060] mb-1">
                  티켓 수량
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNewTickets((n) => Math.max(0, n - 1))}
                    className="w-10 h-10 rounded-xl bg-[#DCE6F7] text-[#0038A8] font-extrabold flex items-center justify-center"
                  >
                    <Minus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <input
                    id="kiosk-new-menu-tickets"
                    type="number"
                    min={0}
                    max={100}
                    value={newTickets}
                    onChange={(e) => setNewTickets(Math.max(0, Number(e.target.value) || 0))}
                    className="flex-1 h-10 text-center rounded-xl border-2 border-[#DCE6F7] bg-white text-sm font-extrabold text-[#0038A8] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setNewTickets((n) => Math.min(100, n + 1))}
                    className="w-10 h-10 rounded-xl bg-[#0038A8] text-white font-extrabold flex items-center justify-center"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold text-[#002060] mb-1.5">뱃지 선택 (중복 가능)</p>
                <div className="flex flex-wrap gap-1.5">
                  {allBadges.map((badge) => {
                    const active = newBadges.includes(badge.id);
                    return (
                      <button
                        key={badge.id}
                        type="button"
                        onClick={() =>
                          setNewBadges((prev) =>
                            prev.includes(badge.id)
                              ? prev.filter((id) => id !== badge.id)
                              : [...prev, badge.id]
                          )
                        }
                        style={
                          active
                            ? { backgroundColor: badge.bgColor, borderColor: badge.bgColor, color: '#FFFFFF' }
                            : undefined
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-extrabold ${
                          active
                            ? 'shadow-sm'
                            : 'bg-white border-[#DCE6F7] text-[#5C7099]'
                        }`}
                      >
                        {badge.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-2xl bg-[#002060] hover:bg-[#001540] text-white text-sm font-extrabold transition-colors"
              >
                키오스크에 메뉴 추가하기
              </button>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#DCE6F7] bg-[#F8FAFE] px-4 py-3 flex items-center justify-between gap-2">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#E11D48]">모든 설정을 초기화할까요?</span>
              <button
                type="button"
                onClick={() => {
                  onResetConfig();
                  setConfirmReset(false);
                  flash('초기 설정으로 복원되었습니다.');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#E11D48] text-white text-xs font-extrabold"
              >
                확인
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-[#DCE6F7] text-[#002060] text-xs font-extrabold"
              >
                취소
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DCE6F7] hover:border-[#0038A8] text-xs font-extrabold text-[#5C7099] hover:text-[#0038A8]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              초기 설정으로 복원
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#0038A8] hover:bg-[#002060] text-white text-xs font-extrabold"
          >
            완료
          </button>
        </div>
      </div>
    </div>
  );
}
