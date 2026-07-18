const express = require('express');
const { z } = require('zod');
const { supabase, throwIfError } = require('../config/db');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { mapJob } = require('../utils/mappers');

const router = express.Router();
const jobSchema = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().min(2).max(160),
  location: z.string().trim().min(2).max(160),
  description: z.string().trim().min(20).max(10000),
  applyUrl: z.url().optional().or(z.literal('')),
  deadline: z.iso.date().optional().or(z.literal('')),
});

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const company = String(req.query.company || '');
    const role = String(req.query.role || '');
    const location = String(req.query.location || '');

    let query = supabase
      .from('jobs')
      .select('id, title, company, location, description, apply_url, deadline, created_at, poster:users!posted_by(name)')
      .eq('status', 'APPROVED')
      .order('created_at', { ascending: false });

    if (company) query = query.ilike('company', `%${company}%`);
    if (role) query = query.ilike('title', `%${role}%`);
    if (location) query = query.ilike('location', `%${location}%`);

    const { data: jobs, error } = await query;
    throwIfError(error);

    const jobIds = (jobs || []).map((job) => job.id);
    let appliedIds = new Set();
    if (jobIds.length && req.user.role === 'STUDENT') {
      const { data: applications, error: applicationError } = await supabase
        .from('job_applications')
        .select('job_id')
        .eq('student_id', req.user.id)
        .in('job_id', jobIds);
      throwIfError(applicationError);
      appliedIds = new Set((applications || []).map((item) => item.job_id));
    }

    res.json({
      jobs: (jobs || []).map((job) => mapJob({ ...job, applied: appliedIds.has(job.id) })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/mine', authorize('ALUMNI'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('jobs')
      .select('id, title, company, location, status, created_at')
      .eq('posted_by', req.user.id)
      .order('created_at', { ascending: false });

    throwIfError(error);
    res.json({ jobs: (data || []).map(mapJob) });
  } catch (error) {
    next(error);
  }
});

router.post('/', authorize('ALUMNI'), validate(jobSchema), async (req, res, next) => {
  try {
    const { title, company, location, description, applyUrl, deadline } = req.body;
    const { data, error } = await supabase
      .from('jobs')
      .insert({
        title,
        company,
        location,
        description,
        apply_url: applyUrl || null,
        deadline: deadline || null,
        posted_by: req.user.id,
        status: 'PENDING',
      })
      .select('id, title, company, location, status, created_at')
      .single();

    throwIfError(error);
    res.status(201).json({ job: mapJob(data), message: 'Job submitted for admin approval' });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/apply', authorize('STUDENT'), async (req, res, next) => {
  try {
    const { data: job, error: jobError } = await supabase
      .from('jobs')
      .select('id')
      .eq('id', req.params.id)
      .eq('status', 'APPROVED')
      .maybeSingle();

    throwIfError(jobError);
    if (!job) return res.status(404).json({ message: 'Job not found' });

    const { data, error } = await supabase
      .from('job_applications')
      .insert({ job_id: job.id, student_id: req.user.id, status: 'APPLIED' })
      .select('id')
      .maybeSingle();

    if (error?.code === '23505') {
      return res.status(409).json({ message: 'Job not found or already applied' });
    }
    throwIfError(error);
    if (!data) return res.status(409).json({ message: 'Job not found or already applied' });

    res.status(201).json({ message: 'Application recorded successfully' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
