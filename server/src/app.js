'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { isConfigured, requireSupabase } = require('./supabase');
const { requireAuth } = require('./middleware/auth');
const { products, categories } = require('./routes/catalog');
const orders = require('./routes/orders');
const { coupons, reviews } = require('./routes/coupons-reviews');
const { testimonials, guides, settings } = require('./routes/content');
const team = require('./routes/team');

const app = express();
app.disable('x-powered-by');

// CORS: explicit origins from CORS_ORIGINS, plus any localhost port in dev.
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
  }),
);
app.use(express.json({ limit: '1mb' }));

// Health works even before Supabase is configured (demo-mode friendly).
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'gulbahar-server',
    configured: isConfigured(),
    time: new Date().toISOString(),
  });
});

// Everything below needs Supabase; without env vars it is a clear 503.
app.use('/api', requireSupabase);

app.get('/api/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      full_name: req.user.profile ? req.user.profile.full_name : null,
    },
  });
});

app.use('/api/products', products);
app.use('/api/categories', categories);
app.use('/api/orders', orders);
app.use('/api/coupons', coupons);
app.use('/api/reviews', reviews);
app.use('/api/testimonials', testimonials);
app.use('/api/guides', guides);
app.use('/api/settings', settings);
app.use('/api/team', team);

app.use('/api', (req, res) => {
  res.status(404).json({ error: `No such route: ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
