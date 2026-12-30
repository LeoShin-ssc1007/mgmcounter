import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BoothOrder,
  BoothStats,
  CartItem,
  MenuInput,
  MenuItem,
  OrderSource,
  TableState,
  TeamId,
  TicketLog,
} from '../types';
import {
  calculateCartTotals,
  cartToOrderItems,
  deriveOrderChannels,
  FIELD_LIMITS,
  parseTableBadge,
  tableDocId,
  validateMenuInput,
  type SeatNumber,
} from '../utils/posLogic';

const MENUS_COL = 'menus';
const ORDERS_COL = 'orders';
const STATS_COL = 'boothStats';
const STATS_DOC_ID = 'summary';
const LOGS_COL = 'ticketLogs';
const TABLES_COL = 'tableStates';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export const MGM_CONCESSION_PRESET_MENUS: Array<Omit<MenuItem, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'mgm_drink_grape_s',
    name: '청포도에이드 (S)',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '음료',
    description: '청포도에이드 S 사이즈',
    soldOut: false,
    sortOrder: 1,
  },
  {
    id: 'mgm_drink_grape_j',
    name: '청포도에이드 (J)',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '음료',
    description: '청포도에이드 J(점보) 사이즈',
    soldOut: false,
    sortOrder: 2,
  },
  {
    id: 'mgm_drink_lemon_s',
    name: '레몬에이드 (S)',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '음료',
    description: '레몬에이드 S 사이즈',
    soldOut: false,
    sortOrder: 3,
  },
  {
    id: 'mgm_drink_lemon_j',
    name: '레몬에이드 (J)',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '음료',
    description: '레몬에이드 J(점보) 사이즈',
    soldOut: false,
    sortOrder: 4,
  },
  {
    id: 'mgm_food_shrimp_s',
    name: '통통한 살이 들어있는 야르 새우볶음밥 (S)',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '음식',
    description: '새우볶음밥 S 사이즈',
    soldOut: false,
    sortOrder: 5,
  },
  {
    id: 'mgm_food_shrimp_j',
    name: '통통한 살이 들어있는 야르 새우볶음밥 (J)',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '음식',
    description: '새우볶음밥 J(점보) 사이즈',
    soldOut: false,
    sortOrder: 6,
  },
  {
    id: 'mgm_food_kimchi_s',
    name: '줴줴이야 김치볶음밥 (S)',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '음식',
    description: '김치볶음밥 S 사이즈',
    soldOut: false,
    sortOrder: 7,
  },
  {
    id: 'mgm_food_kimchi_j',
    name: '줴줴이야 김치볶음밥 (J)',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '음식',
    description: '김치볶음밥 J(점보) 사이즈',
    soldOut: false,
    sortOrder: 8,
  },
  {
    id: 'mgm_snack_postick',
    name: '포스가 남다른 포스틱 쌰갈치',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '간식',
    description: '바삭한 감자 스낵',
    soldOut: false,
    sortOrder: 9,
  },
  {
    id: 'mgm_snack_squid',
    name: '오징어집에 왜 왔징어',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '간식',
    description: '고소한 오징어 스낵',
    soldOut: false,
    sortOrder: 10,
  },
  {
    id: 'mgm_snack_shrimp',
    name: '새우야 왜 맵새우?',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '간식',
    description: '매콤한 새우 스낵',
    soldOut: false,
    sortOrder: 11,
  },
  {
    id: 'mgm_snack_honey',
    name: '곰돌이 푸도 울고갈 꿀꽈배기',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '간식',
    description: '달콤한 꿀꽈배기 스낵',
    soldOut: false,
    sortOrder: 12,
  },
  {
    id: 'mgm_set_t1',
    name: 'T1 Set',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '세트',
    description: '줴줴이야 김치볶음밥(L) + 청포도 에이드',
    soldOut: false,
    sortOrder: 13,
  },
  {
    id: 'mgm_set_yoyi',
    name: 'YoYi Set',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '세트',
    description: '통통한 살이 들어있는 야르 새우볶음밥(L) + 새우야 왜 맵새우?',
    soldOut: false,
    sortOrder: 14,
  },
  {
    id: 'mgm_set_azas',
    name: 'Azas Set',
    zone: 'concession',
    price: 0,
    ticketCount: 2,
    category: '세트',
    description: '오징어집에 왜 왔징어 + 음료 택1(S)',
    soldOut: false,
    sortOrder: 15,
  },
  {
    id: 'mgm_set_wonder',
    name: 'Wonder재빈 Oppa Set',
    zone: 'concession',
    price: 0,
    ticketCount: 4,
    category: '세트',
    description: '볶음밥(S) 택1 + 음료 택1 + 과자 택1',
    soldOut: false,
    sortOrder: 16,
  },
  {
    id: 'mgm_set_loved',
    name: '당신은 사랑받기 위해 태어난 사람 Set',
    zone: 'concession',
    price: 0,
    ticketCount: 4,
    category: '세트',
    description: '전 메뉴 중 택4 (S 3개, L 1개)',
    soldOut: false,
    sortOrder: 17,
  },
];

