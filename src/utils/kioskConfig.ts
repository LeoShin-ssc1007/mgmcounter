import type { MenuItem } from '../types';

export type KioskCategory = '전체' | '음료' | '음식' | '간식' | '세트';

export const KIOSK_CATEGORIES: readonly KioskCategory[] = [
  '전체',
  '음료',
  '음식',
  '간식',
  '세트',
] as const;

export const KIOSK_PAGE_SIZE = 12; // 4열 × 3행
export const KIOSK_CONFIG_STORAGE_KEY = 'mgm39_kiosk_config_v1';

export interface BadgeDef {
  id: string;
  label: string;
  bgColor: string;
  textColor?: string;
  isBuiltin?: boolean;
}

export const BUILTIN_BADGES: readonly BadgeDef[] = [
  { id: 'BEST', label: 'BEST', bgColor: '#E11D48', textColor: '#FFFFFF', isBuiltin: true },
  { id: 'NEW', label: 'NEW', bgColor: '#10B981', textColor: '#FFFFFF', isBuiltin: true },
  { id: 'HOT', label: 'HOT', bgColor: '#F97316', textColor: '#FFFFFF', isBuiltin: true },
  { id: 'EVENT', label: 'EVENT', bgColor: '#F59E0B', textColor: '#FFFFFF', isBuiltin: true },
  { id: 'ICE', label: 'ICE', bgColor: '#0EA5E9', textColor: '#FFFFFF', isBuiltin: true },
] as const;

export const BADGE_COLOR_SWATCHES: ReadonlyArray<{ name: string; hex: string }> = [
  { name: '찐파랑', hex: '#0038A8' },
  { name: '레드', hex: '#E11D48' },
  { name: '초록', hex: '#10B981' },
  { name: '주황', hex: '#F97316' },
  { name: '앰버', hex: '#F59E0B' },
  { name: '스카이', hex: '#0EA5E9' },
  { name: '보라', hex: '#7C3AED' },
  { name: '딥네이비', hex: '#002060' },
] as const;

export interface KioskMenuItem extends MenuItem {
  badges: string[];
  isCustom?: boolean;
}

export const DEFAULT_KIOSK_MENUS: readonly KioskMenuItem[] = [
  // 음료 (4)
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
    badges: ['ICE'],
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
    badges: ['ICE', 'EVENT'],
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
    badges: ['ICE'],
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
    badges: ['ICE'],
  },
  // 음식 (4)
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
    badges: ['BEST'],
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
    badges: ['BEST', 'HOT'],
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
    badges: ['BEST'],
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
    badges: ['NEW', 'HOT'],
  },
  // 간식 (4)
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
    badges: ['NEW'],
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
    badges: [],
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
    badges: ['BEST', 'HOT'],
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
    badges: [],
  },
  // 세트 (5)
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
    badges: ['EVENT', 'BEST'],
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
    badges: ['EVENT'],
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
    badges: ['NEW'],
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
    badges: ['BEST'],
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
    badges: ['EVENT', 'NEW'],
  },
] as const;

export const DEFAULT_BADGE_MAP: Readonly<Record<string, string[]>> = Object.fromEntries(
  DEFAULT_KIOSK_MENUS.map((m) => [m.id, [...m.badges]])
);

export const DEFAULT_BADGE_MAP_BY_NAME: Readonly<Record<string, string[]>> = Object.fromEntries(
  DEFAULT_KIOSK_MENUS.map((m) => [m.name, [...m.badges]])
);

export interface KioskAdminConfig {
  badgesByMenuId: Record<string, string[]>;
  soldOutByMenuId: Record<string, boolean>;
  ticketOverrides: Record<string, number>;
  nameOverrides: Record<string, string>;
  customBadges: BadgeDef[];
  customMenus: KioskMenuItem[];
  temperatureLabel: string;
}

export function createDefaultKioskConfig(): KioskAdminConfig {
  return {
    badgesByMenuId: {},
    soldOutByMenuId: {},
    ticketOverrides: {},
    nameOverrides: {},
    customBadges: [],
    customMenus: [],
    temperatureLabel: '24.0',
  };
}

