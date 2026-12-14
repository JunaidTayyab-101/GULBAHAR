'use strict';

const express = require('express');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');
const {
  parsePagination,
  sendSupabaseError,
  asyncHandler,
} = require('../lib/helpers');

const router = express.Router();
const ORDER_SELECT = '*, order_items(*)';
const STATUSES = ['pending', 'confirmed', 'on_the_way', 'delivered', 'cancelled'];

/**
 * POST /api/orders — place an order (guest or signed-in).
 * Body: { items: [{product_id, quantity, packet_size?}],
 *         customer: {name, email?, phone, address, city, notes?},
 *         payment_method: 'cod'|'bank', coupon_code? }
 *
 * Stock is enforced ONLY by the atomic place_order RPC in Postgres
 * (row locks + deduction + totals in one transaction). There is no
 * read-then-write stock logic in JS, and direct inserts into orders
 * are blocked by RLS, so this RPC is the only way an order can exist.
 */
router.post(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { items, customer, payment_method, coupon_code } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'items must be a non-empty array' });
    }
    if (!customer || !customer.name || !customer.phone || !customer.address || !customer.city) {
      return res
        .status(400)
        .json({ error: 'customer.name, phone, address and city are required' });
    }
    const method = payment_method || 'cod';
    if (!['cod', 'bank'].includes(method)) {
      return res.status(400).json({ error: "payment_method must be 'cod' or 'bank'" });
    }

    const { data, error } = await req.supabase.rpc('place_order', {
      p_items: items.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        packet_size: i.packet_size || null,
      })),
      p_customer: customer,
      p_payment_method: method,
      p_coupon_code: coupon_code ? String(coupon_code).trim().toUpperCase() : null,
    });
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ order: data });
  }),
);

/**
 * Guest tracking: order_number + the phone used at checkout.
 * Goes through the track_order RPC (SECURITY DEFINER) so the orders
 * table itself stays unreadable to the public.
 * POST preferred (phone stays out of URLs/logs); GET also supported.
 */
async function track(req, res) {
  const order_number = (req.body && req.body.order_number) || req.query.order_number;
  const phone = (req.body && req.body.phone) || req.query.phone;
  if (!order_number || !phone) {
    return res.status(400).json({ error: 'order_number and phone are required' });
  }
  const { data, error } = await req.supabase.rpc('track_order', {
    p_order_number: String(order_number).trim(),
    p_phone: String(phone).trim(),
  });
  if (error) return sendSupabaseError(res, error);
  if (!data) {
    return res
      .status(404)
      .json({ error: 'No order found for that order number and phone' });
  }
  return res.json({ order: data });
}
router.post('/track', asyncHandler(track));
router.get('/track', asyncHandler(track));

// GET /api/orders/mine — the signed-in customer's own orders.
router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('orders')
      .select(ORDER_SELECT)
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) return sendSupabaseError(res, error);
    return res.json({ orders: data });
  }),
);

// GET /api/orders — Admin list (viewer may read). ?status=&search=
router.get(
  '/',
  requireRole('admin', 'viewer'),
  asyncHandler(async (req, res) => {
    const { limit, offset } = parsePagination(req.query, 50);
    let query = req.supabase
      .from('orders')
      .select(ORDER_SELECT, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (req.query.status && STATUSES.includes(req.query.status)) {
      query = query.eq('status', req.query.status);
    }
    if (req.query.search) {
      const term = `%${String(req.query.search).replace(/[%_]/g, '')}%`;
      query = query.or(
        `order_number.ilike.${term},customer_name.ilike.${term},customer_phone.ilike.${term}`,
      );
    }
    const { data, error, count } = await query;
    if (error) return sendSupabaseError(res, error);
    return res.json({ orders: data, total: count ?? data.length });
  }),
);

// GET /api/orders/:id — admin/viewer, or the customer who placed it (RLS).
router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('orders')
      .select(ORDER_SELECT)
      .eq('id', req.params.id)
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order: data });
  }),
);

/**
 * PATCH /api/orders/:id/status — admin only.
 * Body: { status, admin_message?, estimated_delivery_days? }
 * Cancelling goes through cancel_order so stock is restored exactly
 * once; every other transition is a plain RLS-guarded update.
 */
router.patch(
  '/:id/status',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { status, admin_message, estimated_delivery_days } = req.body || {};
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
    }

    if (status === 'cancelled') {
      const { data, error } = await req.supabase.rpc('cancel_order', {
        p_order_id: req.params.id,
      });
      if (error) return sendSupabaseError(res, error);
      if (!data) return res.status(404).json({ error: 'Order not found' });
      return res.json({ order: data });
    }

    const patch = { status };
    if (admin_message !== undefined) patch.admin_message = admin_message;
    if (estimated_delivery_days !== undefined) {
      patch.estimated_delivery_days = estimated_delivery_days;
    }
    if (status === 'on_the_way') patch.dispatched_at = new Date().toISOString();
    if (status === 'delivered') patch.delivered_at = new Date().toISOString();

    const { data, error } = await req.supabase
      .from('orders')
      .update(patch)
      .eq('id', req.params.id)
      .select(ORDER_SELECT)
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order: data });
  }),
);

// POST /api/orders/:id/cancel — admin, or the customer who placed it.
router.post(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase.rpc('cancel_order', {
      p_order_id: req.params.id,
    });
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Order not found' });
    return res.json({ order: data });
  }),
);

module.exports = router;
