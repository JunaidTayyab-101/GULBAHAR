'use strict';

const express = require('express');
const { requireRole, STAFF } = require('../middleware/auth');
const { sendSupabaseError, asyncHandler } = require('../lib/helpers');

const router = express.Router();
const TEAM_ROLES = ['admin', 'editor', 'viewer'];

/**
 * Team & roles.
 *
 * Invite flow (no service_role key anywhere, so no server-sent invite
 * emails): an admin records an invite for a Gmail address + role. If
 * that person already has an account, their profile role is updated
 * immediately. If not, the invite stays `pending` and the signup
 * trigger (handle_new_user in schema.sql) assigns the invited role
 * automatically when they sign up with that exact Gmail, marking the
 * invite accepted. The admin just tells them to sign up.
 */

// GET /api/team — members (staff profiles) + invites. Staff only.
router.get(
  '/',
  requireRole(...STAFF),
  asyncHandler(async (req, res) => {
    const [members, invites] = await Promise.all([
      req.supabase
        .from('profiles')
        .select('id, email, full_name, role, created_at')
        .in('role', TEAM_ROLES)
        .order('created_at', { ascending: true }),
      req.supabase
        .from('team_invites')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);
    if (members.error) return sendSupabaseError(res, members.error);
    if (invites.error) return sendSupabaseError(res, invites.error);
    return res.json({ members: members.data, invites: invites.data });
  }),
);

// POST /api/team/invite { email, role } — admin only.
router.post(
  '/invite',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    const role = (req.body && req.body.role) || 'viewer';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid email is required' });
    }
    if (!TEAM_ROLES.includes(role)) {
      return res.status(400).json({ error: `role must be one of: ${TEAM_ROLES.join(', ')}` });
    }

    // Already registered? Promote their profile straight away.
    const { data: existing } = await req.supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('email', email)
      .maybeSingle();

    const { data: invite, error: inviteError } = await req.supabase
      .from('team_invites')
      .upsert(
        {
          email,
          role,
          invited_by: req.user.id,
          status: existing ? 'accepted' : 'pending',
        },
        { onConflict: 'email' },
      )
      .select('*')
      .single();
    if (inviteError) return sendSupabaseError(res, inviteError);

    if (existing) {
      const { data: member, error } = await req.supabase
        .from('profiles')
        .update({ role })
        .eq('id', existing.id)
        .select('id, email, full_name, role, created_at')
        .single();
      if (error) return sendSupabaseError(res, error);
      return res.status(201).json({
        invite,
        member,
        message: `${email} already has an account — role set to ${role}.`,
      });
    }

    return res.status(201).json({
      invite,
      message: `Invite saved. Ask ${email} to sign up with that Gmail; the ${role} role is applied automatically.`,
    });
  }),
);

// PATCH /api/team/:profileId { role } — admin only.
router.patch(
  '/:profileId',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const role = req.body && req.body.role;
    if (!TEAM_ROLES.includes(role) && role !== 'customer') {
      return res
        .status(400)
        .json({ error: `role must be one of: ${[...TEAM_ROLES, 'customer'].join(', ')}` });
    }
    if (req.params.profileId === req.user.id && role !== 'admin') {
      return res
        .status(400)
        .json({ error: 'You cannot remove your own admin access' });
    }
    const { data, error } = await req.supabase
      .from('profiles')
      .update({ role })
      .eq('id', req.params.profileId)
      .select('id, email, full_name, role, created_at')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Member not found' });
    return res.json({ member: data });
  }),
);

// DELETE /api/team/invites/:id — revoke a pending invite. Admin only.
router.delete(
  '/invites/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { error } = await req.supabase
      .from('team_invites')
      .delete()
      .eq('id', req.params.id);
    if (error) return sendSupabaseError(res, error);
    return res.json({ ok: true });
  }),
);

// DELETE /api/team/:profileId — remove access (role back to customer).
router.delete(
  '/:profileId',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    if (req.params.profileId === req.user.id) {
      return res.status(400).json({ error: 'You cannot remove your own access' });
    }
    const { data, error } = await req.supabase
      .from('profiles')
      .update({ role: 'customer' })
      .eq('id', req.params.profileId)
      .select('id, email, role')
      .maybeSingle();
    if (error) return sendSupabaseError(res, error);
    if (!data) return res.status(404).json({ error: 'Member not found' });
    return res.json({ ok: true, member: data });
  }),
);

module.exports = router;
