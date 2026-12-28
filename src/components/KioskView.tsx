import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { BoothOrder, CartItem, MenuItem, MenuZone } from '../types';
import {
  calculateCartTotals,
  FIELD_LIMITS,
  formatOrderNumber,
  formatTickets,
  getStatusLabel,
  getZoneLabel,
  syncCartWithLiveMenus,
  updateCartItemQty,
  upsertCartItem,
} from '../utils/posLogic';

interface KioskViewProps {
  menus: MenuItem[];
  orders: BoothOrder[];
  loading: boolean;
  onSubmitOrder: (cart: CartItem[], customerLabel: string) => Promise<{ id: string; orderNumber: number }>;
}

export function KioskView({ menus, orders, loading, onSubmitOrder }: KioskViewProps) {
  const [zoneFilter, setZoneFilter] = useState<'all' | MenuZone>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('전체');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerLabel, setCustomerLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [recentOrderId, setRecentOrderId] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    orderNumber: number;
    totalAmount: number;
    totalTickets: number;
    totalItems: number;
  } | null>(null);

  const zoneMenus = useMemo(() => {
    return menus.filter((m) => (zoneFilter === 'all' ? true : m.zone === zoneFilter));
  }, [menus, zoneFilter]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const m of zoneMenus) {
      if (m.category) seen.add(m.category);
    }
    return ['전체', ...Array.from(seen)];
  }, [zoneMenus]);

  useEffect(() => {
    if (categoryFilter !== '전체' && !categories.includes(categoryFilter)) {
      setCategoryFilter('전체');
    }
  }, [categories, categoryFilter]);

  const visibleMenus = useMemo(() => {
    if (categoryFilter === '전체') return zoneMenus;
    return zoneMenus.filter((m) => m.category === categoryFilter);
  }, [zoneMenus, categoryFilter]);

  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  useEffect(() => {
    setCart((prev) => syncCartWithLiveMenus(prev, menus));
  }, [menus]);

  const recentOrder = useMemo(
    () => (recentOrderId ? orders.find((o) => o.id === recentOrderId) ?? null : null),
    [orders, recentOrderId]
  );

  const handleAdd = (menu: MenuItem) => {
    if (menu.soldOut) return;
    setError('');
    setCart((prev) => upsertCartItem(prev, menu));
  };

  const handleQty = (menuId: string, delta: number) => {
    setCart((prev) => updateCartItemQty(prev, menuId, delta));
  };

  const handleOrder = async () => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const snapshotTotals = calculateCartTotals(cart);
      const res = await onSubmitOrder(cart, customerLabel);
      setRecentOrderId(res.id);
      setSubmittedReceipt({
        orderNumber: res.orderNumber,
        totalAmount: snapshotTotals.totalAmount,
        totalTickets: snapshotTotals.totalTickets,
        totalItems: snapshotTotals.totalItems,
      });
      setCart([]);
      setCustomerLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '주문 접수에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Crisp Royal Blue Kiosk Hero Strip */}
      <section className="rounded-2xl bg-gradient-to-r from-[#0B3AA4] to-[#082A78] text-white px-6 sm:px-8 py-6 sm:py-7 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C8DCFF] mb-1">
            MGM 3-9 셀프 주문
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
            손님용 키오스크
          </h1>
          <p className="text-sm text-[#DCE8FF] mt-1.5">
            원하는 메뉴를 담고 주문하기를 누르면 카운터 화면에 실시간으로 전송됩니다.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white/15 p-1 rounded-xl self-start sm:self-auto">
          {(
            [
              { id: 'all', label: '전체 메뉴' },
              { id: 'counter', label: '카운터용' },
              { id: 'concession', label: '매점용' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setZoneFilter(tab.id);
                setCategoryFilter('전체');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                zoneFilter === tab.id
                  ? 'bg-white text-[#0B3AA4]'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Live status notice for the guest's most recent order */}
      {recentOrder && !submittedReceipt && (
        <div className="mb-6 rounded-xl bg-white border border-[#BFD4FD] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-base font-extrabold text-[#0B3AA4] tabular-nums">
              {formatOrderNumber(recentOrder.orderNumber)}
            </span>
            <span className="text-sm text-[#314468]">
              최근 주문 상태:{' '}
              <strong className="text-[#0B3AA4] font-bold">
                {getStatusLabel(recentOrder.status)}
              </strong>
            </span>
            {recentOrder.status === 'accepted' && (
              <span className="text-xs text-[#4B5E82]">
                · 카운터에 티켓 {formatTickets(recentOrder.totalTickets)}을 전달해 주세요
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setRecentOrderId(null)}
            className="text-xs font-semibold text-[#5A6D92] hover:text-[#0B3AA4]"
          >
            닫기
          </button>
        </div>
      )}

      {/* Mobile quick jump to order cart */}
      {cart.length > 0 && (
        <div className="lg:hidden mb-4">
          <a
            href="#kiosk-order-cart"
            className="w-full h-11 px-4 rounded-xl bg-[#0B3AA4] text-white text-sm font-bold flex items-center justify-between transition-colors hover:bg-[#092D80]"
          >
            <span>담긴 메뉴 {totals.totalItems}개</span>
            <span className="tabular-nums">티켓 {formatTickets(totals.totalTickets)} · 주문서 보기</span>
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Menu Catalog Grid */}
        <section className="lg:col-span-8 space-y-4" aria-label="메뉴 목록">
          {!loading && categories.length > 2 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="메뉴 카테고리 필터">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors border ${
                    categoryFilter === cat
                      ? 'bg-[#0B3AA4] border-[#0B3AA4] text-white'
                      : 'bg-white border-[#DCE5F5] text-[#4B5E82] hover:border-[#0B3AA4] hover:text-[#0B3AA4]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-44 rounded-2xl bg-white border border-[#DCE5F5] p-5 animate-pulse flex flex-col justify-between"
                >
                  <div>
                    <div className="h-3 w-20 bg-[#E6EDF8] rounded mb-3" />
                    <div className="h-5 w-36 bg-[#E6EDF8] rounded mb-2" />
                    <div className="h-3 w-44 bg-[#EEF3FB] rounded" />
                  </div>
                  <div className="h-6 w-24 bg-[#E6EDF8] rounded" />
                </div>
              ))}
            </div>
          ) : visibleMenus.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#DCE5F5] p-12 text-center">
              <p className="text-base font-bold text-[#0F1D3A] mb-1">등록된 메뉴가 없습니다</p>
              <p className="text-sm text-[#5A6D92]">
                관리자 모드에서 카운터용 또는 매점용 메뉴를 추가해 주세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleMenus.map((menu) => {
                const inCartQty = cart.find((c) => c.menu.id === menu.id)?.qty ?? 0;
                return (
                  <button
                    key={menu.id}
                    type="button"
                    disabled={menu.soldOut}
                    onClick={() => handleAdd(menu)}
                    className={`group text-left rounded-2xl bg-white border p-5 flex flex-col justify-between min-h-[176px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3AA4] ${
                      menu.soldOut
                        ? 'border-[#E2E8F4] opacity-55 cursor-not-allowed'
                        : inCartQty > 0
                        ? 'border-[#0B3AA4] bg-[#F8FAFF]'
                        : 'border-[#DCE5F5] hover:border-[#0B3AA4]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5B6D91] mb-2">
                        <span>
                          {getZoneLabel(menu.zone)} · {menu.category}
                        </span>
                        {menu.soldOut ? (
                          <span className="font-semibold text-[#C62828]">품절</span>
                        ) : inCartQty > 0 ? (
                          <span className="font-bold text-[#0B3AA4] tabular-nums">
                            {inCartQty}개 담김
                          </span>
                        ) : null}
                      </div>
                      <h2 className="text-lg font-bold text-[#0F1D3A] leading-snug">
                        {menu.name}
                      </h2>
                      {menu.description && (
                        <p className="text-xs text-[#5B6D91] mt-1.5 leading-relaxed line-clamp-2">
                          {menu.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-4 mt-4 border-t border-[#EDF2FA] flex items-end justify-between gap-2">
                      <div>
                        <p className="text-xl font-extrabold text-[#0B3AA4] tabular-nums leading-none">
                          티켓 {formatTickets(menu.ticketCount)}
                        </p>
                      </div>
                      {!menu.soldOut && (
                        <span className="w-9 h-9 rounded-xl bg-[#EFF4FF] text-[#0B3AA4] group-hover:bg-[#0B3AA4] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                          <Plus className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Order Cart Sidebar */}
        <aside
          id="kiosk-order-cart"
          aria-label="선택한 주문 목록"
          className="lg:col-span-4 lg:sticky lg:top-24 scroll-mt-28 rounded-2xl bg-white border border-[#DCE5F5] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#E6ECF7]">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#0B3AA4]" />
              <h2 className="text-lg font-bold text-[#0F1D3A]">내 주문서</h2>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-semibold text-[#5B6D91] hover:text-[#C62828] transition-colors"
              >
                전체 비우기
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#33486E]">담긴 메뉴가 없습니다</p>
              <p className="text-xs text-[#6B7DA0] mt-1">
                왼쪽 메뉴를 눌러 주문서를 채워 보세요.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF2F9] max-h-[340px] overflow-y-auto my-2">
              {cart.map((entry) => (
                <li key={entry.menu.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#5B6D91]">
                      {getZoneLabel(entry.menu.zone)} · {entry.menu.category}
                    </p>
                    <p className="text-sm font-bold text-[#0F1D3A] truncate">
                      {entry.menu.name}
                    </p>
                    <p className="text-sm font-semibold text-[#0B3AA4] tabular-nums mt-0.5">
                      티켓 {formatTickets(entry.menu.ticketCount * entry.qty)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 pt-1">
                    <button
                      type="button"
                      aria-label={`${entry.menu.name} 수량 줄이기`}
                      onClick={() => handleQty(entry.menu.id, -1)}
                      className="w-8 h-8 rounded-lg border border-[#DCE5F5] text-[#33486E] hover:border-[#0B3AA4] hover:text-[#0B3AA4] flex items-center justify-center transition-colors"
                    >
                      {entry.qty === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                    </button>
                    <span className="w-6 text-center text-sm font-bold tabular-nums text-[#0F1D3A]">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`${entry.menu.name} 수량 늘리기`}
                      onClick={() => handleQty(entry.menu.id, 1)}
                      className="w-8 h-8 rounded-lg border border-[#DCE5F5] text-[#33486E] hover:border-[#0B3AA4] hover:text-[#0B3AA4] flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="pt-4 border-t border-[#E6ECF7] space-y-4">
            <div>
              <label
                htmlFor="kiosk-customer-label"
                className="block text-xs font-semibold text-[#33486E] mb-1.5"
              >
                호출명 / 메모 (선택)
              </label>
              <input
                id="kiosk-customer-label"
                type="text"
                maxLength={FIELD_LIMITS.customerLabelMax}
                value={customerLabel}
                onChange={(e) => setCustomerLabel(e.target.value)}
                placeholder="예: 3학년 9반 김민수"
                className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFEE] bg-[#F8FAFE] text-sm text-[#0F1D3A] placeholder:text-[#8696B5] focus:outline-none focus:border-[#0B3AA4] focus:bg-white transition-colors"
              />
            </div>

            <div className="rounded-xl bg-[#F4F7FC] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#4B5E82]">
                <span>선택 수량</span>
                <span className="font-semibold text-[#0F1D3A] tabular-nums">{totals.totalItems}개</span>
              </div>
              <div className="flex items-baseline justify-between pt-2 border-t border-[#DCE5F5]">
                <span className="text-sm font-bold text-[#0F1D3A]">총 필요 티켓</span>
                <span className="text-2xl font-extrabold text-[#0B3AA4] tabular-nums">
                  {formatTickets(totals.totalTickets)}
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#C62828]">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleOrder()}
              disabled={cart.length === 0 || submitting}
              className="w-full h-13 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] disabled:bg-[#BFD0EE] disabled:cursor-not-allowed text-white text-base font-bold transition-colors"
            >
              {submitting ? '카운터로 전송 중...' : '카운터로 주문하기'}
            </button>
          </div>
        </aside>
      </div>

      {/* Order Confirmation Modal */}
      {submittedReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kiosk-receipt-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071942]/55 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCE5F5] p-7 text-center animate-subtle-enter">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF4FF] text-[#0B3AA4] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 id="kiosk-receipt-title" className="text-xl font-extrabold text-[#0F1D3A]">
              주문이 카운터로 전송되었습니다
            </h2>
            <p className="text-sm text-[#4B5E82] mt-1.5">
              아래 주문 번호를 확인하고 카운터에서 티켓을 제출해 주세요.
            </p>

            <div className="my-6 rounded-2xl bg-[#0B3AA4] text-white py-6 px-4">
              <p className="text-xs font-semibold text-[#C8DCFF] mb-1">주문 번호</p>
              <p className="font-mono text-5xl font-extrabold tracking-tight tabular-nums">
                {formatOrderNumber(submittedReceipt.orderNumber)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center py-3 px-4 rounded-xl bg-[#F4F7FC] mb-6">
              <div>
                <p className="text-[11px] text-[#5B6D91]">메뉴 수량</p>
                <p className="text-sm font-bold text-[#0F1D3A] tabular-nums mt-0.5">
                  {submittedReceipt.totalItems}개
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#5B6D91]">필요 티켓</p>
                <p className="text-sm font-bold text-[#0B3AA4] tabular-nums mt-0.5">
                  {formatTickets(submittedReceipt.totalTickets)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSubmittedReceipt(null)}
              className="w-full h-12 rounded-xl bg-[#0B3AA4] hover:bg-[#092D80] text-white text-sm font-bold transition-colors"
            >
              새 주문 시작하기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
