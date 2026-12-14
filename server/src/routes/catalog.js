'use strict';

const express = require('express');
const { optionalAuth, requireRole, STAFF, WRITERS } = require('../middleware/auth');
const {
  isUuid,
  slugify,
  pick,
  parsePagination,
  sendSupabaseError,
  asyncHandler,
} = require('../lib/helpers');

const PRODUCT_FIELDS = [
  'category_id', 'name', 'slug', 'latin_name', 'price_pkr', 'compare_at_pkr',
  'stock', 'unlimited_orders', 'packet_sizes', 'season', 'germination',
  'flowering', 'sunlight', 'watering', 'description', 'badge', 'rating',
  'image_url', 'is_best_seller', 'is_visible', 'sort_order',
];
const CATEGORY_FIELDS = [
  'name', 'slug', 'description', 'image_url', 'sort_order', 'is_visible',
];
const PRODUCT_SELECT =
  '*, categories(id, name, slug), product_images(id, url, alt, sort_order)';

const SORTS = {
  newest: ['created_at', false],
  price_asc: ['price_pkr', true],
  price_desc: ['price_pkr', false],
  rating: ['rating', false],
  name: ['name', true],
  featured: ['sort_order', true],
};

const products = express.Router();
const categories = express.Router();

/* ------------------------------ products ------------------------------ */

// GET /api/products?category=<slug|uuid>&search=&sort=&best_seller=1
// Staff may pass include_hidden=1 to see hidden products (Admin list).
products.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { limit, offset } = parsePagination(req.query);
    let query = req.supabase.from('products').select(PRODUCT_SELECT, { count: 'exact' });

    const staffViewingAll =
      req.query.include_hidden === '1' &&
      req.user &&
      STAFF.includes(req.user.role);
    if (!staffViewingAll) query = query.eq('is_visible', true);

    if (req.query.category) {
      if (isUuid(req.query.category)) {
        query = query.eq('category_id', req.query.category);
      } else {
        const { data: cat } = await req.supabase
          .from('categories')
          .select('id')
          .eq('slug', req.query.category)
          .maybeSingle();
        if (!cat) return res.json({ products: [], total: 0 });
        query = query.eq('category_id', cat.id);
      }
    }

    const search = (req.query.search || req.query.q || '').trim();
    if (search) {
      const term = `%${search.replace(/[%_]/g, '')}%`;
      query = query.or(
        `name.ilike.${term},latin_name.ilike.${term},description.ilike.${term}`,
      );
    }
    if (req.query.best_seller === '1' || req.query.best_seller === 'true') {
      query = query.eq('is_best_seller', true);
    }

    const [column, ascending] = SORTS[req.query.sort] || SORTS.featured;
    query = query
      .order(column, { ascending, nullsFirst: false })
      .order('name', { ascending: true })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) return sendSupabaseError(res, error);
    return res.json({ products: data, total: count ?? data.length });
  }),
);

// GET /api/products/:id  (uuid or slug)
products.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    let query = req.supabase.from('products').select(PRODUCT_SELECT);
    query = isUuid(req.params.id)
      ? query.eq('id', req.params.id)
      : query.eq('slug', req.params.id);
    const { data, error } = await query.maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Product not found' });
    // RLS already hides invisible products from the public; this covers
    // staff previewing a hidden product by direct link.
    return res.json({ product: data });
  }),
);

products.post(
  '/',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, PRODUCT_FIELDS);
    if (!body.name || body.price_pkr === undefined) {
      return res.status(400).json({ error: 'name and price_pkr are required' });
    }
    if (!body.slug) body.slug = slugify(body.name);
    const { data, error } = await req.supabase
      .from('products')
      .insert(body)
      .select(PRODUCT_SELECT)
      .single();
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ product: data });
  }),
);

products.patch(
  '/:id',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, PRODUCT_FIELDS);
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'No editable fields supplied' });
    }
    const { data, error } = await req.supabase
      .from('products')
      .update(body)
      .eq('id', req.params.id)
      .select(PRODUCT_SELECT)
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Product not found' });
    return res.json({ product: data });
  }),
);

// Deleting is admin-only; editors hide a product with is_visible=false.
products.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('products')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

/* ----------------------------- categories ----------------------------- */

categories.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    let query = req.supabase.from('categories').select('*');
    const staffViewingAll =
      req.query.include_hidden === '1' &&
      req.user &&
      STAFF.includes(req.user.role);
    if (!staffViewingAll) query = query.eq('is_visible', true);
    const { data, error } = await query
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (error) return sendSupabaseError(res, error);
    return res.json({ categories: data });
  }),
);

categories.get(
  '/:id',
  asyncHandler(async (req, res) => {
    let query = req.supabase.from('categories').select('*');
    query = isUuid(req.params.id)
      ? query.eq('id', req.params.id)
      : query.eq('slug', req.params.id);
    const { data, error } = await query.maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Category not found' });
    return res.json({ category: data });
  }),
);

categories.post(
  '/',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, CATEGORY_FIELDS);
    if (!body.name) return res.status(400).json({ error: 'name is required' });
    if (!body.slug) body.slug = slugify(body.name);
    const { data, error } = await req.supabase
      .from('categories')
      .insert(body)
      .select('*')
      .single();
    if (error) return sendSupabaseError(res, error);
    return res.status(201).json({ category: data });
  }),
);

categories.patch(
  '/:id',
  requireRole(...WRITERS),
  asyncHandler(async (req, res) => {
    const body = pick(req.body, CATEGORY_FIELDS);
    if (Object.keys(body).length === 0) {
      return res.status(400).json({ error: 'No editable fields supplied' });
    }
    const { data, error } = await req.supabase
      .from('categories')
      .update(body)
      .eq('id', req.params.id)
      .select('*')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Category not found' });
    return res.json({ category: data });
  }),
);

categories.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('categories')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

module.exports = { products, categories };
