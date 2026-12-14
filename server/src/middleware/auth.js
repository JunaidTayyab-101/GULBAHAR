'use strict';

/**
 * Auth: the client signs in with Supabase Auth and sends
 * `Authorization: Bearer <access_token>`. We verify the JWT with
 * supabase.auth.getUser(token), then load the caller's role from
 * public.profiles. Roles: admin | editor | viewer | customer.
 *
 * The same JWT is forwarded to PostgREST (see src/supabase.js), so
 * RLS enforces the same rules again inside Postgres — this middleware
 * is for clear HTTP status codes, not the only line of defence.
 */

function bearerToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

async function loadUser(req) {
  const token = bearerToken(req);
  if (!token) return null;
  const { data, error } = await req.supabase.auth.getUser(token);
  if (error || !data || !data.user) return null;

  const { data: profile } = await req.supabase
    .from('profiles')
    .select('id, email, full_name, role, created_at')
    .eq('id', data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email,
    // Profile row is created by the on-signup trigger; if it is somehow
    // missing, treat the caller as a plain customer, never as staff.
    role: (profile && profile.role) || 'customer',
    profile: profile || null,
  };
}

/** Attach req.user when a valid token is present; never rejects. */
async function optionalAuth(req, res, next) {
  try {
    req.user = await loadUser(req);
  } catch (_) {
    req.user = null;
  }
  next();
}

async function requireAuth(req, res, next) {
  try {
    req.user = await loadUser(req);
  } catch (_) {
    req.user = null;
  }
  if (!req.user) {
    return res
      .status(401)
      .json({ error: 'Sign in required', code: 'UNAUTHENTICATED' });
  }
  return next();
}

/** requireRole('admin') / requireRole('admin', 'editor') etc. */
function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      if (!req.user) req.user = await loadUser(req);
    } catch (_) {
      req.user = null;
    }
    if (!req.user) {
      return res
        .status(401)
        .json({ error: 'Sign in required', code: 'UNAUTHENTICATED' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Requires role: ${roles.join(' or ')}`,
        code: 'FORBIDDEN',
        your_role: req.user.role,
      });
    }
    return next();
  };
}

const STAFF = ['admin', 'editor', 'viewer'];
const WRITERS = ['admin', 'editor'];

module.exports = { optionalAuth, requireAuth, requireRole, STAFF, WRITERS };
