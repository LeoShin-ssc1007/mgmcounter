import type { BoothOrder, BoothStats, CartItem, MenuInput, MenuZone, OrderItem, OrderStatus, TableState } from '../types';

export const ADMIN_PIN = '0309';

export const FIELD_LIMITS = {
  menuNameMax: 60,
  menuCategoryMax: 30,
  menuDescMax: 120,
  customerLabelMax: 40,
  ticketLogReasonMax: 80,
  maxOrderItems: 20,
  maxPrice: 1000000,
  maxTicketsPerItem: 100,
} as const;

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  waiting_accept: ['accepted', 'cancelled'],
  accepted: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function formatOrderNumber(seq: number): string {
  const safe = Math.max(0, Math.floor(seq));
  return `#${String(safe).padStart(3, '0')}`;
}

export function formatWon(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `${safe.toLocaleString('ko-KR')}원`;
}

export function formatTickets(count: number): string {
  const safe = Math.max(0, Math.round(count));
  return `${safe.toLocaleString('ko-KR')}장`;
}

export function formatTimeKo(timestampMs: number): string {
  if (!timestampMs || Number.isNaN(timestampMs)) return '--:--';
  const d = new Date(timestampMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function calculateCartTotals(cart: CartItem[]): {
  totalAmount: number;
  totalTickets: number;
  totalItems: number;
} {
  let totalAmount = 0;
  let totalTickets = 0;
  let totalItems = 0;

  for (const entry of cart) {
    const qty = Math.max(0, Math.floor(entry.qty));
    if (qty === 0) continue;
    totalAmount += Math.max(0, entry.menu.price) * qty;
    totalTickets += Math.max(0, entry.menu.ticketCount) * qty;
    totalItems += qty;
  }

  return { totalAmount, totalTickets, totalItems };
}

export function cartToOrderItems(cart: CartItem[]): OrderItem[] {
  return cart
    .filter((entry) => entry.qty > 0)
    .slice(0, FIELD_LIMITS.maxOrderItems)
    .map((entry) => {
      const displayName = entry.optionSummary
        ? `${entry.menu.name} (${entry.optionSummary})`
        : entry.menu.name;
      return {
        menuId: entry.menu.id,
        name: displayName.slice(0, FIELD_LIMITS.menuNameMax),
        zone: entry.menu.zone,
        price: Math.max(0, Math.round(entry.menu.price)),
        ticketCount: Math.max(0, Math.round(entry.menu.ticketCount)),
        qty: Math.max(1, Math.floor(entry.qty)),
      };
    });
}

export function deriveOrderChannels(items: Pick<OrderItem, 'zone'>[]): {
  hasCounter: boolean;
  hasConcession: boolean;
} {
  let hasCounter = false;
  let hasConcession = false;
  for (const item of items) {
    if (item.zone === 'counter') hasCounter = true;
    if (item.zone === 'concession') hasConcession = true;
  }
  return { hasCounter, hasConcession };
}

export function calculateTeamTicketTotals(team1Tickets: number, team2Tickets: number): {
  team1: number;
  team2: number;
  grandTotal: number;
  team1Percent: number;
  team2Percent: number;
} {
  const team1 = Math.max(0, Math.floor(team1Tickets));
  const team2 = Math.max(0, Math.floor(team2Tickets));
  const grandTotal = team1 + team2;
  if (grandTotal === 0) {
    return { team1, team2, grandTotal: 0, team1Percent: 50, team2Percent: 50 };
  }
  const team1Percent = Math.round((team1 / grandTotal) * 100);
  return {
    team1,
    team2,
    grandTotal,
    team1Percent,
    team2Percent: 100 - team1Percent,
  };
}

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

export function verifyAdminPin(pin: string): boolean {
  return pin.trim() === ADMIN_PIN;
}

export function validateMenuInput(input: MenuInput): { valid: boolean; error?: string } {
  const name = input.name.trim();
  const category = input.category.trim();
  const description = input.description.trim();

  if (!name) return { valid: false, error: '메뉴 이름을 입력해 주세요.' };
  if (name.length > FIELD_LIMITS.menuNameMax) {
    return { valid: false, error: `메뉴 이름은 ${FIELD_LIMITS.menuNameMax}자 이내로 입력해 주세요.` };
  }
  if (input.zone !== 'counter' && input.zone !== 'concession') {
    return { valid: false, error: '카운터용 또는 매점용 구분을 선택해 주세요.' };
  }
  if (!Number.isFinite(input.price) || input.price < 0 || input.price > FIELD_LIMITS.maxPrice) {
    return { valid: false, error: '가격은 0원 이상 1,000,000원 이하로 입력해 주세요.' };
  }
  if (
    !Number.isFinite(input.ticketCount) ||
    input.ticketCount < 0 ||
    input.ticketCount > FIELD_LIMITS.maxTicketsPerItem
  ) {
    return { valid: false, error: '티켓 개수는 0장 이상 100장 이하로 입력해 주세요.' };
  }
  if (!category) return { valid: false, error: '카테고리를 입력해 주세요.' };
  if (category.length > FIELD_LIMITS.menuCategoryMax) {
    return { valid: false, error: `카테고리는 ${FIELD_LIMITS.menuCategoryMax}자 이내로 입력해 주세요.` };
  }
  if (description.length > FIELD_LIMITS.menuDescMax) {
    return { valid: false, error: `설명은 ${FIELD_LIMITS.menuDescMax}자 이내로 입력해 주세요.` };
  }
  return { valid: true };
}

export function getZoneLabel(zone: MenuZone): string {
  return zone === 'counter' ? '카운터용' : '매점용';
}

export function getStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'waiting_accept':
      return '수락 대기';
    case 'accepted':
      return '티켓 확인 대기';
    case 'completed':
      return '티켓 수령 완료';
    case 'cancelled':
      return '취소됨';
  }
}

