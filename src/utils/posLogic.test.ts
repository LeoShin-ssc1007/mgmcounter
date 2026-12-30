import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  calculateTeamTicketTotals,
  canTransitionOrderStatus,
  deriveOrderChannels,
  formatOrderNumber,
  formatSeatLabel,
  formatTickets,
  formatWon,
  parseTableBadge,
  reorderMenus,
  sortMenus,
  summarizeOrdersByChannel,
  syncCartWithLiveMenus,
  updateCartItemQty,
  upsertCartItem,
  validateMenuInput,
  verifyAdminPin,
} from './posLogic';
import type { BoothOrder, CartItem, MenuItem } from '../types';

const counterItem: MenuItem = {
  id: 'm1',
  name: 'MGM 게임 패스',
  zone: 'counter',
  price: 2000,
  ticketCount: 2,
  category: '게임',
  description: '게임 2회 이용권',
  soldOut: false,
  sortOrder: 1,
};

const concessionItem: MenuItem = {
  id: 'm2',
  name: '블루 레모네이드',
  zone: 'concession',
  price: 1500,
  ticketCount: 1,
  category: '음료',
  description: '시원한 시그니처 에이드',
  soldOut: false,
  sortOrder: 2,
};

test('formatOrderNumber pads order sequence correctly', () => {
  assert.equal(formatOrderNumber(1), '#001');
  assert.equal(formatOrderNumber(42), '#042');
  assert.equal(formatOrderNumber(1024), '#1024');
});

test('formatWon and formatTickets render Korean units', () => {
  assert.equal(formatWon(3500), '3,500원');
  assert.equal(formatWon(0), '0원');
  assert.equal(formatTickets(12), '12장');
});

test('calculateCartTotals computes amount, tickets, and item count', () => {
  const cart: CartItem[] = [
    { menu: counterItem, qty: 2 },
    { menu: concessionItem, qty: 1 },
  ];
  assert.deepEqual(calculateCartTotals(cart), {
    totalAmount: 5500,
    totalTickets: 5,
    totalItems: 3,
  });
});

test('upsertCartItem and updateCartItemQty manage cart state accurately', () => {
  let cart: CartItem[] = [];
  cart = upsertCartItem(cart, counterItem);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].qty, 1);

  cart = upsertCartItem(cart, counterItem);
  assert.equal(cart[0].qty, 2);

  cart = updateCartItemQty(cart, 'm1', -1);
  assert.equal(cart[0].qty, 1);

  cart = updateCartItemQty(cart, 'm1', -1);
  assert.equal(cart.length, 0);
});

test('deriveOrderChannels identifies counter and concession presence', () => {
  assert.deepEqual(
    deriveOrderChannels([{ zone: 'counter' }, { zone: 'concession' }]),
    { hasCounter: true, hasConcession: true }
  );
  assert.deepEqual(deriveOrderChannels([{ zone: 'concession' }]), {
    hasCounter: false,
    hasConcession: true,
  });
});

test('calculateTeamTicketTotals computes grand total and percentages', () => {
  assert.deepEqual(calculateTeamTicketTotals(0, 0), {
    team1: 0,
    team2: 0,
    grandTotal: 0,
    team1Percent: 50,
    team2Percent: 50,
  });
  assert.deepEqual(calculateTeamTicketTotals(12, 8), {
    team1: 12,
    team2: 8,
    grandTotal: 20,
    team1Percent: 60,
    team2Percent: 40,
  });
});

test('canTransitionOrderStatus enforces state machine rules', () => {
  assert.equal(canTransitionOrderStatus('waiting_accept', 'accepted'), true);
  assert.equal(canTransitionOrderStatus('waiting_accept', 'completed'), false);
  assert.equal(canTransitionOrderStatus('accepted', 'completed'), true);
  assert.equal(canTransitionOrderStatus('completed', 'waiting_accept'), false);
  assert.equal(canTransitionOrderStatus('cancelled', 'accepted'), false);
});

test('verifyAdminPin validates 0309 strictly', () => {
  assert.equal(verifyAdminPin('0309'), true);
  assert.equal(verifyAdminPin(' 0309 '), true);
  assert.equal(verifyAdminPin('1234'), false);
  assert.equal(verifyAdminPin('0308'), false);
});