export const INITIAL_SEED_MENUS: Array<Omit<MenuItem, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'seed_counter_pass',
    name: 'MGM 미니게임 1회권',
    zone: 'counter',
    price: 0,
    ticketCount: 1,
    category: '게임',
    description: '럭키 다이스·칩 챌린지 1회 참가',
    soldOut: false,
    sortOrder: 1,
  },
  {
    id: 'seed_counter_triple',
    name: 'MGM 올인원 3회권',
    zone: 'counter',
    price: 0,
    ticketCount: 3,
    category: '게임',
    description: '인기 부스 게임 3종 연속 체험',
    soldOut: false,
    sortOrder: 2,
  },
  {
    id: 'seed_counter_photo',
    name: '3-9 포토부스 촬영권',
    zone: 'counter',
    price: 0,
    ticketCount: 2,
    category: '체험',
    description: '즉석 프레임 인화 2매 포함',
    soldOut: false,
    sortOrder: 3,
  },
  {
    id: 'seed_counter_ticket1',
    name: '보너스 럭키드로우 응모',
    zone: 'counter',
    price: 0,
    ticketCount: 1,
    category: '이벤트',
    description: '폐막식 경품 추첨권 1매',
    soldOut: false,
    sortOrder: 4,
  },
  {
    id: 'seed_counter_vip',
    name: 'MGM 프리패스 세트',
    zone: 'counter',
    price: 0,
    ticketCount: 4,
    category: '세트',
    description: '게임 3회 + 포토부스 촬영권',
    soldOut: false,
    sortOrder: 5,
  },
  ...MGM_CONCESSION_PRESET_MENUS,
];

let seedPromise: Promise<void> | null = null;

