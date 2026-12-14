'use strict';

const express = require('express');
const { optionalAuth, requireRole, WRITERS } = require('../middleware/auth');
const { pick, sendSupabaseError, asyncHandler } = require('../lib/helpers');

/* ------------------------------- coupons ------------------------------ */

const coupons = express.Router();
const COUPON_FIELDS = [
  'code', 'discount_percent', 'min_subtotal_pkr', 'is_active',
  'starts_at', 'expires_at', 'usage_limit', 'first_order_only',
];

// POST /api/coupons/validate { code, subtotal_pkr } — public.
// Validated by RPC so the coupons table is never publicly readable.
coupons.post(
  '/validate',
  asyncHandler(async (req, res) => {
    const { code, subtotal_pkr } = req.body || {};
    if (!code) return res.status(400).json({ error: 'code is required' });
    const { data, error } = await req.supabase.rpc('validate_coupon', {
      p_code: String(code).trim().toUpperCase(),
      p_subtotal_pkr: Math.max(parseInt(subtotal_pkr, 10) || 0, 0),
    });
    if (error) return sendSupabaseError(res, error);
    if (!data || data.valid !== true) {
      return res.status(400).json({
        error: (data && data.reason) || 'Coupon is not valid',
        code: 'INVALID_COUPON',
        valid: false,
      });
    }
    return res.json(data);
  }),
);

coupons.get(
  '/',
  requireRole('admin', 'viewer'),
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return sendSupabaseError(res, error);
    return res.json({ coupons: data });
  }),
);

coupons.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, COUPON_FIELDS);
    if (!body.code || !body.discount_percent) {
      return res.status(400).json({ error: 'code and discount_percent are required' });
    }
    body.code = String(body.code).trim().toUpperCase();
    const { data, error } = await req.supabase
      .from('coupons')
      .insert(body)
      .select('*')
      .single();
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ coupon: data });
  }),
);

coupons.patch(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, COUPON_FIELDS);
    if (body.code) body.code = String(body.code).trim().toUpperCase();
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'No editable fields supplied' });
    }
    const { data, error } = await req.supabase
      .from('coupons')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Coupon not found' });
    return res.json({ coupon: data });
  }),
);

coupons.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('coupons')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

/* ------------------------------- reviews ------------------------------ */

const reviews = express.Router();

// GET /api/reviews?product_id=  (approved only, via RLS for the public)
reviews.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    let query = req.supabase
      .from('reviews')
      .select('*, products(id, name, slug)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (req.query.product_id) query = query.eq('product_id', req.query.product_id);
    // Staff moderation queue: ?all=1 shows unapproved too (RLS-checked).
    const staffAll =
      req.query.all === '1' &&
      req.user &&
      ['admin', 'editor', 'viewer'].includes(req.user.role);
    if (!staffAll) query = query.eq('is_approved', true);
    const { data, error } = await query;
    if (error) return sendSupabaseError(res, error);
    return res.json({ reviews: data });
  }),
);

// GET /api/reviews/product/:productId
reviews.get(
  '/product/:productId',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('reviews')
      .select('*')
      .eq('product_id', req.params.productId)
      .eq('is_approved', true)
      .order('created_at', { ascending: false });
    if (error) return sendSupabaseError(res, error);
    return res.json({ reviews: data });
  }),
);

// POST /api/reviews — anyone may submit; always lands unapproved.
reviews.post(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { product_id, customer_name, rating, title, body } = req.body || {};
    if (!product_id || !customer_name || !rating) {
      return res
        .status(400)
        .json({ error: 'product_id, customer_name and rating are required' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'rating must be an integer 1-5' });
    }
    // No .select() here: an unapproved review is not readable back by
    // its (possibly guest) author under RLS, so INSERT ... RETURNING
    // would be rejected. Echo the submitted fields instead.
    const review = {
      product_id,
      customer_name,
      rating,
      title: title || null,
      body: body || null,
      user_id: req.user ? req.user.id : null,
      is_approved: false,
    };
    const { error } = await req.supabase.from('reviews').insert(review);
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ review, message: 'Thanks — your review is awaiting approval.' });
  }),
);

// PATCH /api/reviews/:id — moderation (approve / unapprove).
reviews.patch(
  '/:id',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, ['is_approved', 'title', 'body']);
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'No editable fields supplied' });
    }
    const { data, error } = await req.supabase
      .from('reviews')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Review not found' });
    return res.json({ review: data });
  }),
);

reviews.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('reviews')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

module.exports = { coupons, reviews };