export function sanitizeKioskConfig(raw: unknown): KioskAdminConfig {
  const base = createDefaultKioskConfig();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  if (obj.badgesByMenuId && typeof obj.badgesByMenuId === 'object') {
    for (const [k, v] of Object.entries(obj.badgesByMenuId as Record<string, unknown>)) {
      if (Array.isArray(v)) {
        base.badgesByMenuId[k] = v.filter((item): item is string => typeof item === 'string');
      }
    }
  }
  if (obj.soldOutByMenuId && typeof obj.soldOutByMenuId === 'object') {
    for (const [k, v] of Object.entries(obj.soldOutByMenuId as Record<string, unknown>)) {
      if (typeof v === 'boolean') base.soldOutByMenuId[k] = v;
    }
  }
  if (obj.ticketOverrides && typeof obj.ticketOverrides === 'object') {
    for (const [k, v] of Object.entries(obj.ticketOverrides as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100) {
        base.ticketOverrides[k] = Math.round(v);
      }
    }
  }
  if (obj.nameOverrides && typeof obj.nameOverrides === 'object') {
    for (const [k, v] of Object.entries(obj.nameOverrides as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) {
        base.nameOverrides[k] = v.trim().slice(0, 60);
      }
    }
  }
  if (Array.isArray(obj.customBadges)) {
    base.customBadges = obj.customBadges
      .filter(
        (b): b is BadgeDef =>
          !!b &&
          typeof b === 'object' &&
          typeof (b as BadgeDef).id === 'string' &&
          typeof (b as BadgeDef).label === 'string' &&
          typeof (b as BadgeDef).bgColor === 'string'
      )
      .map((b) => ({
        id: b.id,
        label: b.label.trim().slice(0, 12),
        bgColor: b.bgColor,
        textColor: b.textColor ?? '#FFFFFF',
        isBuiltin: false,
      }));
  }
  if (Array.isArray(obj.customMenus)) {
    base.customMenus = obj.customMenus
      .filter(
        (m): m is KioskMenuItem =>
          !!m &&
          typeof m === 'object' &&
          typeof (m as KioskMenuItem).id === 'string' &&
          typeof (m as KioskMenuItem).name === 'string' &&
          typeof (m as KioskMenuItem).category === 'string'
      )
      .map((m, idx) => ({
        id: m.id,
        name: m.name.trim().slice(0, 60),
        zone: 'concession',
        price: 0,
        ticketCount: Math.max(0, Math.min(100, Math.round(Number(m.ticketCount ?? 1)))),
        category: m.category,
        description: String(m.description ?? '').trim().slice(0, 120),
        soldOut: Boolean(m.soldOut),
        sortOrder: Number.isFinite(m.sortOrder) ? m.sortOrder : 100 + idx,
        badges: Array.isArray(m.badges)
          ? m.badges.filter((b): b is string => typeof b === 'string')
          : [],
        isCustom: true,
      }));
  }
  if (typeof obj.temperatureLabel === 'string' && obj.temperatureLabel.trim()) {
    base.temperatureLabel = obj.temperatureLabel.trim().slice(0, 10);
  }
  return base;
}

export function loadKioskConfig(): KioskAdminConfig {
  if (typeof window === 'undefined') return createDefaultKioskConfig();
  try {
    const raw = window.localStorage.getItem(KIOSK_CONFIG_STORAGE_KEY);
    if (!raw) return createDefaultKioskConfig();
    return sanitizeKioskConfig(JSON.parse(raw));
  } catch {
    return createDefaultKioskConfig();
  }
}