export async function ensureInitialBoothData(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    const statsRef = doc(db, STATS_COL, STATS_DOC_ID);
    try {
      const shouldSeed = await runTransaction(db, async (tx) => {
        const snap = await tx.get(statsRef);
        if (snap.exists()) return false;
        tx.set(statsRef, {
          team1Tickets: 0,
          team2Tickets: 0,
          orderSeq: 0,
          updatedAt: serverTimestamp(),
        });
        return true;
      });

      if (shouldSeed) {
        const batch = writeBatch(db);
        for (const item of INITIAL_SEED_MENUS) {
          const ref = doc(db, MENUS_COL, item.id);
          batch.set(ref, {
            name: item.name,
            zone: item.zone,
            price: item.price,
            ticketCount: item.ticketCount,
            category: item.category,
            description: item.description,
            soldOut: item.soldOut,
            sortOrder: item.sortOrder,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    } catch (error) {
      seedPromise = null;
      handleFirestoreError(error, OperationType.WRITE, `${STATS_COL}/${STATS_DOC_ID}`);
    }
  })();
  return seedPromise;
}

export function subscribeMenus(
  onData: (menus: MenuItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, MENUS_COL),
    where('zone', 'in', ['counter', 'concession']),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MenuItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          zone: data.zone === 'concession' ? 'concession' : 'counter',
          price: Number(data.price ?? 0),
          ticketCount: Number(data.ticketCount ?? 0),
          category: String(data.category ?? '기본'),
          description: String(data.description ?? ''),
          soldOut: Boolean(data.soldOut),
          sortOrder: Number(data.sortOrder ?? 99),
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      items.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'ko'));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MENUS_COL);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeOrders(
  onData: (orders: BoothOrder[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, ORDERS_COL),
    where('status', 'in', ['waiting_accept', 'accepted', 'completed', 'cancelled']),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: BoothOrder[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderNumber: Number(data.orderNumber ?? 0),
          source:
            data.source === 'counter' || data.source === 'concession' ? data.source : 'kiosk',
          status:
            data.status === 'accepted' ||
            data.status === 'completed' ||
            data.status === 'cancelled'
              ? data.status
              : 'waiting_accept',
          customerLabel: String(data.customerLabel ?? ''),
          items: Array.isArray(data.items) ? data.items : [],
          hasCounter: Boolean(data.hasCounter),
          hasConcession: Boolean(data.hasConcession),
          totalAmount: Number(data.totalAmount ?? 0),
          totalTickets: Number(data.totalTickets ?? 0),
          team: data.team === 'team1' || data.team === 'team2' ? data.team : 'none',
          concessionReady: Boolean(data.concessionReady),
          sentToConcession: Boolean(data.sentToConcession),
          visitorCount: typeof data.visitorCount === 'number' ? Number(data.visitorCount) : 0,
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      });
      items.sort((a, b) => b.orderNumber - a.orderNumber || b.createdAt - a.createdAt);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeBoothStats(
  onData: (stats: BoothStats) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, STATS_COL, STATS_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({ team1Tickets: 0, team2Tickets: 0, orderSeq: 0, updatedAt: Date.now() });
        return;
      }
      const data = snap.data();
      onData({
        team1Tickets: Number(data.team1Tickets ?? 0),
        team2Tickets: Number(data.team2Tickets ?? 0),
        orderSeq: Number(data.orderSeq ?? 0),
        updatedAt: toMillis(data.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${STATS_COL}/${STATS_DOC_ID}`);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeTicketLogs(
  onData: (logs: TicketLog[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, LOGS_COL),
    where('team', 'in', ['team1', 'team2']),
    limit(80)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TicketLog[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          team: data.team === 'team2' ? 'team2' : 'team1',
          delta: Number(data.delta ?? 0),
          reason: String(data.reason ?? ''),
          source:
            data.source === 'manual' || data.source === 'reset' ? data.source : 'order',
          orderNumber: Number(data.orderNumber ?? 0),
          createdAt: toMillis(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAt - a.createdAt);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LOGS_COL);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeTableStates(
  onData: (tables: TableState[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, TABLES_COL),
    where('tableNumber', 'in', [1, 2, 3, 4, 5]),
    limit(10)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: TableState[] = [];
      for (const d of snapshot.docs) {
        const data = d.data();
        const num = Number(data.tableNumber);
        if (num >= 1 && num <= 5 && Number.isInteger(num)) {
          items.push({
            tableNumber: num as SeatNumber,
            occupied: Boolean(data.occupied),
            orderNumber: Number(data.orderNumber ?? 0),
            guestCount: typeof data.guestCount === 'number' && Number.isFinite(data.guestCount) ? Math.max(0, Math.floor(data.guestCount)) : 0,
            updatedAt: toMillis(data.updatedAt),
          });
        }
      }
      items.sort((a, b) => a.tableNumber - b.tableNumber);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, TABLES_COL);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function clearTableState(tableNumber: SeatNumber): Promise<void> {
  const id = tableDocId(tableNumber);
  try {
    await setDoc(doc(db, TABLES_COL, id), {
      tableNumber,
      occupied: false,
      orderNumber: 0,
      guestCount: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${TABLES_COL}/${id}`);
  }
}

export async function setTableOccupied(tableNumber: SeatNumber, occupied: boolean): Promise<void> {
  const id = tableDocId(tableNumber);
  try {
    await setDoc(doc(db, TABLES_COL, id), {
      tableNumber,
      occupied,
      orderNumber: 0,
      guestCount: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${TABLES_COL}/${id}`);
  }
}

export async function releaseTableIfMatchesOrder(
  tableNumber: SeatNumber,
  orderNumber: number
): Promise<void> {
  const id = tableDocId(tableNumber);
  const tableRef = doc(db, TABLES_COL, id);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(tableRef);
      if (!snap.exists()) return;
      const data = snap.data();
      if (data.occupied === true && Number(data.orderNumber ?? 0) === orderNumber) {
        tx.set(tableRef, {
          tableNumber,
          occupied: false,
          orderNumber: 0,
          guestCount: 0,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${TABLES_COL}/${id}`);
  }
}

export class TableOccupiedError extends Error {
  tableNumber: SeatNumber;
  constructor(tableNumber: SeatNumber) {
    super(`${tableNumber}번 테이블은 이미 다른 손님이 사용 중입니다. 다른 자리를 선택해 주세요.`);
    this.name = 'TableOccupiedError';
    this.tableNumber = tableNumber;
  }
}

export async function createOrder(params: {
  cart: CartItem[];
  source: OrderSource;
  customerLabel?: string;
  immediateTeam?: TeamId;
  seatNumber?: SeatNumber;
}): Promise<{ id: string; orderNumber: number }> {
  const items = cartToOrderItems(params.cart);
  if (items.length === 0) {
    throw new Error('주문할 메뉴를 1개 이상 선택해 주세요.');
  }
  const { totalAmount, totalTickets } = calculateCartTotals(params.cart);
  const { hasCounter, hasConcession } = deriveOrderChannels(items);
  const cleanLabel = (params.customerLabel ?? '').trim().slice(0, FIELD_LIMITS.customerLabelMax);
  const orderId = makeId('ord');
  const orderRef = doc(db, ORDERS_COL, orderId);
  const statsRef = doc(db, STATS_COL, STATS_DOC_ID);
  const isImmediate = params.source !== 'kiosk' && !!params.immediateTeam;
  const assignedTeam = isImmediate ? params.immediateTeam! : 'none';

  const seatNumber = params.seatNumber;
  const tableRef = seatNumber ? doc(db, TABLES_COL, tableDocId(seatNumber)) : null;

  try {
    const orderNumber = await runTransaction(db, async (tx) => {
      const statsSnap = await tx.get(statsRef);
      const tableSnap = tableRef ? await tx.get(tableRef) : null;

      if (seatNumber && tableSnap && tableSnap.exists() && tableSnap.data().occupied === true) {
        throw new TableOccupiedError(seatNumber);
      }

      const prevSeq = statsSnap.exists() ? Number(statsSnap.data().orderSeq ?? 0) : 0;
      const prevT1 = statsSnap.exists() ? Number(statsSnap.data().team1Tickets ?? 0) : 0;
      const prevT2 = statsSnap.exists() ? Number(statsSnap.data().team2Tickets ?? 0) : 0;
      const nextSeq = Math.min(999999, prevSeq + 1);

      const nextT1 = assignedTeam === 'team1' ? Math.min(1000000, prevT1 + totalTickets) : prevT1;
      const nextT2 = assignedTeam === 'team2' ? Math.min(1000000, prevT2 + totalTickets) : prevT2;

      if (statsSnap.exists()) {
        tx.update(statsRef, {
          orderSeq: nextSeq,
          team1Tickets: nextT1,
          team2Tickets: nextT2,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(statsRef, {
          orderSeq: nextSeq,
          team1Tickets: nextT1,
          team2Tickets: nextT2,
          updatedAt: serverTimestamp(),
        });
      }

      if (seatNumber && tableRef) {
        tx.set(tableRef, {
          tableNumber: seatNumber,
          occupied: true,
          orderNumber: nextSeq,
          guestCount: 0,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(orderRef, {
        orderNumber: nextSeq,
        source: params.source,
        status: isImmediate ? 'completed' : 'waiting_accept',
        customerLabel: cleanLabel,
        items,
        hasCounter,
        hasConcession,
        totalAmount: Math.min(10000000, totalAmount),
        totalTickets: Math.min(1000, totalTickets),
        team: assignedTeam,
        concessionReady: params.source === 'concession' && isImmediate ? true : false,
        sentToConcession: params.source === 'concession' && isImmediate ? true : false,
        visitorCount: isImmediate ? 1 : 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (isImmediate && totalTickets > 0 && assignedTeam !== 'none') {
        const logRef = doc(db, LOGS_COL, makeId('log'));
        const sourceLabel = params.source === 'counter' ? '카운터' : '매점';
        tx.set(logRef, {
          team: assignedTeam,
          delta: totalTickets,
          reason: `${sourceLabel} 직접판매 #${String(nextSeq).padStart(3, '0')} 티켓 수령`.slice(
            0,
            FIELD_LIMITS.ticketLogReasonMax
          ),
          source: 'order',
          orderNumber: nextSeq,
          createdAt: serverTimestamp(),
        });
      }

      return nextSeq;
    });

    return { id: orderId, orderNumber };
  } catch (error) {
    if (error instanceof TableOccupiedError) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function acceptKioskOrder(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function cancelOrder(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function confirmOrderTicketReceived(
  order: BoothOrder,
  team: TeamId,
  visitorCount: number = 1
): Promise<void> {
  const orderRef = doc(db, ORDERS_COL, order.id);
  const statsRef = doc(db, STATS_COL, STATS_DOC_ID);
  const ticketsToAdd = Math.max(0, Math.round(order.totalTickets));
  const safeVisitors = Math.max(0, Math.min(500, Math.round(visitorCount)));

  try {
    await runTransaction(db, async (tx) => {
      const statsSnap = await tx.get(statsRef);
      const prevT1 = statsSnap.exists() ? Number(statsSnap.data().team1Tickets ?? 0) : 0;
      const prevT2 = statsSnap.exists() ? Number(statsSnap.data().team2Tickets ?? 0) : 0;

      const nextT1 = team === 'team1' ? Math.min(1000000, prevT1 + ticketsToAdd) : prevT1;
      const nextT2 = team === 'team2' ? Math.min(1000000, prevT2 + ticketsToAdd) : prevT2;

      tx.update(orderRef, {
        status: 'completed',
        team,
        visitorCount: safeVisitors,
        updatedAt: serverTimestamp(),
      });

      if (statsSnap.exists()) {
        if (team === 'team1') {
          tx.update(statsRef, { team1Tickets: nextT1, updatedAt: serverTimestamp() });
        } else {
          tx.update(statsRef, { team2Tickets: nextT2, updatedAt: serverTimestamp() });
        }
      } else {
        tx.set(statsRef, {
          team1Tickets: nextT1,
          team2Tickets: nextT2,
          orderSeq: order.orderNumber,
          updatedAt: serverTimestamp(),
        });
      }

      if (ticketsToAdd > 0) {
        const logRef = doc(db, LOGS_COL, makeId('log'));
        tx.set(logRef, {
          team,
          delta: ticketsToAdd,
          reason: `주문 #${String(order.orderNumber).padStart(3, '0')} 티켓 수령 확인`.slice(
            0,
            FIELD_LIMITS.ticketLogReasonMax
          ),
          source: 'order',
          orderNumber: order.orderNumber,
          createdAt: serverTimestamp(),
        });
      }

      const tableBadge = parseTableBadge(order.customerLabel);
      if (tableBadge?.kind === 'table') {
        const num = Number(tableBadge.number);
        if (Number.isInteger(num) && num >= 1 && num <= 5) {
          const tableNumber = num as SeatNumber;
          const tableRef = doc(db, TABLES_COL, tableDocId(tableNumber));
          tx.set(tableRef, {
            tableNumber,
            occupied: true,
            orderNumber: order.orderNumber,
            guestCount: Math.min(50, safeVisitors),
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${order.id}`);
  }
}

export async function toggleConcessionReady(orderId: string, ready: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      concessionReady: ready,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function sendOrderToConcession(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      sentToConcession: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function adjustTeamTickets(
  team: TeamId,
  delta: number,
  reason?: string
): Promise<void> {
  const statsRef = doc(db, STATS_COL, STATS_DOC_ID);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(statsRef);
      const prevT1 = snap.exists() ? Number(snap.data().team1Tickets ?? 0) : 0;
      const prevT2 = snap.exists() ? Number(snap.data().team2Tickets ?? 0) : 0;
      const current = team === 'team1' ? prevT1 : prevT2;
      const nextVal = Math.max(0, Math.min(1000000, current + Math.round(delta)));
      const appliedDelta = nextVal - current;

      if (snap.exists()) {
        if (team === 'team1') {
          tx.update(statsRef, { team1Tickets: nextVal, updatedAt: serverTimestamp() });
        } else {
          tx.update(statsRef, { team2Tickets: nextVal, updatedAt: serverTimestamp() });
        }
      } else {
        tx.set(statsRef, {
          team1Tickets: team === 'team1' ? nextVal : 0,
          team2Tickets: team === 'team2' ? nextVal : 0,
          orderSeq: 0,
          updatedAt: serverTimestamp(),
        });
      }

      if (appliedDelta !== 0) {
        const logRef = doc(db, LOGS_COL, makeId('log'));
        const sign = appliedDelta > 0 ? `+${appliedDelta}` : `${appliedDelta}`;
        tx.set(logRef, {
          team,
          delta: appliedDelta,
          reason: (reason ?? `관리자 수동 집계 (${sign}장)`).slice(
            0,
            FIELD_LIMITS.ticketLogReasonMax
          ),
          source: 'manual',
          orderNumber: 0,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STATS_COL}/${STATS_DOC_ID}`);
  }
}

export async function resetTeamTickets(target: TeamId | 'all'): Promise<void> {
  const statsRef = doc(db, STATS_COL, STATS_DOC_ID);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(statsRef);
      const prevT1 = snap.exists() ? Number(snap.data().team1Tickets ?? 0) : 0;
      const prevT2 = snap.exists() ? Number(snap.data().team2Tickets ?? 0) : 0;

      const nextT1 = target === 'team2' ? prevT1 : 0;
      const nextT2 = target === 'team1' ? prevT2 : 0;

      if (snap.exists()) {
        tx.update(statsRef, {
          team1Tickets: nextT1,
          team2Tickets: nextT2,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(statsRef, {
          team1Tickets: 0,
          team2Tickets: 0,
          orderSeq: 0,
          updatedAt: serverTimestamp(),
        });
      }

      if ((target === 'team1' || target === 'all') && prevT1 > 0) {
        tx.set(doc(db, LOGS_COL, makeId('log')), {
          team: 'team1',
          delta: -prevT1,
          reason: '관리자 1팀 티켓 집계 초기화',
          source: 'reset',
          orderNumber: 0,
          createdAt: serverTimestamp(),
        });
      }
      if ((target === 'team2' || target === 'all') && prevT2 > 0) {
        tx.set(doc(db, LOGS_COL, makeId('log')), {
          team: 'team2',
          delta: -prevT2,
          reason: '관리자 2팀 티켓 집계 초기화',
          source: 'reset',
          orderNumber: 0,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${STATS_COL}/${STATS_DOC_ID}`);
  }
}

export async function createMenuItem(input: MenuInput, sortOrder: number): Promise<string> {
  const check = validateMenuInput(input);
  if (!check.valid) throw new Error(check.error);
  const id = makeId('menu');
  try {
    await setDoc(doc(db, MENUS_COL, id), {
      name: input.name.trim().slice(0, FIELD_LIMITS.menuNameMax),
      zone: input.zone,
      price: Math.max(0, Math.round(input.price)),
      ticketCount: Math.max(0, Math.round(input.ticketCount)),
      category: input.category.trim().slice(0, FIELD_LIMITS.menuCategoryMax),
      description: input.description.trim().slice(0, FIELD_LIMITS.menuDescMax),
      soldOut: Boolean(input.soldOut),
      sortOrder: Math.max(0, Math.min(9999, Math.round(sortOrder))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${MENUS_COL}/${id}`);
  }
}

export async function updateMenuItem(menuId: string, input: MenuInput): Promise<void> {
  const check = validateMenuInput(input);
  if (!check.valid) throw new Error(check.error);
  try {
    await updateDoc(doc(db, MENUS_COL, menuId), {
      name: input.name.trim().slice(0, FIELD_LIMITS.menuNameMax),
      zone: input.zone,
      price: Math.max(0, Math.round(input.price)),
      ticketCount: Math.max(0, Math.round(input.ticketCount)),
      category: input.category.trim().slice(0, FIELD_LIMITS.menuCategoryMax),
      description: input.description.trim().slice(0, FIELD_LIMITS.menuDescMax),
      soldOut: Boolean(input.soldOut),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${MENUS_COL}/${menuId}`);
  }
}

export async function toggleMenuSoldOut(menuId: string, soldOut: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, MENUS_COL, menuId), {
      soldOut,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${MENUS_COL}/${menuId}`);
  }
}

export async function deleteMenuItem(menuId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, MENUS_COL, menuId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${MENUS_COL}/${menuId}`);
  }
}

export async function deleteOrder(orderId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, ORDERS_COL, orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function clearOrdersByIds(orderIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(orderIds.filter(Boolean)));
  if (uniqueIds.length === 0) return;
  try {
    for (let i = 0; i < uniqueIds.length; i += 400) {
      const batch = writeBatch(db);
      for (const id of uniqueIds.slice(i, i + 400)) {
        batch.delete(doc(db, ORDERS_COL, id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, ORDERS_COL);
  }
}

export async function saveMenuSortOrders(
  items: Array<{ id: string; sortOrder: number }>
): Promise<void> {
  if (items.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      batch.update(doc(db, MENUS_COL, item.id), {
        sortOrder: Math.max(0, Math.min(9999, Math.round(item.sortOrder))),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, MENUS_COL);
  }
}

export async function applyMgmPresetMenus(existingConcessionIds: string[]): Promise<void> {
  const presetIds = new Set(MGM_CONCESSION_PRESET_MENUS.map((m) => m.id));
  const existingSet = new Set(existingConcessionIds);
  try {
    const batch = writeBatch(db);
    for (const oldId of existingConcessionIds) {
      if (!presetIds.has(oldId)) {
        batch.delete(doc(db, MENUS_COL, oldId));
      }
    }
    for (const item of MGM_CONCESSION_PRESET_MENUS) {
      const ref = doc(db, MENUS_COL, item.id);
      if (existingSet.has(item.id)) {
        batch.update(ref, {
          name: item.name,
          zone: item.zone,
          price: 0,
          ticketCount: item.ticketCount,
          category: item.category,
          description: item.description,
          soldOut: false,
          sortOrder: item.sortOrder,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          name: item.name,
          zone: item.zone,
          price: 0,
          ticketCount: item.ticketCount,
          category: item.category,
          description: item.description,
          soldOut: false,
          sortOrder: item.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, MENUS_COL);
  }
}
