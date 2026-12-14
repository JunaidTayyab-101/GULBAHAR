'use strict';

/**
 * Stock-rule test — pure JS, no Supabase needed. Run: npm test
 *
 * Mirrors public.place_order() / public.cancel_order() in
 * supabase/schema.sql and asserts Juanid's exact sequence:
 *   stock 5 -> order 3 OK (2 left) -> order 3 REFUSED
 *           -> order 2 OK (0 left) -> order 1 REFUSED
 * plus unlimited_orders exemption, atomic multi-item refusal,
 * duplicate-line aggregation, cancel restoring stock, and totals
 * (delivery Rs 350, free >= Rs 5,000, coupon % discount).
 */

const assert = require('node:assert/strict');
const { placeOrder, cancelOrder } = require('../src/lib/stock');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

function catalogue() {
  return new Map([
    ['p1', { id: 'p1', name: 'Balsam Rose Mix', price_pkr: 499, stock: 5, unlimited_orders: false, is_visible: true }],
    ['p2', { id: 'p2', name: 'Marigold Bonanza', price_pkr: 349, stock: 10, unlimited_orders: false, is_visible: true }],
    ['p3', { id: 'p3', name: 'Terracotta Pot (made to order)', price_pkr: 1299, stock: 0, unlimited_orders: true, is_visible: true }],
  ]);
}

console.log('GULBAHAR stock rule');

check('exact sequence: 5 -> order 3 OK (2) -> order 3 refused -> order 2 OK (0) -> order 1 refused', () => {
  const cat = catalogue();
  const balsam = cat.get('p1');
  assert.equal(balsam.stock, 5);

  const first = placeOrder(cat, [{ product_id: 'p1', quantity: 3 }]);
  assert.equal(first.items[0].quantity, 3);
  assert.equal(balsam.stock, 2, 'stock 5 - order 3 = 2 left');

  assert.throws(
    () => placeOrder(cat, [{ product_id: 'p1', quantity: 3 }]),
    (err) => err.code === 'INSUFFICIENT_STOCK' && err.available === 2,
    'order 3 against stock 2 must be refused',
  );
  assert.equal(balsam.stock, 2, 'a refused order deducts nothing');

  placeOrder(cat, [{ product_id: 'p1', quantity: 2 }]);
  assert.equal(balsam.stock, 0, 'order 2 takes the last 2');

  assert.throws(
    () => placeOrder(cat, [{ product_id: 'p1', quantity: 1 }]),
    (err) => err.code === 'INSUFFICIENT_STOCK' && err.available === 0,
    'stock 0 refuses every order',
  );
  assert.equal(balsam.stock, 0);
});

check('unlimited_orders product: no refusal at stock 0, no deduction', () => {
  const cat = catalogue();
  const pot = cat.get('p3');
  const order = placeOrder(cat, [{ product_id: 'p3', quantity: 25 }]);
  assert.equal(order.items[0].quantity, 25);
  assert.equal(pot.stock, 0, 'unlimited stock is never deducted');
  placeOrder(cat, [{ product_id: 'p3', quantity: 25 }]); // again: still fine
  assert.equal(pot.stock, 0);
});

check('multi-item order is atomic: one short line refuses the whole order', () => {
  const cat = catalogue();
  assert.throws(
    () =>
      placeOrder(cat, [
        { product_id: 'p2', quantity: 4 }, // fine on its own
        { product_id: 'p1', quantity: 6 }, // only 5 in stock
      ]),
    (err) => err.code === 'INSUFFICIENT_STOCK' && err.available === 5,
  );
  assert.equal(cat.get('p2').stock, 10, 'nothing deducted for the OK line');
  assert.equal(cat.get('p1').stock, 5);
});

check('duplicate lines are aggregated (3 + 3 cannot pass stock 5)', () => {
  const cat = catalogue();
  assert.throws(
    () =>
      placeOrder(cat, [
        { product_id: 'p1', quantity: 3 },
        { product_id: 'p1', quantity: 3 },
      ]),
    (err) => err.code === 'INSUFFICIENT_STOCK' && err.available === 5,
  );
  assert.equal(cat.get('p1').stock, 5);
});

check('cancel restores stock, and cancelling twice restores only once', () => {
  const cat = catalogue();
  const order = placeOrder(cat, [
    { product_id: 'p1', quantity: 3 },
    { product_id: 'p3', quantity: 4 }, // unlimited: nothing to restore
  ]);
  assert.equal(cat.get('p1').stock, 2);
  cancelOrder(cat, order);
  assert.equal(order.status, 'cancelled');
  assert.equal(cat.get('p1').stock, 5, 'cancel returns the 3 packets');
  cancelOrder(cat, order);
  assert.equal(cat.get('p1').stock, 5, 'second cancel is a no-op');
});

check('totals: delivery Rs 350, free at Rs 5,000+, coupon % off subtotal', () => {
  const cat = catalogue();
  const small = placeOrder(cat, [{ product_id: 'p2', quantity: 2 }]); // 698
  assert.equal(small.subtotal_pkr, 698);
  assert.equal(small.delivery_pkr, 350);
  assert.equal(small.total_pkr, 1048);

  const big = placeOrder(cat, [{ product_id: 'p3', quantity: 4 }]); // 5196
  assert.equal(big.delivery_pkr, 0, 'free delivery at/above Rs 5,000');
  assert.equal(big.total_pkr, 5196);

  const withCoupon = placeOrder(
    cat,
    [{ product_id: 'p3', quantity: 2 }], // 2598
    { code: 'WELCOME10', discount_percent: 10, min_subtotal_pkr: 2000 },
  );
  assert.equal(withCoupon.discount_pkr, 259); // floor(2598 * 10%)
  assert.equal(withCoupon.total_pkr, 2598 - 259 + 350);

  assert.throws(
    () =>
      placeOrder(cat, [{ product_id: 'p2', quantity: 1 }], {
        code: 'WELCOME10',
        discount_percent: 10,
        min_subtotal_pkr: 2000,
      }),
    (err) => err.code === 'INVALID_COUPON',
    'coupon below its minimum subtotal is refused',
  );
});

check('invalid quantities and empty orders are refused', () => {
  const cat = catalogue();
  assert.throws(() => placeOrder(cat, []), /EMPTY_ORDER/);
  assert.throws(() => placeOrder(cat, [{ product_id: 'p1', quantity: 0 }]), /INVALID_QUANTITY/);
  assert.throws(() => placeOrder(cat, [{ product_id: 'p1', quantity: 1.5 }]), /INVALID_QUANTITY/);
  assert.equal(cat.get('p1').stock, 5);
});

console.log(`\nAll ${passed} stock-logic checks passed.`);
