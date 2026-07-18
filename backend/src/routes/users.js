const path = require('path');
const express = require('express');
const multer = require('multer');
const { z } = require('zod');
const { supabase, throwIfError } = require('../config/db');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { mapUser } = require('../utils/mappers');

const router = express.Router();
const upload = multer({
  dest: path.join(__dirname, '../../uploads'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    cb(allowed.includes(file.mimetype) ? null : new Error('Resume must be PDF, DOC, or DOCX'), allowed.includes(file.mimetype));
  },
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  branch: z.string().trim().max(120).optional().nullable(),
  graduationYear: z.coerce.number().int().min(1990).max(2100).optional().nullable(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  batch: z.coerce.number().int().min(1950).max(2100).optional().nullable(),
  company: z.string().trim().max(160).optional().nullable(),
  designation: z.string().trim().max(160).optional().nullable(),
  linkedinUrl: z.url().optional().nullable().or(z.literal('')),
});

router.use(authenticate);

router.patch('/me', validate(profileSchema), async (req, res, next) => {
  try {
    const value = req.body;
    const { data, error } = await supabase
      .from('users')
      .update({
        name: value.name,
        branch: value.branch || null,
        graduation_year: value.graduationYear || null,
        skills: value.skills || [],
        batch: value.batch || null,
        company: value.company || null,
        designation: value.designation || null,
        linkedin_url: value.linkedinUrl || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', req.user.id)
      .select('*')
      .single();

    throwIfError(error);
    res.json({ user: mapUser(data) });
  } catch (error) {
    next(error);
  }
});

router.post('/me/resume', authorize('STUDENT'), upload.single('resume'), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: 'Resume file is required' });
  try {
    const resumeUrl = `/uploads/${req.file.filename}`;
    const { error } = await supabase
      .from('users')
      .update({ resume_url: resumeUrl, updated_at: new Date().toISOString() })
      .eq('id', req.user.id);

    throwIfError(error);
    res.json({ resumeUrl });
  } catch (error) {
    next(error);
  }
});

router.get('/alumni', authorize('STUDENT'), async (req, res, next) => {
  try {
    const [{ data: alumni, error: alumniError }, { data: connections, error: connectionError }] = await Promise.all([
      supabase
        .from('users')
        .select('id, name, batch, company, designation, linkedin_url')
        .eq('role', 'ALUMNI')
        .eq('status', 'APPROVED')
        .order('name'),
      supabase
        .from('connections')
        .select('id, alumni_id, status')
        .eq('student_id', req.user.id),
    ]);

    throwIfError(alumniError);
    throwIfError(connectionError);

    const byAlumni = new Map((connections || []).map((item) => [item.alumni_id, item]));
    res.json({
      alumni: (alumni || []).map((person) => {
        const connection = byAlumni.get(person.id);
        return {
          id: person.id,
          name: person.name,
          batch: person.batch,
          company: person.company,
          designation: person.designation,
          linkedinUrl: person.linkedin_url,
          connectionId: connection?.id || null,
          connectionStatus: connection?.status || null,
        };
      }),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