export function summarizeOrdersByChannel(orders: BoothOrder[]): {
  counterWaiting: number;
  counterAccepted: number;
  counterCompleted: number;
  concessionPending: number;
  concessionCompleted: number;
} {
  let counterWaiting = 0;
  let counterAccepted = 0;
  let counterCompleted = 0;
  let concessionPending = 0;
  let concessionCompleted = 0;

  for (const order of orders) {
    if (order.status === 'waiting_accept') counterWaiting += 1;
    if (order.status === 'accepted') counterAccepted += 1;
    if (order.status === 'completed') counterCompleted += 1;

    if (order.hasConcession && order.sentToConcession === true && (order.status === 'accepted' || order.status === 'completed')) {
      if (order.concessionReady) concessionCompleted += 1;
      else concessionPending += 1;
    }
  }

  return {
    counterWaiting,
    counterAccepted,
    counterCompleted,
    concessionPending,
    concessionCompleted,
  };
}

export function upsertCartItem(cart: CartItem[], menu: CartItem['menu']): CartItem[] {
  const idx = cart.findIndex((entry) => entry.menu.id === menu.id);
  if (idx >= 0) {
    return cart.map((entry, i) => (i === idx ? { ...entry, qty: entry.qty + 1 } : entry));
  }
  if (cart.length >= FIELD_LIMITS.maxOrderItems) return cart;
  return [...cart, { menu, qty: 1 }];
}

export function updateCartItemQty(cart: CartItem[], menuId: string, delta: number): CartItem[] {
  return cart
    .map((entry) => (entry.menu.id === menuId ? { ...entry, qty: entry.qty + delta } : entry))
    .filter((entry) => entry.qty > 0);
}

