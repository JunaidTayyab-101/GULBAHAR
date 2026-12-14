'use strict';

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

function isConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/**
 * A fresh client per request.
 *
 * Only the anon (public) key is ever used. When the caller sent a
 * Supabase JWT we forward it as the Authorization header, so Postgres
 * RLS sees auth.uid() / profiles.role for that exact user. There is
 * deliberately no service_role key anywhere in this codebase.
 */
function clientForRequest(req) {
  const headers = {};
  const auth = req && req.headers && req.headers.authorization;
  if (auth) headers.Authorization = auth;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers },
  });
}

/** Anonymous client (public reads, RPCs granted to anon). */
function anonClient() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** 503 guard: everything except /api/health needs Supabase configured. */
function requireSupabase(req, res, next) {
  if (!isConfigured()) {
    return res.status(503).json({
      error: 'Supabase not configured',
      detail:
        'Set SUPABASE_URL and SUPABASE_ANON_KEY (see server/.env.example), then restart.',
    });
  }
  req.supabase = clientForRequest(req);
  return next();
}

module.exports = { isConfigured, clientForRequest, anonClient, requireSupabase };
