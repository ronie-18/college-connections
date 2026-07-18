const express = require('express');
const { z } = require('zod');
const { supabase, throwIfError } = require('../config/db');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (_req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('queries')
      .select(`
        id, title, body, created_at,
        author:users!author_id(id, name, role),
        answers(
          id, body, created_at,
          author:users!author_id(id, name, role)
        )
      `)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });

    throwIfError(error);

    res.json({
      queries: (data || []).map((query) => ({
        id: query.id,
        title: query.title,
        body: query.body,
        createdAt: query.created_at,
        author: query.author,
        answers: (query.answers || [])
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
          .map((answer) => ({
            id: answer.id,
            body: answer.body,
            createdAt: answer.created_at,
            author: answer.author,
          })),
      })),
    });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/',
  authorize('STUDENT'),
  validate(z.object({
    title: z.string().trim().min(5).max(180),
    body: z.string().trim().min(15).max(5000),
  })),
  async (req, res, next) => {
    try {
      const { data, error } = await supabase
        .from('queries')
        .insert({
          title: req.body.title,
          body: req.body.body,
          author_id: req.user.id,
        })
        .select('id, title, body, created_at')
        .single();

      throwIfError(error);
      res.status(201).json({
        query: {
          id: data.id,
          title: data.title,
          body: data.body,
          createdAt: data.created_at,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/answers',
  authorize('ALUMNI'),
  validate(z.object({ body: z.string().trim().min(2).max(5000) })),
  async (req, res, next) => {
    try {
      const { data: query, error: queryError } = await supabase
        .from('queries')
        .select('author_id')
        .eq('id', req.params.id)
        .eq('is_hidden', false)
        .maybeSingle();

      throwIfError(queryError);
      if (!query) return res.status(404).json({ message: 'Query not found' });

      const { data: answer, error: answerError } = await supabase
        .from('answers')
        .insert({
          body: req.body.body,
          query_id: req.params.id,
          author_id: req.user.id,
        })
        .select('id, body, created_at')
        .single();

      throwIfError(answerError);

      const { error: notificationError } = await supabase.from('notifications').insert({
        user_id: query.author_id,
        type: 'QUERY_REPLY',
        message: `${req.user.name} answered your query`,
        link: '/forum',
      });
      throwIfError(notificationError);

      res.status(201).json({
        answer: {
          id: answer.id,
          body: answer.body,
          createdAt: answer.created_at,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/:id/report',
  validate(z.object({ reason: z.string().trim().min(5).max(500) })),
  async (req, res, next) => {
    try {
      const { error } = await supabase.from('reports').insert({
        query_id: req.params.id,
        reporter_id: req.user.id,
        reason: req.body.reason,
        status: 'PENDING',
      });
      throwIfError(error);
      res.status(201).json({ message: 'Report submitted for review' });
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