test('validateMenuInput catches invalid values and accepts valid menus', () => {
  assert.equal(
    validateMenuInput({
      name: '소떡소떡',
      zone: 'concession',
      price: 2000,
      ticketCount: 2,
      category: '간식',
      description: '매콤달콤 소스',
    }).valid,
    true
  );
  assert.equal(
    validateMenuInput({
      name: '',
      zone: 'concession',
      price: 2000,
      ticketCount: 2,
      category: '간식',
      description: '',
    }).valid,
    false
  );
  assert.equal(
    validateMenuInput({
      name: '오류메뉴',
      zone: 'counter',
      price: -100,
      ticketCount: 1,
      category: '게임',
      description: '',
    }).valid,
    false
  );
});

test('summarizeOrdersByChannel tallies counter and concession queues', () => {
  const sampleOrders: BoothOrder[] = [
    {
      id: 'o1',
      orderNumber: 1,
      source: 'kiosk',
      status: 'waiting_accept',
      customerLabel: '',
      items: [],
      hasCounter: true,
      hasConcession: true,
      totalAmount: 3500,
      totalTickets: 3,
      team: 'none',
      concessionReady: false,
      sentToConcession: false,
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'o2',
      orderNumber: 2,
      source: 'kiosk',
      status: 'accepted',
      customerLabel: '',
      items: [],
      hasCounter: false,
      hasConcession: true,
      totalAmount: 1500,
      totalTickets: 1,
      team: 'none',
      concessionReady: false,
      sentToConcession: true,
      createdAt: 2,
      updatedAt: 2,
    },
    {
      id: 'o3',
      orderNumber: 3,
      source: 'kiosk',
      status: 'completed',
      customerLabel: '',
      items: [],
      hasCounter: true,
      hasConcession: true,
      totalAmount: 2000,
      totalTickets: 2,
      team: 'team1',
      concessionReady: true,
      sentToConcession: true,
      createdAt: 3,
      updatedAt: 3,
    },
  ];
  assert.deepEqual(summarizeOrdersByChannel(sampleOrders), {
    counterWaiting: 1,
    counterAccepted: 1,
    counterCompleted: 1,
    concessionPending: 1,
    concessionCompleted: 1,
  });
});

test('syncCartWithLiveMenus updates edited items and removes deleted or sold-out items', () => {
  const cart: CartItem[] = [
    { menu: counterItem, qty: 2 },
    { menu: concessionItem, qty: 1 },
  ];
  const updatedCounter: MenuItem = { ...counterItem, name: 'MGM 패스 리뉴얼', ticketCount: 3 };
  const soldOutConcession: MenuItem = { ...concessionItem, soldOut: true };

  const synced = syncCartWithLiveMenus(cart, [updatedCounter, soldOutConcession]);
  assert.equal(synced.length, 1);
  assert.equal(synced[0].menu.name, 'MGM 패스 리뉴얼');
  assert.equal(synced[0].menu.ticketCount, 3);
  assert.equal(synced[0].qty, 2);

  assert.equal(syncCartWithLiveMenus(cart, []).length, 0);
});

test('sortMenus sorts by custom order, Korean name, and ticket count', () => {
  const list = [
    { id: 'a', name: '청포도에이드', sortOrder: 2, ticketCount: 2 },
    { id: 'b', name: '레몬에이드', sortOrder: 1, ticketCount: 1 },
    { id: 'c', name: 'T1 Set', sortOrder: 3, ticketCount: 4 },
  ];
  assert.deepEqual(sortMenus(list, 'custom').map((x) => x.id), ['b', 'a', 'c']);
  assert.deepEqual(sortMenus(list, 'name_asc').map((x) => x.id), ['b', 'a', 'c']);
  assert.deepEqual(sortMenus(list, 'name_desc').map((x) => x.id), ['c', 'a', 'b']);
  assert.deepEqual(sortMenus(list, 'tickets_desc').map((x) => x.id), ['c', 'a', 'b']);
});

test('reorderMenus moves item and reassigns sequential sortOrder', () => {
  const list = [
    { id: 'm1', sortOrder: 1 },
    { id: 'm2', sortOrder: 2 },
    { id: 'm3', sortOrder: 3 },
  ];
  const reordered = reorderMenus(list, 2, 0);
  assert.deepEqual(
    reordered.map((x) => ({ id: x.id, sortOrder: x.sortOrder })),
    [
      { id: 'm3', sortOrder: 1 },
      { id: 'm1', sortOrder: 2 },
      { id: 'm2', sortOrder: 3 },
    ]
  );
  assert.equal(reorderMenus(list, 1, 1), list);
});

