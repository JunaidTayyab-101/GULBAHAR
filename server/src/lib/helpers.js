'use strict';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value);
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Copy only whitelisted fields that are actually present in `body`. */
function pick(body, fields) {
  const out = {};
  if (!body || typeof body !== 'object') return out;
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      out[field] = body[field];
    }
  }
  return out;
}

function parsePagination(query, defaultLimit = 60, maxLimit = 200) {
  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || defaultLimit, 1),
    maxLimit,
  );
  const offset = Math.max(parseInt(query.offset, 10) || 0, 0);
  return { limit, offset };
}

/**
 * Translate a Supabase/Postgres error into an HTTP response.
 * place_order raises INSUFFICIENT_STOCK:<available>:<name> and
 * INVALID_COUPON:<reason>; those become precise 409 / 400 responses.
 */
function sendSupabaseError(res, error, fallbackStatus = 400) {
  const message = (error && error.message) || 'Database error';

  const stock = message.match(/INSUFFICIENT_STOCK:(\d+):(.+)/);
  if (stock) {
    return res.status(409).json({
      error: `Only ${stock[1]} left of ${stock[2].trim()}`,
      code: 'INSUFFICIENT_STOCK',
      available: Number(stock[1]),
      product: stock[2].trim(),
    });
  }
  if (message.includes('INVALID_COUPON')) {
    return res.status(400).json({
      error: message.split('INVALID_COUPON:')[1] || 'Coupon is not valid',
      code: 'INVALID_COUPON',
    });
  }
  if (message.includes('CANNOT_CANCEL_DELIVERED')) {
    return res
      .status(409)
      .json({ error: 'A delivered order cannot be cancelled', code: 'CANNOT_CANCEL_DELIVERED' });
  }
  if (message.includes('PRODUCT_NOT_FOUND')) {
    return res.status(404).json({ error: 'A product in this order was not found', code: 'PRODUCT_NOT_FOUND' });
  }
  if (error && error.code === '23505') {
    return res.status(409).json({ error: 'Already exists (duplicate slug/code/email)', code: 'DUPLICATE' });
  }
  if (error && (error.code === '42501' || /row-level security/i.test(message))) {
    return res.status(403).json({ error: 'Not allowed for your role', code: 'FORBIDDEN' });
  }
  if (error && error.code === 'PGRST116') {
    return res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
  }
  return res.status(fallbackStatus).json({ error: message });
}

/** Wrap an async route handler so rejections reach the error handler. */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = {
  isUuid,
  slugify,
  pick,
  parsePagination,
  sendSupabaseError,
  asyncHandler,
};
