const express = require('express');
const { z } = require('zod');
const { supabase, throwIfError } = require('../config/db');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      students,
      alumni,
      activeJobs,
      applications,
      pendingAlumni,
      pendingJobs,
      reports,
    ] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'STUDENT'),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'ALUMNI').eq('status', 'APPROVED'),
      supabase.from('jobs').select('id', { count: 'exact', head: true }).eq('status', 'APPROVED'),
      supabase.from('job_applications').select('student_id'),
      supabase
        .from('users')
        .select('id, name, email, batch, company, designation, created_at')
        .eq('role', 'ALUMNI')
        .eq('status', 'PENDING')
        .order('created_at'),
      supabase
        .from('jobs')
        .select('id, title, company, location, created_at, poster:users!posted_by(name)')
        .eq('status', 'PENDING')
        .order('created_at'),
      supabase
        .from('reports')
        .select('id, reason, created_at, query_id, query:queries!query_id(id, title), reporter:users!reporter_id(name)')
        .eq('status', 'PENDING')
        .order('created_at'),
    ]);

    [
      students, alumni, activeJobs, applications, pendingAlumni, pendingJobs, reports,
    ].forEach((result) => throwIfError(result.error));

    const appliedStudents = new Set((applications.data || []).map((item) => item.student_id)).size;
    const totalStudents = students.count || 0;
    const placementRate = totalStudents
      ? Number(((100 * appliedStudents) / totalStudents).toFixed(1))
      : 0;

    res.json({
      stats: {
        totalStudents,
        totalAlumni: alumni.count || 0,
        activeJobs: activeJobs.count || 0,
        placementRate,
      },
      pendingAlumni: (pendingAlumni.data || []).map((person) => ({
        id: person.id,
        name: person.name,
        email: person.email,
        batch: person.batch,
        company: person.company,
        designation: person.designation,
        createdAt: person.created_at,
      })),
      pendingJobs: (pendingJobs.data || []).map((job) => ({
        id: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        createdAt: job.created_at,
        postedBy: job.poster?.name || null,
      })),
      reports: (reports.data || []).map((report) => ({
        id: report.id,
        reason: report.reason,
        createdAt: report.created_at,
        queryId: report.query?.id || report.query_id,
        queryTitle: report.query?.title || null,
        reportedBy: report.reporter?.name || null,
      })),
    });
  } catch (error) {
    next(error);
  }
});

const decisionSchema = z.object({ status: z.enum(['APPROVED', 'REJECTED']) });

router.patch('/alumni/:id', validate(decisionSchema), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .update({ status: req.body.status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('role', 'ALUMNI')
      .eq('status', 'PENDING')
      .select('id, name, email, status')
      .maybeSingle();

    throwIfError(error);
    if (!data) return res.status(404).json({ message: 'Pending alumni account not found' });
    res.json({ alumni: data });
  } catch (error) {
    next(error);
  }
});

router.patch('/jobs/:id', validate(decisionSchema), async (req, res, next) => {
  try {
    const { data: job, error } = await supabase
      .from('jobs')
      .update({
        status: req.body.status,
        reviewed_by: req.user.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.params.id)
      .eq('status', 'PENDING')
      .select('id, title, status, posted_by')
      .maybeSingle();

    throwIfError(error);
    if (!job) return res.status(404).json({ message: 'Pending job not found' });

    if (req.body.status === 'APPROVED') {
      const { data: students, error: studentsError } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'STUDENT')
        .eq('status', 'APPROVED');
      throwIfError(studentsError);

      if (students?.length) {
        const { error: broadcastError } = await supabase.from('notifications').insert(
          students.map((student) => ({
            user_id: student.id,
            type: 'NEW_JOB',
            message: `New opportunity: ${job.title}`,
            link: '/jobs',
          })),
        );
        throwIfError(broadcastError);
      }
    }

    const { error: reviewError } = await supabase.from('notifications').insert({
      user_id: job.posted_by,
      type: 'JOB_REVIEW',
      message: `Your job post "${job.title}" was ${req.body.status.toLowerCase()}`,
      link: '/jobs',
    });
    throwIfError(reviewError);

    res.json({ job });
  } catch (error) {
    next(error);
  }
});

router.patch(
  '/reports/:id',
  validate(z.object({ action: z.enum(['HIDE_QUERY', 'DISMISS']) })),
  async (req, res, next) => {
    try {
      const { data: report, error } = await supabase
        .from('reports')
        .update({ status: 'APPROVED' })
        .eq('id', req.params.id)
        .eq('status', 'PENDING')
        .select('id, query_id')
        .maybeSingle();

      throwIfError(error);
      if (!report) return res.status(404).json({ message: 'Pending report not found' });

      if (req.body.action === 'HIDE_QUERY' && report.query_id) {
        const { error: hideError } = await supabase
          .from('queries')
          .update({ is_hidden: true, updated_at: new Date().toISOString() })
          .eq('id', report.query_id);
        throwIfError(hideError);
      }

      res.json({ message: 'Report reviewed' });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  '/announcements',
  validate(z.object({
    title: z.string().trim().min(3).max(180),
    body: z.string().trim().min(5).max(5000),
  })),
  async (req, res, next) => {
    try {
      const { data: announcement, error } = await supabase
        .from('announcements')
        .insert({
          title: req.body.title,
          body: req.body.body,
          created_by: req.user.id,
        })
        .select('id, title, body, created_at')
        .single();

      throwIfError(error);

      const { data: students, error: studentsError } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'STUDENT')
        .eq('status', 'APPROVED');
      throwIfError(studentsError);

      if (students?.length) {
        const { error: notificationError } = await supabase.from('notifications').insert(
          students.map((student) => ({
            user_id: student.id,
            type: 'ANNOUNCEMENT',
            message: `Announcement: ${req.body.title}`,
            link: '/notifications',
          })),
        );
        throwIfError(notificationError);
      }

      res.status(201).json({
        announcement: {
          id: announcement.id,
          title: announcement.title,
          body: announcement.body,
          createdAt: announcement.created_at,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