test('advanceSecretTapState triggers exactly on the 9th consecutive tap and resets after idle', async () => {
  const { advanceSecretTapState } = await import('./posLogic.ts');
  let count = 0;
  let last = 0;
  for (let i = 1; i <= 8; i++) {
    const res = advanceSecretTapState(count, last, i * 200);
    assert.equal(res.triggered, false);
    assert.equal(res.count, i);
    count = res.count;
    last = res.lastTapAt;
  }
  const triggerRes = advanceSecretTapState(count, last, 1800);
  assert.equal(triggerRes.triggered, true);
  assert.equal(triggerRes.count, 0);

  // Idle reset after > 3500ms
  const resetRes = advanceSecretTapState(5, 1000, 6000);
  assert.equal(resetRes.triggered, false);
  assert.equal(resetRes.count, 1);
});

test('checkTicketQuantityMatch compares expected and received tickets accurately', async () => {
  const { checkTicketQuantityMatch } = await import('./posLogic.ts');
  assert.deepEqual(checkTicketQuantityMatch(4, 4), { matched: true, diff: 0 });
  assert.deepEqual(checkTicketQuantityMatch(4, 3), { matched: false, diff: -1 });
  assert.deepEqual(checkTicketQuantityMatch(4, 5), { matched: false, diff: 1 });
});

test('calculateOrderHeadcountTotal and isConcessionOrderVisible enforce send-to-concession gate', async () => {
  const { calculateOrderHeadcountTotal, isConcessionOrderVisible } = await import('./posLogic.ts');
  const baseOrder = {
    id: 'o1',
    orderNumber: 1,
    source: 'kiosk' as const,
    status: 'completed' as const,
    customerLabel: '',
    items: [],
    hasCounter: false,
    hasConcession: true,
    totalAmount: 0,
    totalTickets: 2,
    team: 'team1' as const,
    concessionReady: false,
    createdAt: 0,
    updatedAt: 0,
  };
  assert.equal(isConcessionOrderVisible(baseOrder), false);
  assert.equal(isConcessionOrderVisible({ ...baseOrder, sentToConcession: false }), false);
  assert.equal(isConcessionOrderVisible({ ...baseOrder, sentToConcession: true }), true);
  assert.equal(isConcessionOrderVisible({ ...baseOrder, status: 'cancelled', sentToConcession: true }), false);

  assert.equal(
    calculateOrderHeadcountTotal([
      { status: 'completed', visitorCount: 2 },
      { status: 'accepted', visitorCount: 5 },
      { status: 'completed', visitorCount: 3 },
      { status: 'completed' },
    ]),
    5
  );
});

test('formatSeatLabel and parseTableBadge format and recognize booth table numbers', () => {
  assert.equal(formatSeatLabel(null), '');
  assert.equal(formatSeatLabel(3), '3번 테이블');
  assert.equal(formatSeatLabel('takeout'), '포장/대기');

  assert.deepEqual(parseTableBadge('3번 테이블'), {
    kind: 'table',
    number: '3',
    label: '3번 테이블',
  });
  assert.deepEqual(parseTableBadge('테이블 5'), {
    kind: 'table',
    number: '5',
    label: '5번 테이블',
  });
  assert.deepEqual(parseTableBadge('2번'), {
    kind: 'table',
    number: '2',
    label: '2번 테이블',
  });
  assert.deepEqual(parseTableBadge('포장/대기'), {
    kind: 'takeout',
    label: '포장/대기',
  });
  assert.deepEqual(parseTableBadge('김민수'), {
    kind: 'custom',
    label: '김민수',
  });
  assert.equal(parseTableBadge('   '), null);
});

test('toggleChecklistIndex, getChecklistProgress, and pruneChecklistMap manage receipt checks safely', async () => {
  const { toggleChecklistIndex, getChecklistProgress, pruneChecklistMap } = await import('./posLogic.ts');

  let checked: number[] = [];
  checked = toggleChecklistIndex(checked, 1);
  assert.deepEqual(checked, [1]);
  assert.deepEqual(getChecklistProgress(checked, 2), {
    checkedCount: 1,
    totalCount: 2,
    allChecked: false,
  });

  checked = toggleChecklistIndex(checked, 0);
  assert.deepEqual(checked, [0, 1]);
  assert.deepEqual(getChecklistProgress(checked, 2), {
    checkedCount: 2,
    totalCount: 2,
    allChecked: true,
  });

  // Uncheck item 1 stays accurate
  checked = toggleChecklistIndex(checked, 1);
  assert.deepEqual(checked, [0]);

  // Invalid / out-of-range indices are ignored
  assert.deepEqual(getChecklistProgress([0, 99, -1, 0], 2), {
    checkedCount: 1,
    totalCount: 2,
    allChecked: false,
  });
  assert.deepEqual(getChecklistProgress([], 0), {
    checkedCount: 0,
    totalCount: 0,
    allChecked: false,
  });

  // Pruning keeps only active order IDs with non-empty checks
  assert.deepEqual(
    pruneChecklistMap({ o1: [0], o2: [], o3: [1, 2] }, ['o1', 'o2']),
    { o1: [0] }
  );
});

