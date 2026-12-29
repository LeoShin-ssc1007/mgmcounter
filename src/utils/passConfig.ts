import type { CartItem } from '../types';

export type PassSection = '이용권' | '패키지';
export type PassTab = '전체' | PassSection;
export type PassOptionKind = 'drinks_s_2' | 'food_s_1';

export interface PassOptionChoice {
  menuId: string;
  name: string;
  shortName: string;
  image: string;
  fit: 'contain' | 'cover';
  positionClass?: string;
}

export interface PassItemDef {
  id: string;
  name: string;
  section: PassSection;
  ticketCount: number;
  passCount: number;
  description: string;
  badge?: 'BEST' | 'EVENT';
  optionKind?: PassOptionKind;
  requiredOptionCount?: number;
}

export interface PassCartEntry {
  cartKey: string;
  pass: PassItemDef;
  qty: number;
  selectedOptions: {
    menuId: string;
    name: string;
    shortName: string;
    qty: number;
  }[];
  optionSummary?: string;
}

export const PASS_TABS: readonly PassTab[] = ['전체', '이용권', '패키지'] as const;

export const PASS_KIOSK_ITEMS: readonly PassItemDef[] = [
  {
    id: 'pass_2',
    name: '이용권 2장',
    section: '이용권',
    ticketCount: 2,
    passCount: 2,
    description: '부스 이용권 2매',
  },
  {
    id: 'pass_3',
    name: '이용권 3장',
    section: '이용권',
    ticketCount: 3,
    passCount: 3,
    description: '부스 이용권 3매',
    badge: 'BEST',
  },
  {
    id: 'pass_4',
    name: '이용권 4장',
    section: '이용권',
    ticketCount: 4,
    passCount: 4,
    description: '부스 이용권 4매',
  },
  {
    id: 'pass_pkg_3_drink2',
    name: '이용권 3장 + 음료(S) 2개',
    section: '패키지',
    ticketCount: 5,
    passCount: 3,
    description: '이용권 3장 + 에이드(S) 2잔 선택',
    badge: 'BEST',
    optionKind: 'drinks_s_2',
    requiredOptionCount: 2,
  },
  {
    id: 'pass_pkg_2_food1',
    name: '이용권 2장 + 음식(S) 1개',
    section: '패키지',
    ticketCount: 4,
    passCount: 2,
    description: '이용권 2장 + 볶음밥(S) 1개 선택',
    badge: 'EVENT',
    optionKind: 'food_s_1',
    requiredOptionCount: 1,
  },
] as const;

export const PACKAGE_DRINK_S_OPTIONS: readonly PassOptionChoice[] = [
  {
    menuId: 'mgm_drink_grape_s',
    name: '청포도에이드 (S)',
    shortName: '청포도에이드(S)',
    image: '/assets/aistudio/image_69dd145f.png',
    fit: 'contain',
  },
  {
    menuId: 'mgm_drink_lemon_s',
    name: '레몬에이드 (S)',
    shortName: '레몬에이드(S)',
    image: '/assets/aistudio/image_f184c3f1.png',
    fit: 'contain',
  },
] as const;

export const PACKAGE_FOOD_S_OPTIONS: readonly PassOptionChoice[] = [
  {
    menuId: 'mgm_food_shrimp_s',
    name: '통통한 살이 들어있는 야르 새우볶음밥 (S)',
    shortName: '새우볶음밥(S)',
    image: '/assets/aistudio/image_3475906c.png',
    fit: 'cover',
    positionClass: 'object-[41%_52%] scale-[1.2]',
  },
  {
    menuId: 'mgm_food_kimchi_s',
    name: '줴줴이야 김치볶음밥 (S)',
    shortName: '김치볶음밥(S)',
    image: '/assets/aistudio/image_52577543.png',
    fit: 'cover',
    positionClass: 'object-[43%_54%] scale-[1.2]',
  },
] as const;

export function getPassOptionChoices(kind: PassOptionKind): readonly PassOptionChoice[] {
  return kind === 'drinks_s_2' ? PACKAGE_DRINK_S_OPTIONS : PACKAGE_FOOD_S_OPTIONS;
}

export function buildPassCartKey(
  passId: string,
  selectedOptions: { menuId: string; qty: number }[]
): string {
  if (selectedOptions.length === 0) return passId;
  const sig = [...selectedOptions]
    .filter((o) => o.qty > 0)
    .sort((a, b) => a.menuId.localeCompare(b.menuId))
    .map((o) => `${o.menuId}:${o.qty}`)
    .join(',');
  return sig ? `${passId}::${sig}` : passId;
}

export function buildPassOptionSummary(
  selectedOptions: { shortName: string; qty: number }[]
): string {
  return selectedOptions
    .filter((o) => o.qty > 0)
    .map((o) => (o.qty > 1 ? `${o.shortName}×${o.qty}` : o.shortName))
    .join(', ');
}

export function calculatePassCartTotals(cart: PassCartEntry[]): {
  totalTickets: number;
  totalItems: number;
} {
  let totalTickets = 0;
  let totalItems = 0;
  for (const entry of cart) {
    if (entry.qty <= 0) continue;
    totalTickets += entry.pass.ticketCount * entry.qty;
    totalItems += entry.qty;
  }
  return { totalTickets, totalItems };
}

/**
 * Expands pass kiosk cart entries into standard CartItem[] for createOrder().
 * - Pass items map to zone: 'counter' with the exact ticket price requested.
 * - Package food/drink add-ons map to zone: 'concession' with ticketCount: 0
 *   so tickets are never double-counted while Concession POS still receives
 *   the exact drinks/food to prepare once Counter clicks [매점으로 전송].
 */
export function expandPassCartToOrderCart(passCart: PassCartEntry[]): CartItem[] {
  const result: CartItem[] = [];
  const concessionTotals = new Map<string, { menuId: string; name: string; qty: number }>();

  for (const entry of passCart) {
    if (entry.qty <= 0) continue;

    result.push({
      cartKey: entry.cartKey,
      qty: entry.qty,
      menu: {
        id: entry.pass.id,
        name: entry.pass.name,
        zone: 'counter',
        price: 0,
        ticketCount: entry.pass.ticketCount,
        category: entry.pass.section,
        description: entry.pass.description,
        soldOut: false,
        sortOrder: 0,
      },
    });

    for (const opt of entry.selectedOptions) {
      if (opt.qty <= 0) continue;
      const addedQty = opt.qty * entry.qty;
      const existing = concessionTotals.get(opt.menuId);
      if (existing) {
        existing.qty += addedQty;
      } else {
        concessionTotals.set(opt.menuId, {
          menuId: opt.menuId,
          name: `[패키지] ${opt.name}`,
          qty: addedQty,
        });
      }
    }
  }

  for (const item of concessionTotals.values()) {
    result.push({
      cartKey: `pkg_concession_${item.menuId}`,
      qty: item.qty,
      menu: {
        id: item.menuId,
        name: item.name,
        zone: 'concession',
        price: 0,
        ticketCount: 0,
        category: '패키지',
        description: '패키지 포함 매점 메뉴',
        soldOut: false,
        sortOrder: 0,
      },
    });
  }

  return result;
}