export function syncCartWithLiveMenus(cart: CartItem[], menus: CartItem['menu'][]): CartItem[] {
  if (cart.length === 0) return cart;
  const menuMap = new Map(menus.map((m) => [m.id, m]));
  const next: CartItem[] = [];
  for (const entry of cart) {
    const live = menuMap.get(entry.menu.id);
    if (!live || live.soldOut) continue;
    next.push({ menu: live, qty: entry.qty });
  }
  return next;
}

export type MenuSortMode = 'custom' | 'name_asc' | 'name_desc' | 'tickets_asc' | 'tickets_desc';

export function sortMenus<T extends { name: string; sortOrder: number; ticketCount: number }>(
  items: T[],
  mode: MenuSortMode
): T[] {
  const copy = [...items];
  switch (mode) {
    case 'name_asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    case 'name_desc':
      return copy.sort((a, b) => b.name.localeCompare(a.name, 'ko'));
    case 'tickets_asc':
      return copy.sort((a, b) => a.ticketCount - b.ticketCount || a.name.localeCompare(b.name, 'ko'));
    case 'tickets_desc':
      return copy.sort((a, b) => b.ticketCount - a.ticketCount || a.name.localeCompare(b.name, 'ko'));
    case 'custom':
    default:
      return copy.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'ko'));
  }
}

export function reorderMenus<T extends { id: string; sortOrder: number }>(
  items: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
}

export const HOME_SECRET_TAP_COUNT = 9;
export const HOME_SECRET_TAP_RESET_MS = 3500;

export function advanceSecretTapState(
  prevCount: number,
  lastTapAt: number,
  now: number,
  threshold: number = HOME_SECRET_TAP_COUNT,
  resetMs: number = HOME_SECRET_TAP_RESET_MS
): { count: number; lastTapAt: number; triggered: boolean } {
  const withinWindow = lastTapAt > 0 && now - lastTapAt <= resetMs;
  const nextCount = withinWindow ? prevCount + 1 : 1;
  if (nextCount >= threshold) {
    return { count: 0, lastTapAt: 0, triggered: true };
  }
  return { count: nextCount, lastTapAt: now, triggered: false };
}

export function checkTicketQuantityMatch(
  expectedTickets: number,
  receivedTickets: number
): { matched: boolean; diff: number } {
  const expected = Math.max(0, Math.round(expectedTickets));
  const received = Math.max(0, Math.round(receivedTickets));
  return {
    matched: expected === received,
    diff: received - expected,
  };
}

export function calculateOrderHeadcountTotal(
  orders: Array<Pick<BoothOrder, 'status' | 'visitorCount'>>
): number {
  let total = 0;
  for (const order of orders) {
    if (order.status === 'completed') {
      total += Math.max(0, Math.floor(order.visitorCount ?? 0));
    }
  }
  return total;
}

export function isConcessionOrderVisible(order: BoothOrder): boolean {
  if (!order.hasConcession) return false;
  if (order.status === 'cancelled') return false;
  return order.sentToConcession === true;
}

export const SEAT_NUMBERS = [1, 2, 3, 4, 5] as const;
export type SeatNumber = (typeof SEAT_NUMBERS)[number];
export type SeatSelection = SeatNumber | 'takeout' | null;
export const TAKEOUT_SEAT_LABEL = '포장/대기';

export function formatSeatLabel(seat: SeatSelection): string {
  if (seat === null) return '';
  if (seat === 'takeout') return TAKEOUT_SEAT_LABEL;
  return `${seat}번 테이블`;
}

export type TableBadgeInfo =
  | { kind: 'table'; number: string; label: string }
  | { kind: 'takeout'; label: string }
  | { kind: 'custom'; label: string };

