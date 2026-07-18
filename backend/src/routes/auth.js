const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { supabase, throwIfError } = require('../config/db');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { mapUser } = require('../utils/mappers');

const router = express.Router();

const signupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8).max(72),
  role: z.enum(['STUDENT', 'ALUMNI']),
  branch: z.string().trim().max(120).optional(),
  graduationYear: z.coerce.number().int().min(1990).max(2100).optional(),
  batch: z.coerce.number().int().min(1950).max(2100).optional(),
  company: z.string().trim().max(160).optional(),
  designation: z.string().trim().max(160).optional(),
  linkedinUrl: z.url().optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

router.post('/signup', validate(signupSchema), async (req, res, next) => {
  try {
    const {
      name, email, password, role, branch, graduationYear,
      batch, company, designation, linkedinUrl,
    } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);
    const status = role === 'ALUMNI' ? 'PENDING' : 'APPROVED';

    const { data, error } = await supabase
      .from('users')
      .insert({
        name,
        email,
        password_hash: passwordHash,
        role,
        status,
        branch: branch || null,
        graduation_year: graduationYear || null,
        batch: batch || null,
        company: company || null,
        designation: designation || null,
        linkedin_url: linkedinUrl || null,
        skills: [],
      })
      .select('id, name, email, role, status')
      .single();

    if (error?.code === '23505') {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    throwIfError(error);

    if (status === 'PENDING') {
      return res.status(201).json({
        user: data,
        message: 'Your alumni account is awaiting Placement Officer approval.',
      });
    }

    return res.status(201).json({ user: data, token: signToken(data) });
  } catch (error) {
    next(error);
  }
});

router.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('id, name, email, password_hash, role, status')
      .eq('email', req.body.email)
      .maybeSingle();

    throwIfError(error);

    const validPassword = user && await bcrypt.compare(req.body.password, user.password_hash);
    if (!validPassword) return res.status(401).json({ message: 'Invalid email or password' });
    if (user.status === 'PENDING') {
      return res.status(403).json({ message: 'Your account is awaiting admin approval' });
    }
    if (user.status === 'REJECTED') {
      return res.status(403).json({ message: 'Your account request was rejected' });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    };
    return res.json({ user: safeUser, token: signToken(safeUser) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.user.id)
      .single();

    throwIfError(error);
    res.json({ user: mapUser(data) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