test('tableDocId, buildTableOccupancyMap, isTableOccupied, and getTableStatusLabel handle table states', async () => {
  const {
    tableDocId,
    buildTableOccupancyMap,
    isTableOccupied,
    getTableStatusLabel,
  } = await import('./posLogic.ts');

  assert.equal(tableDocId(1), 'table_1');
  assert.equal(tableDocId(5), 'table_5');

  const map = buildTableOccupancyMap([
    { tableNumber: 3, occupied: true, orderNumber: 51, updatedAt: 1000 },
    { tableNumber: 4, occupied: false, orderNumber: 0, updatedAt: 2000 },
  ]);

  assert.equal(isTableOccupied(map, 3), true);
  assert.equal(isTableOccupied(map, 4), false);
  assert.equal(isTableOccupied(map, 1), false);
  assert.equal(getTableStatusLabel(map.get(3)), '사용 중');
  assert.equal(getTableStatusLabel(map.get(4)), '빈 테이블');
  assert.equal(getTableStatusLabel(undefined), '빈 테이블');
});

test('getTableRecommendedCapacity and buildEffectiveTableOccupancyMap auto-occupy from orders and merge guestCount', async () => {
  const {
    getTableRecommendedCapacity,
    buildEffectiveTableOccupancyMap,
    isTableOccupied,
  } = await import('./posLogic.ts');

  assert.equal(getTableRecommendedCapacity(1).label, '4인용 권장');
  assert.equal(getTableRecommendedCapacity(2).label, '4인용 권장');
  assert.equal(getTableRecommendedCapacity(3).label, '4인용 권장');
  assert.equal(getTableRecommendedCapacity(4).label, '2인용 권장');
  assert.equal(getTableRecommendedCapacity(5).label, '2인용 권장');

  const mkOrder = (overrides: Partial<BoothOrder>): BoothOrder => ({
    id: 'ord_1',
    orderNumber: 1,
    source: 'kiosk',
    status: 'waiting_accept',
    customerLabel: '1번 테이블',
    items: [],
    hasCounter: true,
    hasConcession: false,
    totalAmount: 0,
    totalTickets: 2,
    team: 'none',
    concessionReady: false,
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  });

  const tables = [
    // Table 2 was cleared at t=5000
    { tableNumber: 2 as const, occupied: false, orderNumber: 0, guestCount: 0, updatedAt: 5000 },
    // Table 3 is occupied by order #30 with 0 guests stored on tableState yet
    { tableNumber: 3 as const, occupied: true, orderNumber: 30, guestCount: 0, updatedAt: 3000 },
    // Table 4 was cleared at t=2000, then a newer order #40 arrived at t=4000
    { tableNumber: 4 as const, occupied: false, orderNumber: 0, guestCount: 0, updatedAt: 2000 },
  ];

  const orders: BoothOrder[] = [
    // Table 1 has NO tableState doc -> must auto-occupy
    mkOrder({ id: 'o1', orderNumber: 10, customerLabel: '1번 테이블', status: 'waiting_accept', visitorCount: 0, createdAt: 1000 }),
    // Table 2 has older order BEFORE clear -> must stay empty
    mkOrder({ id: 'o2', orderNumber: 20, customerLabel: '2번 테이블', status: 'completed', visitorCount: 2, createdAt: 3000 }),
    // Table 3 matches order #30 with visitorCount=3 -> must merge guestCount=3
    mkOrder({ id: 'o3', orderNumber: 30, customerLabel: '3번 테이블', status: 'completed', visitorCount: 3, createdAt: 2500 }),
    // Table 4 has newer order AFTER clear -> must auto-occupy
    mkOrder({ id: 'o4', orderNumber: 40, customerLabel: '4번 테이블', status: 'accepted', visitorCount: 2, createdAt: 4000 }),
    // Table 5 has cancelled order -> must stay empty
    mkOrder({ id: 'o5', orderNumber: 50, customerLabel: '5번 테이블', status: 'cancelled', visitorCount: 4, createdAt: 6000 }),
  ];

  const effective = buildEffectiveTableOccupancyMap(tables, orders);

  assert.equal(isTableOccupied(effective, 1), true);
  assert.equal(effective.get(1)?.orderNumber, 10);

  assert.equal(isTableOccupied(effective, 2), false);

  assert.equal(isTableOccupied(effective, 3), true);
  assert.equal(effective.get(3)?.guestCount, 3);

  assert.equal(isTableOccupied(effective, 4), true);
  assert.equal(effective.get(4)?.orderNumber, 40);
  assert.equal(effective.get(4)?.guestCount, 2);

  assert.equal(isTableOccupied(effective, 5), false);
});

