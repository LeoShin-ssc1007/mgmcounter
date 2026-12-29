import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPassCartKey,
  buildPassOptionSummary,
  calculatePassCartTotals,
  expandPassCartToOrderCart,
  PASS_KIOSK_ITEMS,
  type PassCartEntry,
} from './passConfig.ts';
import { calculateCartTotals, deriveOrderChannels } from './posLogic.ts';

test('PASS_KIOSK_ITEMS defines exact 3 pass items and 2 package items with requested tickets', () => {
  const passes = PASS_KIOSK_ITEMS.filter((i) => i.section === '이용권');
  const pkgs = PASS_KIOSK_ITEMS.filter((i) => i.section === '패키지');

  assert.deepEqual(
    passes.map((i) => [i.name, i.ticketCount]),
    [
      ['이용권 2장', 2],
      ['이용권 3장', 3],
      ['이용권 4장', 4],
    ]
  );

  assert.deepEqual(
    pkgs.map((i) => [i.name, i.ticketCount]),
    [
      ['이용권 3장 + 음료(S) 2개', 5],
      ['이용권 2장 + 음식(S) 1개', 4],
    ]
  );
});

test('single pass orders route strictly to counter with exact ticket count', () => {
  const pass3 = PASS_KIOSK_ITEMS.find((i) => i.id === 'pass_3')!;
  const cart: PassCartEntry[] = [
    {
      cartKey: buildPassCartKey(pass3.id, []),
      pass: pass3,
      qty: 2,
      selectedOptions: [],
    },
  ];
  assert.deepEqual(calculatePassCartTotals(cart), { totalTickets: 6, totalItems: 2 });

  const orderCart = expandPassCartToOrderCart(cart);
  assert.equal(orderCart.length, 1);
  assert.deepEqual(deriveOrderChannels(orderCart.map((c) => c.menu)), {
    hasCounter: true,
    hasConcession: false,
  });
  assert.equal(calculateCartTotals(orderCart).totalTickets, 6);
});

test('package orders route to both counter and concession without double-counting tickets', () => {
  const pkgDrink = PASS_KIOSK_ITEMS.find((i) => i.id === 'pass_pkg_3_drink2')!;
  const pkgFood = PASS_KIOSK_ITEMS.find((i) => i.id === 'pass_pkg_2_food1')!;

  const cart: PassCartEntry[] = [
    {
      cartKey: buildPassCartKey(pkgDrink.id, [
        { menuId: 'mgm_drink_grape_s', qty: 1 },
        { menuId: 'mgm_drink_lemon_s', qty: 1 },
      ]),
      pass: pkgDrink,
      qty: 1,
      selectedOptions: [
        { menuId: 'mgm_drink_grape_s', name: '청포도에이드 (S)', shortName: '청포도에이드(S)', qty: 1 },
        { menuId: 'mgm_drink_lemon_s', name: '레몬에이드 (S)', shortName: '레몬에이드(S)', qty: 1 },
      ],
      optionSummary: buildPassOptionSummary([
        { shortName: '청포도에이드(S)', qty: 1 },
        { shortName: '레몬에이드(S)', qty: 1 },
      ]),
    },
    {
      cartKey: buildPassCartKey(pkgFood.id, [{ menuId: 'mgm_food_kimchi_s', qty: 1 }]),
      pass: pkgFood,
      qty: 2,
      selectedOptions: [
        {
          menuId: 'mgm_food_kimchi_s',
          name: '줴줴이야 김치볶음밥 (S)',
          shortName: '김치볶음밥(S)',
          qty: 1,
        },
      ],
    },
  ];

  // 1 * 5 + 2 * 4 = 13 tickets total
  assert.deepEqual(calculatePassCartTotals(cart), { totalTickets: 13, totalItems: 3 });

  const orderCart = expandPassCartToOrderCart(cart);
  assert.equal(calculateCartTotals(orderCart).totalTickets, 13);
  assert.deepEqual(deriveOrderChannels(orderCart.map((c) => c.menu)), {
    hasCounter: true,
    hasConcession: true,
  });

  const concessionLines = orderCart.filter((c) => c.menu.zone === 'concession');
  assert.equal(concessionLines.length, 3);
  assert.equal(concessionLines.find((c) => c.menu.id === 'mgm_food_kimchi_s')?.qty, 2);
  assert.equal(concessionLines.every((c) => c.menu.ticketCount === 0), true);
  assert.equal(
    concessionLines.every((c) => c.menu.name.startsWith('[패키지] ')),
    true
  );
});