export function saveKioskConfig(config: KioskAdminConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KIOSK_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export function getAllBadges(config: KioskAdminConfig): BadgeDef[] {
  return [...BUILTIN_BADGES, ...config.customBadges];
}

export function mergeKioskMenus(
  liveMenus: MenuItem[],
  config: KioskAdminConfig
): KioskMenuItem[] {
  const concessionLive = liveMenus.filter((m) => m.zone === 'concession');
  const sourceBase: MenuItem[] =
    concessionLive.length > 0 ? concessionLive : [...DEFAULT_KIOSK_MENUS];

  const baseMapped: KioskMenuItem[] = sourceBase.map((item) => {
    const defaultBadges =
      DEFAULT_BADGE_MAP[item.id] ?? DEFAULT_BADGE_MAP_BY_NAME[item.name] ?? [];
    const hasBadgeOverride = Object.prototype.hasOwnProperty.call(
      config.badgesByMenuId,
      item.id
    );
    const badges = hasBadgeOverride ? config.badgesByMenuId[item.id] : defaultBadges;
    const hasSoldOutOverride = Object.prototype.hasOwnProperty.call(
      config.soldOutByMenuId,
      item.id
    );
    const soldOut = hasSoldOutOverride ? config.soldOutByMenuId[item.id] : item.soldOut;
    const hasTicketOverride = Object.prototype.hasOwnProperty.call(
      config.ticketOverrides,
      item.id
    );
    const ticketCount = hasTicketOverride
      ? config.ticketOverrides[item.id]
      : item.ticketCount;
    const name = config.nameOverrides[item.id] ?? item.name;

    return {
      ...item,
      name,
      ticketCount,
      soldOut,
      badges: [...badges],
    };
  });

  const existingIds = new Set(baseMapped.map((m) => m.id));
  const customMapped: KioskMenuItem[] = config.customMenus
    .filter((m) => !existingIds.has(m.id))
    .map((item) => {
      const hasBadgeOverride = Object.prototype.hasOwnProperty.call(
        config.badgesByMenuId,
        item.id
      );
      const hasSoldOutOverride = Object.prototype.hasOwnProperty.call(
        config.soldOutByMenuId,
        item.id
      );
      const hasTicketOverride = Object.prototype.hasOwnProperty.call(
        config.ticketOverrides,
        item.id
      );
      return {
        ...item,
        name: config.nameOverrides[item.id] ?? item.name,
        ticketCount: hasTicketOverride ? config.ticketOverrides[item.id] : item.ticketCount,
        soldOut: hasSoldOutOverride ? config.soldOutByMenuId[item.id] : item.soldOut,
        badges: hasBadgeOverride ? [...config.badgesByMenuId[item.id]] : [...item.badges],
        isCustom: true,
      };
    });

  return [...baseMapped, ...customMapped].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'ko')
  );
}

export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize: number = KIOSK_PAGE_SIZE
): { pageItems: T[]; totalPages: number; safePage: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.floor(requestedPage) || 1));
  const start = (safePage - 1) * safeSize;
  return {
    pageItems: items.slice(start, start + safeSize),
    totalPages,
    safePage,
  };
}

export interface OptionChoice {
  id: string;
  label: string;
  shortLabel: string;
}

export interface SetOptionGroup {
  id: string;
  title: string;
  requiredCount: number;
  allowMultipleSame: boolean;
  choices: OptionChoice[];
}

export interface SetOptionSpec {
  menuId: string;
  groups: SetOptionGroup[];
}

const DRINK_S_CHOICES: OptionChoice[] = [
  { id: 'drink_grape_s', label: '청포도에이드 (S)', shortLabel: '청포도(S)' },
  { id: 'drink_lemon_s', label: '레몬에이드 (S)', shortLabel: '레몬(S)' },
];

const RICE_S_CHOICES: OptionChoice[] = [
  { id: 'rice_shrimp_s', label: '야르 새우볶음밥 (S)', shortLabel: '새우볶음밥(S)' },
  { id: 'rice_kimchi_s', label: '줴줴이야 김치볶음밥 (S)', shortLabel: '김치볶음밥(S)' },
];

const DRINK_ANY_CHOICES: OptionChoice[] = [
  { id: 'drink_grape', label: '청포도에이드', shortLabel: '청포도에이드' },
  { id: 'drink_lemon', label: '레몬에이드', shortLabel: '레몬에이드' },
];

const SNACK_CHOICES: OptionChoice[] = [
  { id: 'snack_postick', label: '포스가 남다른 포스틱 쌰갈치', shortLabel: '포스틱' },
  { id: 'snack_squid', label: '오징어집에 왜 왔징어', shortLabel: '오징어집' },
  { id: 'snack_shrimp', label: '새우야 왜 맵새우?', shortLabel: '맵새우' },
  { id: 'snack_honey', label: '곰돌이 푸도 울고갈 꿀꽈배기', shortLabel: '꿀꽈배기' },
];