export function parseTableBadge(customerLabel: string | undefined | null): TableBadgeInfo | null {
  const trimmed = (customerLabel ?? '').trim();
  if (!trimmed) return null;

  if (trimmed === TAKEOUT_SEAT_LABEL || trimmed === '포장' || trimmed === '대기') {
    return { kind: 'takeout', label: TAKEOUT_SEAT_LABEL };
  }

  const tableMatch = trimmed.match(/^(?:테이블\s*)?([1-9]\d*)(?:\s*번(?:\s*테이블|\s*자리)?)?$/);
  if (tableMatch) {
    return {
      kind: 'table',
      number: tableMatch[1],
      label: `${tableMatch[1]}번 테이블`,
    };
  }

  return { kind: 'custom', label: trimmed };
}

export function toggleChecklistIndex(
  currentIndices: number[],
  index: number
): number[] {
  if (!Number.isInteger(index) || index < 0) return currentIndices;
  const set = new Set(currentIndices);
  if (set.has(index)) {
    set.delete(index);
  } else {
    set.add(index);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function getChecklistProgress(
  checkedIndices: number[],
  totalItems: number
): { checkedCount: number; totalCount: number; allChecked: boolean } {
  const safeTotal = Math.max(0, Math.floor(totalItems));
  if (safeTotal === 0) {
    return { checkedCount: 0, totalCount: 0, allChecked: false };
  }
  const uniqueValid = new Set(
    checkedIndices.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < safeTotal)
  );
  const checkedCount = uniqueValid.size;
  return {
    checkedCount,
    totalCount: safeTotal,
    allChecked: checkedCount === safeTotal,
  };
}

export function pruneChecklistMap(
  map: Record<string, number[]>,
  activeOrderIds: string[]
): Record<string, number[]> {
  const activeSet = new Set(activeOrderIds);
  const next: Record<string, number[]> = {};
  for (const [orderId, indices] of Object.entries(map)) {
    if (activeSet.has(orderId) && Array.isArray(indices) && indices.length > 0) {
      next[orderId] = indices;
    }
  }
  return next;
}

export function tableDocId(num: SeatNumber): string {
  return `table_${num}`;
}

export function getTableRecommendedCapacity(num: SeatNumber): {
  capacity: 2 | 4;
  label: string;
} {
  if (num === 4 || num === 5) {
    return { capacity: 2, label: '2인용 권장' };
  }
  return { capacity: 4, label: '4인용 권장' };
}

export function buildTableOccupancyMap(tables: TableState[]): Map<SeatNumber, TableState> {
  const map = new Map<SeatNumber, TableState>();
  for (const t of tables) {
    if (SEAT_NUMBERS.includes(t.tableNumber)) {
      map.set(t.tableNumber, t);
    }
  }
  return map;
}

export function buildEffectiveTableOccupancyMap(
  tables: TableState[],
  orders: BoothOrder[]
): Map<SeatNumber, TableState> {
  const map = buildTableOccupancyMap(tables);
  const ordered = [...orders].sort(
    (a, b) => a.createdAt - b.createdAt || a.orderNumber - b.orderNumber
  );

  for (const order of ordered) {
    if (order.status === 'cancelled') continue;
    const badge = parseTableBadge(order.customerLabel);
    if (!badge || badge.kind !== 'table') continue;
    const num = Number(badge.number);
    if (!Number.isInteger(num) || num < 1 || num > 5) continue;
    const seat = num as SeatNumber;
    const orderGuests = Math.max(0, Math.min(50, Math.floor(order.visitorCount ?? 0)));
    const existing = map.get(seat);

    if (!existing) {
      map.set(seat, {
        tableNumber: seat,
        occupied: true,
        orderNumber: order.orderNumber,
        guestCount: orderGuests,
        updatedAt: order.createdAt,
      });
      continue;
    }

    if (!existing.occupied) {
      // Respect Counter POS "비우기" unless this order was placed strictly after clearing.
      if (order.createdAt > existing.updatedAt) {
        map.set(seat, {
          tableNumber: seat,
          occupied: true,
          orderNumber: order.orderNumber,
          guestCount: orderGuests,
          updatedAt: order.createdAt,
        });
      }
      continue;
    }

    if (existing.orderNumber === order.orderNumber) {
      const mergedGuests = Math.max(
        Math.max(0, Math.min(50, Math.floor(existing.guestCount ?? 0))),
        orderGuests
      );
      map.set(seat, {
        ...existing,
        guestCount: mergedGuests,
      });
    } else if (existing.orderNumber === 0 && order.createdAt > existing.updatedAt) {
      map.set(seat, {
        tableNumber: seat,
        occupied: true,
        orderNumber: order.orderNumber,
        guestCount: orderGuests,
        updatedAt: order.createdAt,
      });
    }
  }

  return map;
}

export function isTableOccupied(
  map: Map<SeatNumber, TableState> | undefined,
  seat: SeatNumber
): boolean {
  if (!map) return false;
  return Boolean(map.get(seat)?.occupied);
}

export function getTableStatusLabel(state: TableState | undefined): '사용 중' | '빈 테이블' {
  return state?.occupied ? '사용 중' : '빈 테이블';
}

export interface FinalSettlementItem {
  name: string;
  zone: 'counter' | 'concession';
  qty: number;
  ticketRevenue: number;
}

export interface FinalSettlementSummary {
  totalTickets: number;
  team1Tickets: number;
  team2Tickets: number;
  completedOrderCount: number;
  totalVisitors: number;
  concessionDeliveredItems: number;
  concessionDeliveredOrders: number;
  topMenu: FinalSettlementItem | null;
  tiedTopNames: string[];
  topMenus: FinalSettlementItem[];
}

export function calculateFinalSettlement(
  orders: BoothOrder[],
  stats: Pick<BoothStats, 'team1Tickets' | 'team2Tickets'>
): FinalSettlementSummary {
  const team1Tickets = Math.max(0, Math.floor(stats.team1Tickets));
  const team2Tickets = Math.max(0, Math.floor(stats.team2Tickets));
  const totalTickets = team1Tickets + team2Tickets;

  const menuMap = new Map<string, FinalSettlementItem>();
  let completedOrderCount = 0;
  let concessionDeliveredItems = 0;
  let concessionDeliveredOrders = 0;

  for (const order of orders) {
    if (order.status === 'completed') {
      completedOrderCount += 1;
      for (const item of order.items) {
        const cleanName = item.name.trim();
        if (!cleanName) continue;
        const safeQty = Math.max(0, Math.floor(item.qty));
        if (safeQty === 0) continue;
        const revenue = Math.max(0, Math.round(item.ticketCount)) * safeQty;
        const existing = menuMap.get(cleanName);
        if (existing) {
          existing.qty += safeQty;
          existing.ticketRevenue += revenue;
        } else {
          menuMap.set(cleanName, {
            name: cleanName,
            zone: item.zone,
            qty: safeQty,
            ticketRevenue: revenue,
          });
        }
      }
    }

    if (order.status !== 'cancelled' && order.concessionReady === true) {
      let orderConcessionItems = 0;
      for (const item of order.items) {
        if (item.zone === 'concession') {
          orderConcessionItems += Math.max(0, Math.floor(item.qty));
        }
      }
      if (orderConcessionItems > 0 || order.hasConcession) {
        concessionDeliveredOrders += 1;
        concessionDeliveredItems += orderConcessionItems;
      }
    }
  }

  const topMenus = Array.from(menuMap.values()).sort(
    (a, b) => b.qty - a.qty || a.name.localeCompare(b.name, 'ko')
  );
  const topMenu = topMenus[0] ?? null;
  const tiedTopNames = topMenu
    ? topMenus.filter((m) => m.qty === topMenu.qty).map((m) => m.name)
    : [];

  return {
    totalTickets,
    team1Tickets,
    team2Tickets,
    completedOrderCount,
    totalVisitors: calculateOrderHeadcountTotal(orders),
    concessionDeliveredItems,
    concessionDeliveredOrders,
    topMenu,
    tiedTopNames,
    topMenus,
  };
}

