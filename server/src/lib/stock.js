'use strict';

/**
 * Pure-JS mirror of the stock / totals rules implemented atomically in
 * Postgres by supabase/schema.sql -> public.place_order().
 *
 * The live API never uses this for real orders (the RPC is the single
 * source of truth, with SELECT ... FOR UPDATE row locks). This module
 * exists so the exact stock rule can be unit-tested with `npm test`
 * and no Supabase project, and so the rule is readable in one place.
 *
 * Stock rule (exact):
 *   stock 5, order 3 -> OK, 2 left
 *   order 3 again    -> refused (only 2 available)
 *   order 2          -> OK, 0 left
 *   order 1          -> refused (stock 0)
 *   unlimited_orders products are exempt: never refused, never deducted.
 *
 * Totals rule (mirrors place_order):
 *   delivery Rs 350, free when (subtotal - discount) >= Rs 5,000
 *   coupon discount = floor(subtotal * percent / 100)
 */

const DELIVERY_FEE_PKR = 350;
const FREE_DELIVERY_THRESHOLD_PKR = 5000;

class InsufficientStockError extends Error {
  constructor(product, available) {
    super(`INSUFFICIENT_STOCK:${available}:${product.name}`);
    this.name = 'InsufficientStockError';
    this.code = 'INSUFFICIENT_STOCK';
    this.available = available;
    this.productName = product.name;
    this.productId = product.id;
  }
}

function computeTotals(items, coupon) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.unit_price_pkr * item.quantity,
    0,
  );
  let discount = 0;
  if (coupon) {
    if (subtotal < (coupon.min_subtotal_pkr || 0)) {
      const err = new Error(
        `INVALID_COUPON:minimum order Rs ${coupon.min_subtotal_pkr} for ${coupon.code}`,
      );
      err.code = 'INVALID_COUPON';
      throw err;
    }
    discount = Math.floor((subtotal * coupon.discount_percent) / 100);
  }
  const delivery =
    subtotal - discount >= FREE_DELIVERY_THRESHOLD_PKR ? 0 : DELIVERY_FEE_PKR;
  return {
    subtotal_pkr: subtotal,
    discount_pkr: discount,
    delivery_pkr: delivery,
    total_pkr: subtotal - discount + delivery,
  };
}

/**
 * Simulate place_order against an in-memory catalogue.
 * `catalogue` is a Map<id, product> and is mutated only on success:
 * every line is validated before any stock is deducted (atomicity),
 * duplicate product lines are aggregated first (so 3+3 cannot slip
 * past a stock of 5), exactly like the SQL function.
 */
function placeOrder(catalogue, lines, coupon) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error('EMPTY_ORDER:at least one item is required');
  }

  const wanted = new Map();
  for (const line of lines) {
    const qty = Number(line.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error('INVALID_QUANTITY:quantity must be a positive integer');
    }
    wanted.set(line.product_id, (wanted.get(line.product_id) || 0) + qty);
  }

  // Validate everything before deducting anything.
  const resolved = [];
  for (const [productId, quantity] of wanted) {
    const product = catalogue.get(productId);
    if (!product || product.is_visible === false) {
      throw new Error(`PRODUCT_NOT_FOUND:${productId}`);
    }
    if (!product.unlimited_orders && product.stock < quantity) {
      throw new InsufficientStockError(product, product.stock);
    }
    resolved.push({ product, quantity });
  }

  const totals = computeTotals(
    resolved.map(({ product, quantity }) => ({
      unit_price_pkr: product.price_pkr,
      quantity,
    })),
    coupon,
  );

  for (const { product, quantity } of resolved) {
    if (!product.unlimited_orders) product.stock -= quantity;
  }

  return {
    ...totals,
    status: 'pending',
    items: resolved.map(({ product, quantity }) => ({
      product_id: product.id,
      product_name: product.name,
      unit_price_pkr: product.price_pkr,
      quantity,
      line_total_pkr: product.price_pkr * quantity,
    })),
  };
}

/** Mirror of cancel_order(): restore stock once; idempotent. */
function cancelOrder(catalogue, order) {
  if (order.status === 'cancelled') return order;
  if (order.status === 'delivered') {
    throw new Error('CANNOT_CANCEL_DELIVERED');
  }
  for (const item of order.items) {
    const product = catalogue.get(item.product_id);
    if (product && !product.unlimited_orders) {
      product.stock += item.quantity;
    }
  }
  order.status = 'cancelled';
  return order;
}

module.exports = {
  DELIVERY_FEE_PKR,
  FREE_DELIVERY_THRESHOLD_PKR,
  InsufficientStockError,
  computeTotals,
  placeOrder,
  cancelOrder,
};
