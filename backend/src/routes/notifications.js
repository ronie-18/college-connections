const express = require('express');
const { supabase, throwIfError } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { mapNotification } = require('../utils/mappers');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const notificationsQuery = supabase
      .from('notifications')
      .select('id, type, message, link, is_read, created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    const announcementsQuery = req.user.role === 'STUDENT'
      ? supabase
        .from('announcements')
        .select('id, title, body, created_at')
        .order('created_at', { ascending: false })
        .limit(20)
      : Promise.resolve({ data: [], error: null });

    const [notifications, announcements] = await Promise.all([notificationsQuery, announcementsQuery]);
    throwIfError(notifications.error);
    throwIfError(announcements.error);

    res.json({
      notifications: (notifications.data || []).map(mapNotification),
      announcements: (announcements.data || []).map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        createdAt: item.created_at,
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', req.params.id)
      .eq('user_id', req.user.id);

    throwIfError(error);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