test('calculateFinalSettlement computes top menus, ties, ticket totals, and concession delivered count', async () => {
  const { calculateFinalSettlement } = await import('./posLogic.ts');

  const empty = calculateFinalSettlement([], { team1Tickets: 0, team2Tickets: 0 });
  assert.equal(empty.topMenu, null);
  assert.deepEqual(empty.tiedTopNames, []);
  assert.equal(empty.totalTickets, 0);
  assert.equal(empty.concessionDeliveredItems, 0);
  assert.equal(empty.concessionDeliveredOrders, 0);

  const sampleOrders = [
    {
      id: 'o1',
      orderNumber: 1,
      source: 'kiosk' as const,
      status: 'completed' as const,
      customerLabel: '1번 테이블',
      items: [
        { menuId: 'm1', name: '청포도에이드', zone: 'concession' as const, price: 0, ticketCount: 1, qty: 2 },
        { menuId: 'p1', name: '이용권 2장', zone: 'counter' as const, price: 0, ticketCount: 2, qty: 1 },
      ],
      hasCounter: true,
      hasConcession: true,
      totalAmount: 0,
      totalTickets: 4,
      team: 'team1' as const,
      visitorCount: 2,
      concessionReady: true,
      sentToConcession: true,
      createdAt: 1,
      updatedAt: 1,
    },
    {
      id: 'o2',
      orderNumber: 2,
      source: 'kiosk' as const,
      status: 'completed' as const,
      customerLabel: '2번 테이블',
      items: [
        { menuId: 'm2', name: '김볶밥', zone: 'concession' as const, price: 0, ticketCount: 1, qty: 2 },
        { menuId: 'm1', name: '청포도에이드', zone: 'concession' as const, price: 0, ticketCount: 1, qty: 1 },
      ],
      hasCounter: false,
      hasConcession: true,
      totalAmount: 0,
      totalTickets: 3,
      team: 'team2' as const,
      visitorCount: 3,
      concessionReady: false,
      sentToConcession: true,
      createdAt: 2,
      updatedAt: 2,
    },
    {
      id: 'o3',
      orderNumber: 3,
      source: 'kiosk' as const,
      status: 'cancelled' as const,
      customerLabel: '3번 테이블',
      items: [
        { menuId: 'm2', name: '김볶밥', zone: 'concession' as const, price: 0, ticketCount: 1, qty: 10 },
      ],
      hasCounter: false,
      hasConcession: true,
      totalAmount: 0,
      totalTickets: 10,
      team: 'none' as const,
      concessionReady: true,
      sentToConcession: true,
      createdAt: 3,
      updatedAt: 3,
    },
    {
      id: 'o4',
      orderNumber: 4,
      source: 'concession' as const,
      status: 'completed' as const,
      customerLabel: '',
      items: [
        { menuId: 'm2', name: '김볶밥', zone: 'concession' as const, price: 0, ticketCount: 1, qty: 1 },
      ],
      hasCounter: false,
      hasConcession: true,
      totalAmount: 0,
      totalTickets: 1,
      team: 'team2' as const,
      visitorCount: 1,
      concessionReady: true,
      sentToConcession: true,
      createdAt: 4,
      updatedAt: 4,
    },
  ];

  const report = calculateFinalSettlement(sampleOrders, { team1Tickets: 12, team2Tickets: 8 });
  assert.equal(report.totalTickets, 20);
  assert.equal(report.team1Tickets, 12);
  assert.equal(report.team2Tickets, 8);
  assert.equal(report.completedOrderCount, 3);
  assert.equal(report.totalVisitors, 6);
  // o1 (2 items) + o4 (1 item) delivered; o2 not ready; o3 cancelled
  assert.equal(report.concessionDeliveredItems, 3);
  assert.equal(report.concessionDeliveredOrders, 2);
  // 청포도에이드=3, 김볶밥=3 => tie!
  assert.equal(report.topMenu?.qty, 3);
  assert.deepEqual(report.tiedTopNames, ['김볶밥', '청포도에이드']);
});

