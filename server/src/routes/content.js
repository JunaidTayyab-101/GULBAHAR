'use strict';

const express = require('express');
const { optionalAuth, requireRole, STAFF, WRITERS } = require('../middleware/auth');
const { isUuid, slugify, pick, sendSupabaseError, asyncHandler } = require('../lib/helpers');

/* ---------------------------- testimonials ---------------------------- */

const testimonials = express.Router();
const TESTIMONIAL_FIELDS = [
  'customer_name', 'city', 'quote', 'rating', 'is_visible', 'sort_order',
];

testimonials.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    let query = req.supabase.from('testimonials').select('*');
    const staffAll =
      req.query.include_hidden === '1' &&
      req.user &&
      STAFF.includes(req.user.role);
    if (!staffAll) query = query.eq('is_visible', true);
    const { data, error } = await query
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) return sendSupabaseError(res, error);
    return res.json({ testimonials: data });
  }),
);

testimonials.post(
  '/',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, TESTIMONIAL_FIELDS);
    if (!body.customer_name || !body.quote) {
      return res.status(400).json({ error: 'customer_name and quote are required' });
    }
    const { data, error } = await req.supabase
      .from('testimonials')
      .insert(body)
      .select('*')
      .single();
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ testimonial: data });
  }),
);

testimonials.patch(
  '/:id',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, TESTIMONIAL_FIELDS);
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'No editable fields supplied' });
    }
    const { data, error } = await req.supabase
      .from('testimonials')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Testimonial not found' });
    return res.json({ testimonial: data });
  }),
);

testimonials.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('testimonials')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

/* -------------------------------- guides ------------------------------ */

const guides = express.Router();
const GUIDE_FIELDS = [
  'slug', 'title', 'excerpt', 'body', 'image_url', 'category',
  'read_minutes', 'is_visible', 'sort_order',
];

guides.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    let query = req.supabase.from('guides').select('*');
    const staffAll =
      req.query.include_hidden === '1' &&
      req.user &&
      STAFF.includes(req.user.role);
    if (!staffAll) query = query.eq('is_visible', true);
    if (req.query.category) query = query.eq('category', req.query.category);
    const { data, error } = await query
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) return sendSupabaseError(res, error);
    return res.json({ guides: data });
  }),
);

guides.get(
  '/:id',
  asyncHandler(async (req, res) => {
    let query = req.supabase.from('guides').select('*');
    query = isUuid(req.params.id)
      ? query.eq('id', req.params.id)
      : query.eq('slug', req.params.id);
    const { data, error } = await query.maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Guide not found' });
    return res.json({ guide: data });
  }),
);

guides.post(
  '/',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, GUIDE_FIELDS);
    if (!body.title) return res.status(400).json({ error: 'title is required' });
    if (!body.slug) body.slug = slugify(body.title);
    const { data, error } = await req.supabase
      .from('guides')
      .insert(body)
      .select('*')
      .single();
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ guide: data });
  }),
);

guides.patch(
  '/:id',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, GUIDE_FIELDS);
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'No editable fields supplied' });
    }
    const { data, error } = await req.supabase
      .from('guides')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Guide not found' });
    return res.json({ guide: data });
  }),
);

guides.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('guides')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

/* ------------------------------- settings ----------------------------- */

const settings = express.Router();

// GET /api/settings — public, as a { key: value } map.
settings.get(
  '/',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase.from('settings').select('key, value');
    if (error) return sendSupabaseError(res, error);
    const map = {};
    for (const row of data) map[row.key] = row.value;
    return res.json({ settings: map });
  }),
);

settings.get(
  '/:key',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.supabase
      .from('settings')
      .select('key, value')
      .eq('key', req.params.key)
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Setting not found' });
    return res.json({ key: data.key, value: data.value });
  }),
);

// PATCH /api/settings — admin. Body: { settings: { key: value, ... } }
// (or a plain { key: value } map).
settings.patch(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const map =
      req.body && req.body.settings && typeof req.body.settings === 'object'
        ? req.body.settings
        : req.body;
    const rows = Object.entries(map || {}).map(([key, value]) => ({ key, value }));
    if (rows.length === 0) {
      return res.status(400).json({ error: 'No settings supplied' });
    }
    const { data, error } = await req.supabase
      .from('settings')
      .upsert(rows, { onConflict: 'key' })
      .select('key, value');
    if (error) return sendSupabaseError(res, error);
    const out = {};
    for (const row of data) out[row.key] = row.value;
    return res.json({ settings: out });
  }),
);

// PATCH /api/settings/:key — admin. Body: { value }
settings.patch(
  '/:key',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    if (!req.body || !Object.prototype.hasOwnProperty.call(req.body, 'value')) {
      return res.status(400).json({ error: 'value is required' });
    }
    const { data, error } = await req.supabase
      .from('settings')
      .upsert({ key: req.params.key, value: req.body.value }, { onConflict: 'key' })
      .select('key, value')
      .single();
    if (error) return sendSupabaseError(res, error);
    return res.json({ key: data.key, value: data.value });
  }),
);

module.exports = { testimonials, guides, settings };