const ALL_S_OR_SNACK_CHOICES: OptionChoice[] = [
  { id: 's_grape', label: '청포도에이드 (S)', shortLabel: '청포도(S)' },
  { id: 's_lemon', label: '레몬에이드 (S)', shortLabel: '레몬(S)' },
  { id: 's_shrimp_rice', label: '야르 새우볶음밥 (S)', shortLabel: '새우밥(S)' },
  { id: 's_kimchi_rice', label: '줴줴이야 김치볶음밥 (S)', shortLabel: '김치밥(S)' },
  ...SNACK_CHOICES,
];

const ALL_L_OR_J_CHOICES: OptionChoice[] = [
  { id: 'l_grape_j', label: '청포도에이드 (J/L)', shortLabel: '청포도(J)' },
  { id: 'l_lemon_j', label: '레몬에이드 (J/L)', shortLabel: '레몬(J)' },
  { id: 'l_shrimp_rice_j', label: '야르 새우볶음밥 (J/L)', shortLabel: '새우밥(J)' },
  { id: 'l_kimchi_rice_j', label: '줴줴이야 김치볶음밥 (J/L)', shortLabel: '김치밥(J)' },
];

export function getSetOptionSpec(menu: Pick<MenuItem, 'id' | 'name'>): SetOptionSpec | null {
  if (menu.id === 'mgm_set_azas' || menu.name === 'Azas Set') {
    return {
      menuId: menu.id,
      groups: [
        {
          id: 'drink_s',
          title: '음료(S) 택1',
          requiredCount: 1,
          allowMultipleSame: false,
          choices: DRINK_S_CHOICES,
        },
      ],
    };
  }
  if (menu.id === 'mgm_set_wonder' || menu.name === 'Wonder재빈 Oppa Set') {
    return {
      menuId: menu.id,
      groups: [
        {
          id: 'rice_s',
          title: '볶음밥(S) 택1',
          requiredCount: 1,
          allowMultipleSame: false,
          choices: RICE_S_CHOICES,
        },
        {
          id: 'drink',
          title: '음료 택1',
          requiredCount: 1,
          allowMultipleSame: false,
          choices: DRINK_ANY_CHOICES,
        },
        {
          id: 'snack',
          title: '과자 택1',
          requiredCount: 1,
          allowMultipleSame: false,
          choices: SNACK_CHOICES,
        },
      ],
    };
  }
  if (
    menu.id === 'mgm_set_loved' ||
    menu.name === '당신은 사랑받기 위해 태어난 사람 Set'
  ) {
    return {
      menuId: menu.id,
      groups: [
        {
          id: 'pick_s',
          title: 'S / 간식 메뉴 택3',
          requiredCount: 3,
          allowMultipleSame: true,
          choices: ALL_S_OR_SNACK_CHOICES,
        },
        {
          id: 'pick_l',
          title: 'L / J(점보) 메뉴 택1',
          requiredCount: 1,
          allowMultipleSame: false,
          choices: ALL_L_OR_J_CHOICES,
        },
      ],
    };
  }
  return null;
}

export function getGroupSelectedCount(counts: Record<string, number> | undefined): number {
  if (!counts) return 0;
  return Object.values(counts).reduce((sum, n) => sum + Math.max(0, Math.floor(n)), 0);
}

export function isSetSelectionComplete(
  spec: SetOptionSpec,
  selections: Record<string, Record<string, number>>
): boolean {
  return spec.groups.every(
    (group) => getGroupSelectedCount(selections[group.id]) === group.requiredCount
  );
}

export function formatSetOptionSummary(
  spec: SetOptionSpec,
  selections: Record<string, Record<string, number>>
): string {
  const parts: string[] = [];
  for (const group of spec.groups) {
    const counts = selections[group.id] ?? {};
    for (const choice of group.choices) {
      const qty = counts[choice.id] ?? 0;
      if (qty > 0) {
        parts.push(qty > 1 ? `${choice.shortLabel}×${qty}` : choice.shortLabel);
      }
    }
  }
  return parts.join(', ');
}

export function makeCartLineKey(menuId: string, optionSummary?: string): string {
  return optionSummary && optionSummary.trim()
    ? `${menuId}::${optionSummary.trim()}`
    : menuId;
}
