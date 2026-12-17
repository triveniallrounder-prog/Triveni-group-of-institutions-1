import express from 'express';
import rateLimit from 'express-rate-limit';
import { db, getSiteBundle, newId } from '../db.ts';
import { isValidEmail, sanitizePlainText } from '../security.ts';
import { verifySessionTokenFromRequest } from './auth.ts';

export const publicRouter = express.Router();

const publicSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please try again in a few minutes.' },
});

publicRouter.get('/site', (req, res) => {
  const wantsPreview = req.query.preview === '1';
  if (wantsPreview) {
    const admin = verifySessionTokenFromRequest(req);
    if (!admin) {
      res.status(401).json({ error: 'Admin sign-in required to preview unpublished drafts.' });
      return;
    }
    res.json(getSiteBundle('preview'));
    return;
  }
  res.json(getSiteBundle('published'));
});

publicRouter.post('/enquiries', publicSubmitLimiter, (req, res) => {
  const siteScope = req.body?.siteScope === 'overseas' ? 'overseas' : 'main';
  const name = sanitizePlainText(req.body?.name, 120);
  const phone = sanitizePlainText(req.body?.phone, 40);
  const email = sanitizePlainText(req.body?.email, 160);
  const service = sanitizePlainText(req.body?.service, 160);
  const message = sanitizePlainText(req.body?.message, 2500);

  if (!name || name.length < 2) {
    res.status(400).json({ error: 'Full name is required.' });
    return;
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) {
    res.status(400).json({ error: 'Enter a valid 10-digit mobile number.' });
    return;
  }
  if (email && email !== 'Not Provided' && !isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (!service) {
    res.status(400).json({ error: 'Please select a service.' });
    return;
  }

  const id = newId('enq');
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO contact_enquiries (id, site_scope, name, phone, email, service, message, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'New', ?)`
  ).run(id, siteScope, name, phone, email || 'Not Provided', service, message || 'No specific notes provided.', now);

  res.status(201).json({ ok: true, id });
});

publicRouter.post('/reviews', publicSubmitLimiter, (req, res) => {
  const siteScope = req.body?.siteScope === 'overseas' ? 'overseas' : 'main';
  const authorName = sanitizePlainText(req.body?.authorName, 100);
  const authorLocation = sanitizePlainText(req.body?.authorLocation, 100);
  const authorRole = sanitizePlainText(req.body?.authorRole, 100);
  const service = sanitizePlainText(req.body?.service, 120) || 'General Advisory';
  const rating = Number(req.body?.rating);
  const comment = sanitizePlainText(req.body?.comment, 1200);

  if (!authorName || authorName.length < 2) {
    res.status(400).json({ error: 'Please enter your name.' });
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Please choose a rating between 1 and 5 stars.' });
    return;
  }
  if (!comment || comment.length < 8) {
    res.status(400).json({ error: 'Please write a short review (at least 8 characters).' });
    return;
  }

  const id = newId('rev');
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO reviews_testimonials (id, site_scope, author_name, author_location, author_role, service, rating, comment, admin_reply, status, is_manual, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', 'pending', 0, ?, ?)`
  ).run(id, siteScope, authorName, authorLocation, authorRole || 'Client / Student', service, rating, comment, now, now);

  res.status(201).json({
    ok: true,
    id,
    message: 'Thank you! Your review has been submitted and will appear once approved by our team.',
  });
});
