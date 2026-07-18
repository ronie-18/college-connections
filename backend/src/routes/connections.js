const express = require('express');
const { z } = require('zod');
const { supabase, throwIfError } = require('../config/db');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('STUDENT', 'ALUMNI'));

router.get('/', async (req, res, next) => {
  try {
    const isStudent = req.user.role === 'STUDENT';
    const ownerField = isStudent ? 'student_id' : 'alumni_id';
    const peerField = isStudent ? 'alumni_id' : 'student_id';

    const { data, error } = await supabase
      .from('connections')
      .select(`
        id, status, created_at,
        peer:users!${peerField}(id, name, email, company, designation, branch)
      `)
      .eq(ownerField, req.user.id)
      .order('created_at', { ascending: false });

    throwIfError(error);

    res.json({
      connections: (data || []).map((item) => ({
        id: item.id,
        status: item.status,
        createdAt: item.created_at,
        peer: item.peer,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post('/:alumniId', authorize('STUDENT'), async (req, res, next) => {
  try {
    const { data: alumni, error: alumniError } = await supabase
      .from('users')
      .select('id')
      .eq('id', req.params.alumniId)
      .eq('role', 'ALUMNI')
      .eq('status', 'APPROVED')
      .maybeSingle();

    throwIfError(alumniError);
    if (!alumni) return res.status(404).json({ message: 'Alumni not found' });

    const { data: existing, error: existingError } = await supabase
      .from('connections')
      .select('id, status')
      .eq('student_id', req.user.id)
      .eq('alumni_id', alumni.id)
      .maybeSingle();

    throwIfError(existingError);

    let connection = existing;
    if (!existing) {
      const { data, error } = await supabase
        .from('connections')
        .insert({
          student_id: req.user.id,
          alumni_id: alumni.id,
          status: 'PENDING',
        })
        .select('id, status')
        .single();
      throwIfError(error);
      connection = data;
    } else if (existing.status === 'REJECTED') {
      const { data, error } = await supabase
        .from('connections')
        .update({ status: 'PENDING', updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select('id, status')
        .single();
      throwIfError(error);
      connection = data;
    }

    if (!existing || existing.status === 'REJECTED') {
      const { error: notificationError } = await supabase.from('notifications').insert({
        user_id: alumni.id,
        type: 'CONNECTION_REQUEST',
        message: `${req.user.name} sent you a connection request`,
        link: '/connections',
      });
      throwIfError(notificationError);
    }

    res.status(201).json({ connection });
  } catch (error) {
    next(error);
  }
});

router.patch(
  '/:id',
  authorize('ALUMNI'),
  validate(z.object({ status: z.enum(['ACCEPTED', 'REJECTED']) })),
  async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from('connections')
        .update({ status: req.body.status, updated_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .eq('alumni_id', req.user.id)
        .eq('status', 'PENDING')
        .select('id, student_id, status')
        .maybeSingle();

      throwIfError(error);
      if (!data) return res.status(404).json({ message: 'Pending connection request not found' });

      const { error: notificationError } = await supabase.from('notifications').insert({
        user_id: data.student_id,
        type: 'CONNECTION_UPDATE',
        message: `${req.user.name} ${req.body.status.toLowerCase()} your connection request`,
        link: '/connections',
      });
      throwIfError(notificationError);

      res.json({ connection: { id: data.id, status: data.status } });
    } catch (error) {
      next(error);
    }
  },
);

router.get('/:id/messages', async (req, res, next) => {
  try {
    const { data: connection, error: connectionError } = await supabase
      .from('connections')
      .select('id')
      .eq('id', req.params.id)
      .eq('status', 'ACCEPTED')
      .or(`student_id.eq.${req.user.id},alumni_id.eq.${req.user.id}`)
      .maybeSingle();

    throwIfError(connectionError);
    if (!connection) return res.json({ messages: [] });

    const { data, error } = await supabase
      .from('messages')
      .select('id, body, sender_id, created_at')
      .eq('connection_id', connection.id)
      .order('created_at', { ascending: true });

    throwIfError(error);
    res.json({
      messages: (data || []).map((message) => ({
        id: message.id,
        body: message.body,
        senderId: message.sender_id,
        createdAt: message.created_at,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/:id/messages',
  validate(z.object({ body: z.string().trim().min(1).max(2000) })),
  async (req, res, next) => {
    try {
      const { data: connection, error: connectionError } = await supabase
        .from('connections')
        .select('id')
        .eq('id', req.params.id)
        .eq('status', 'ACCEPTED')
        .or(`student_id.eq.${req.user.id},alumni_id.eq.${req.user.id}`)
        .maybeSingle();

      throwIfError(connectionError);
      if (!connection) return res.status(403).json({ message: 'An accepted connection is required' });

      const { data, error } = await supabase
        .from('messages')
        .insert({
          connection_id: connection.id,
          sender_id: req.user.id,
          body: req.body.body,
        })
        .select('id, body, sender_id, created_at')
        .single();

      throwIfError(error);
      res.status(201).json({
        message: {
          id: data.id,
          body: data.body,
          senderId: data.sender_id,
          createdAt: data.created_at,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
