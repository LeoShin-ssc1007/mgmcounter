import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUILTIN_BADGES,
  createDefaultKioskConfig,
  DEFAULT_KIOSK_MENUS,
  formatSetOptionSummary,
  getSetOptionSpec,
  isSetSelectionComplete,
  makeCartLineKey,
  mergeKioskMenus,
  paginateItems,
  sanitizeKioskConfig,
} from './kioskConfig.ts';

test('DEFAULT_KIOSK_MENUS includes all 17 MGM items with exact categories and default badges', () => {
  assert.equal(DEFAULT_KIOSK_MENUS.length, 17);
  assert.equal(DEFAULT_KIOSK_MENUS.filter((m) => m.category === '음료').length, 4);
  assert.equal(DEFAULT_KIOSK_MENUS.filter((m) => m.category === '음식').length, 4);
  assert.equal(DEFAULT_KIOSK_MENUS.filter((m) => m.category === '간식').length, 4);
  assert.equal(DEFAULT_KIOSK_MENUS.filter((m) => m.category === '세트').length, 5);

  const byName = new Map(DEFAULT_KIOSK_MENUS.map((m) => [m.name, m]));
  assert.deepEqual(byName.get('청포도에이드 (J)')?.badges, ['ICE', 'EVENT']);
  assert.deepEqual(byName.get('통통한 살이 들어있는 야르 새우볶음밥 (J)')?.badges, ['BEST', 'HOT']);
  assert.deepEqual(byName.get('오징어집에 왜 왔징어')?.badges, []);
  assert.deepEqual(byName.get('T1 Set')?.badges, ['EVENT', 'BEST']);
  assert.deepEqual(byName.get('당신은 사랑받기 위해 태어난 사람 Set')?.badges, ['EVENT', 'NEW']);
  assert.equal(BUILTIN_BADGES.length, 5);
});

test('paginateItems splits 17 menus into 12 (page 1) and 5 (page 2)', () => {
  const p1 = paginateItems([...DEFAULT_KIOSK_MENUS], 1, 12);
  assert.equal(p1.totalPages, 2);
  assert.equal(p1.safePage, 1);
  assert.equal(p1.pageItems.length, 12);

  const p2 = paginateItems([...DEFAULT_KIOSK_MENUS], 2, 12);
  assert.equal(p2.safePage, 2);
  assert.equal(p2.pageItems.length, 5);

  const clamped = paginateItems([...DEFAULT_KIOSK_MENUS], 99, 12);
  assert.equal(clamped.safePage, 2);
});

test('getSetOptionSpec enables option modal only for the 3 configurable sets', () => {
  assert.equal(getSetOptionSpec({ id: 'mgm_set_t1', name: 'T1 Set' }), null);
  assert.equal(getSetOptionSpec({ id: 'mgm_set_yoyi', name: 'YoYi Set' }), null);

  const azas = getSetOptionSpec({ id: 'mgm_set_azas', name: 'Azas Set' });
  assert.ok(azas);
  assert.equal(azas.groups.length, 1);
  assert.equal(isSetSelectionComplete(azas, {}), false);
  assert.equal(isSetSelectionComplete(azas, { drink_s: { drink_grape_s: 1 } }), true);
  assert.equal(
    formatSetOptionSummary(azas, { drink_s: { drink_grape_s: 1 } }),
    '청포도(S)'
  );

  const wonder = getSetOptionSpec({ id: 'mgm_set_wonder', name: 'Wonder재빈 Oppa Set' });
  assert.ok(wonder);
  assert.equal(wonder.groups.length, 3);
  assert.equal(
    isSetSelectionComplete(wonder, {
      rice_s: { rice_shrimp_s: 1 },
      drink: { drink_lemon: 1 },
      snack: { snack_postick: 1 },
    }),
    true
  );

  const loved = getSetOptionSpec({
    id: 'mgm_set_loved',
    name: '당신은 사랑받기 위해 태어난 사람 Set',
  });
  assert.ok(loved);
  assert.equal(
    isSetSelectionComplete(loved, {
      pick_s: { s_grape: 2 },
      pick_l: { l_kimchi_rice_j: 1 },
    }),
    false
  );
  assert.equal(
    isSetSelectionComplete(loved, {
      pick_s: { s_grape: 2, snack_honey: 1 },
      pick_l: { l_kimchi_rice_j: 1 },
    }),
    true
  );
  assert.equal(
    formatSetOptionSummary(loved, {
      pick_s: { s_grape: 2, snack_honey: 1 },
      pick_l: { l_kimchi_rice_j: 1 },
    }),
    '청포도(S)×2, 꿀꽈배기, 김치밥(J)'
  );
});

test('mergeKioskMenus layers admin overrides, custom badges, sold-out, and custom menus', () => {
  const cfg = createDefaultKioskConfig();
  cfg.badgesByMenuId['mgm_snack_squid'] = ['CUSTOM_1', 'HOT'];
  cfg.soldOutByMenuId['mgm_drink_lemon_s'] = true;
  cfg.ticketOverrides['mgm_snack_honey'] = 2;
  cfg.customMenus.push({
    id: 'custom_test_1',
    name: '블루 소다',
    zone: 'concession',
    price: 0,
    ticketCount: 1,
    category: '음료',
    description: '시원한 블루 소다',
    soldOut: false,
    sortOrder: 99,
    badges: ['NEW'],
    isCustom: true,
  });

  const merged = mergeKioskMenus([], sanitizeKioskConfig(cfg));
  assert.equal(merged.length, 18);
  assert.deepEqual(merged.find((m) => m.id === 'mgm_snack_squid')?.badges, ['CUSTOM_1', 'HOT']);
  assert.equal(merged.find((m) => m.id === 'mgm_drink_lemon_s')?.soldOut, true);
  assert.equal(merged.find((m) => m.id === 'mgm_snack_honey')?.ticketCount, 2);
  assert.equal(merged.find((m) => m.id === 'custom_test_1')?.name, '블루 소다');
});

test('makeCartLineKey separates identical set menus with different options', () => {
  const a = makeCartLineKey('mgm_set_azas', '청포도(S)');
  const b = makeCartLineKey('mgm_set_azas', '레몬(S)');
  assert.notEqual(a, b);
  assert.equal(makeCartLineKey('mgm_drink_grape_s'), 'mgm_drink_grape_s');
});
