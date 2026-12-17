import express from 'express';
import rateLimit from 'express-rate-limit';
import type { Request, Response, NextFunction } from 'express';
import { db, getConfigEntry, newId } from '../db.ts';
import { logActivity } from '../audit.ts';
import { isSmtpConfigured, sendTwoFactorCodeEmail } from '../email.ts';
import {
  extractBearerToken,
  generateSessionToken,
  generateSixDigitCode,
  hashPassword,
  hashToken,
  isStrongPassword,
  isValidEmail,
  requireCsrfHeader,
  sanitizePlainText,
  verifyPassword,
} from '../security.ts';
import type { AdminRole } from '../../src/types/cms.ts';

export const authRouter = express.Router();

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait 15 minutes and try again.' },
});

function getSecurityConfig() {
  const cfg = getConfigEntry<{
    sessionTimeoutMinutes?: number;
    maxFailedAttempts?: number;
    lockoutMinutes?: number;
  }>('security_settings', 'preview');
  return {
    sessionTimeoutMinutes: Number(cfg?.sessionTimeoutMinutes || process.env.SESSION_TIMEOUT_MINUTES || 60),
    maxFailedAttempts: Number(cfg?.maxFailedAttempts || 5),
    lockoutMinutes: Number(cfg?.lockoutMinutes || 15),
  };
}

export function verifySessionTokenFromRequest(req: Request) {
  const rawToken = extractBearerToken(req);
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.id as session_id, s.expires_at, s.last_active_at,
              u.id as user_id, u.name, u.email, u.role, u.two_factor_enabled, u.is_active
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as any;

  if (!row || !row.is_active) return null;

  const nowMs = Date.now();
  const expiresMs = new Date(row.expires_at).getTime();
  const lastActiveMs = new Date(row.last_active_at).getTime();
  const { sessionTimeoutMinutes } = getSecurityConfig();
  const idleLimitMs = sessionTimeoutMinutes * 60 * 1000;

  if (nowMs > expiresMs || nowMs - lastActiveMs > idleLimitMs) {
    db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(row.session_id);
    return null;
  }

  db.prepare('UPDATE admin_sessions SET last_active_at = ? WHERE id = ?').run(
    new Date(nowMs).toISOString(),
    row.session_id
  );

  return {
    id: row.user_id as string,
    name: row.name as string,
    email: row.email as string,
    role: row.role as AdminRole,
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    sessionId: row.session_id as string,
    sessionExpiresAt: row.expires_at as string,
    idleTimeoutMinutes: sessionTimeoutMinutes,
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const admin = verifySessionTokenFromRequest(req);
  if (!admin) {
    res.status(401).json({ error: 'Your admin session has expired or is invalid. Please sign in again.' });
    return;
  }
  req.adminUser = admin;
  next();
}

function createSessionForUser(user: any, req: Request) {
  const rawToken = generateSessionToken();
  const tokenHash = hashToken(rawToken);
  const sessionId = newId('sess');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 12 * 60 * 60 * 1000); // 12h absolute max; idle timeout enforced separately

  db.prepare(
    `INSERT INTO admin_sessions (id, user_id, token_hash, expires_at, last_active_at, ip_address, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    sessionId,
    user.id,
    tokenHash,
    expiresAt.toISOString(),
    now.toISOString(),
    req.ip || '',
    sanitizePlainText(req.headers['user-agent'] || '', 240),
    now.toISOString()
  );

  db.prepare('UPDATE admin_users SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?').run(
    now.toISOString(),
    user.id
  );

  return { rawToken, expiresAt: expiresAt.toISOString() };
}

authRouter.get('/bootstrap-status', (_req, res) => {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number };
  res.json({
    needsBootstrap: row.cnt === 0,
    smtpConfigured: isSmtpConfigured(),
  });
});

authRouter.post('/bootstrap', authRateLimiter, requireCsrfHeader, async (req, res) => {
  try {
    const row = db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number };
    if (row.cnt > 0) {
      res.status(403).json({ error: 'Initial Super Admin account has already been claimed.' });
      return;
    }

    const name = sanitizePlainText(req.body?.name, 100);
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const pwdIssue = isStrongPassword(password);
    if (pwdIssue) {
      res.status(400).json({ error: pwdIssue });
      return;
    }

    const passwordHash = await hashPassword(password);
    const userId = newId('usr');
    const now = new Date().toISOString();

    const insertTx = db.transaction(() => {
      const checkAgain = db.prepare('SELECT COUNT(*) as cnt FROM admin_users').get() as { cnt: number };
      if (checkAgain.cnt > 0) {
        throw new Error('ALREADY_CLAIMED');
      }
      db.prepare(
        `INSERT INTO admin_users (id, name, email, password_hash, role, two_factor_enabled, is_active, failed_attempts, locked_until, last_login_at, created_at)
         VALUES (?, ?, ?, ?, 'super_admin', 0, 1, 0, NULL, ?, ?)`
      ).run(userId, name, email, passwordHash, now, now);
    });

    insertTx();

    const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(userId) as any;
    const { rawToken, expiresAt } = createSessionForUser(user, req);
    const { sessionTimeoutMinutes } = getSecurityConfig();

    logActivity({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: 'login',
      entityType: 'admin_users',
      entityId: user.id,
      summary: `Initial Super Admin account claimed by ${user.email}`,
    });

    res.status(201).json({
      token: rawToken,
      expiresAt,
      idleTimeoutMinutes: sessionTimeoutMinutes,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: Boolean(user.two_factor_enabled),
      },
    });
  } catch (err: any) {
    if (err?.message === 'ALREADY_CLAIMED') {
      res.status(403).json({ error: 'Initial Super Admin account has already been claimed.' });
      return;
    }
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Unable to initialize Super Admin account.' });
  }
});

authRouter.post('/login', authRateLimiter, requireCsrfHeader, async (req, res) => {
  try {
    const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const user = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(email) as any;
    if (!user || !user.is_active) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const { maxFailedAttempts, lockoutMinutes, sessionTimeoutMinutes } = getSecurityConfig();

    if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
      const minsLeft = Math.ceil((new Date(user.locked_until).getTime() - Date.now()) / 60000);
      res.status(429).json({
        error: `Account temporarily locked due to repeated failed attempts. Try again in ${minsLeft} minute(s).`,
      });
      return;
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      const nextFails = Number(user.failed_attempts || 0) + 1;
      const shouldLock = nextFails >= maxFailedAttempts;
      const lockUntil = shouldLock ? new Date(Date.now() + lockoutMinutes * 60 * 1000).toISOString() : null;
      db.prepare('UPDATE admin_users SET failed_attempts = ?, locked_until = ? WHERE id = ?').run(
        shouldLock ? 0 : nextFails,
        lockUntil,
        user.id
      );

      logActivity({
        userId: user.id,
        userEmail: user.email,
        userRole: user.role,
        action: 'security',
        entityType: 'auth',
        entityId: user.id,
        summary: shouldLock
          ? `Account locked for ${lockoutMinutes}m after ${maxFailedAttempts} failed login attempts`
          : `Failed login attempt (${nextFails}/${maxFailedAttempts})`,
      });

      res.status(shouldLock ? 429 : 401).json({
        error: shouldLock
          ? `Too many failed attempts. Account locked for ${lockoutMinutes} minutes.`
          : 'Invalid email or password.',
      });
      return;
    }

    if (user.two_factor_enabled) {
      const code = generateSixDigitCode();
      const codeHash = await hashPassword(code);
      const challengeId = newId('otp');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();

      db.prepare('DELETE FROM otp_codes WHERE user_id = ? AND used_at IS NULL').run(user.id);
      db.prepare(
        `INSERT INTO otp_codes (id, user_id, code_hash, expires_at, attempts, used_at, created_at)
         VALUES (?, ?, ?, ?, 0, NULL, ?)`
      ).run(challengeId, user.id, codeHash, expiresAt, now.toISOString());

      const delivery = await sendTwoFactorCodeEmail(user.email, code, user.name);
      res.json({
        requires2FA: true,
        challengeId,
        emailHint: user.email.replace(/(^.).*(@.*$)/, '$1***$2'),
        delivery,
      });
      return;
    }

    const { rawToken, expiresAt } = createSessionForUser(user, req);
    logActivity({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: 'login',
      entityType: 'auth',
      entityId: user.id,
      summary: `Signed in successfully (${user.role})`,
    });

    res.json({
      requires2FA: false,
      token: rawToken,
      expiresAt,
      idleTimeoutMinutes: sessionTimeoutMinutes,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: Boolean(user.two_factor_enabled),
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication failed. Please try again.' });
  }
});

authRouter.post('/verify-2fa', authRateLimiter, requireCsrfHeader, async (req, res) => {
  try {
    const challengeId = sanitizePlainText(req.body?.challengeId, 64);
    const code = sanitizePlainText(req.body?.code, 12).replace(/\s+/g, '');

    if (!challengeId || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Enter the 6-digit verification code.' });
      return;
    }

    const otpRow = db.prepare('SELECT * FROM otp_codes WHERE id = ?').get(challengeId) as any;
    if (!otpRow || otpRow.used_at) {
      res.status(400).json({ error: 'Verification challenge expired or already used.' });
      return;
    }
    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Verification code has expired. Please request a new code.' });
      return;
    }
    if (otpRow.attempts >= 5) {
      res.status(429).json({ error: 'Too many invalid 2FA attempts. Please sign in again.' });
      return;
    }

    const valid = await verifyPassword(code, otpRow.code_hash);
    if (!valid) {
      db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(challengeId);
      res.status(401).json({ error: 'Invalid 6-digit code.' });
      return;
    }

    db.prepare('UPDATE otp_codes SET used_at = ? WHERE id = ?').run(new Date().toISOString(), challengeId);
    const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(otpRow.user_id) as any;
    if (!user || !user.is_active) {
      res.status(403).json({ error: 'Account is disabled.' });
      return;
    }

    const { rawToken, expiresAt } = createSessionForUser(user, req);
    const { sessionTimeoutMinutes } = getSecurityConfig();

    logActivity({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: 'login',
      entityType: 'auth',
      entityId: user.id,
      summary: `Signed in with 2FA email verification (${user.role})`,
    });

    res.json({
      token: rawToken,
      expiresAt,
      idleTimeoutMinutes: sessionTimeoutMinutes,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        twoFactorEnabled: Boolean(user.two_factor_enabled),
      },
    });
  } catch (err) {
    console.error('2FA verify error:', err);
    res.status(500).json({ error: 'Verification failed.' });
  }
});

authRouter.post('/resend-2fa', authRateLimiter, requireCsrfHeader, async (req, res) => {
  try {
    const oldChallengeId = sanitizePlainText(req.body?.challengeId, 64);
    const existing = db.prepare('SELECT * FROM otp_codes WHERE id = ?').get(oldChallengeId) as any;
    if (!existing) {
      res.status(400).json({ error: 'Session challenge not found. Please sign in again.' });
      return;
    }
    const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(existing.user_id) as any;
    if (!user || !user.is_active) {
      res.status(403).json({ error: 'Account unavailable.' });
      return;
    }

    const code = generateSixDigitCode();
    const codeHash = await hashPassword(code);
    const challengeId = newId('otp');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();

    db.prepare('DELETE FROM otp_codes WHERE user_id = ? AND used_at IS NULL').run(user.id);
    db.prepare(
      `INSERT INTO otp_codes (id, user_id, code_hash, expires_at, attempts, used_at, created_at)
       VALUES (?, ?, ?, ?, 0, NULL, ?)`
    ).run(challengeId, user.id, codeHash, expiresAt, now.toISOString());

    const delivery = await sendTwoFactorCodeEmail(user.email, code, user.name);
    res.json({ challengeId, delivery });
  } catch (err) {
    console.error('Resend 2FA error:', err);
    res.status(500).json({ error: 'Could not resend verification code.' });
  }
});

authRouter.post('/logout', requireAuth, requireCsrfHeader, (req, res) => {
  db.prepare('DELETE FROM admin_sessions WHERE id = ?').run(req.adminUser!.sessionId);
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.adminUser!.id,
      name: req.adminUser!.name,
      email: req.adminUser!.email,
      role: req.adminUser!.role,
      twoFactorEnabled: req.adminUser!.twoFactorEnabled,
    },
    idleTimeoutMinutes: req.adminUser!.idleTimeoutMinutes,
    smtpConfigured: isSmtpConfigured(),
  });
});

authRouter.post('/me/2fa', requireAuth, requireCsrfHeader, (req, res) => {
  const enabled = Boolean(req.body?.enabled);
  if (enabled && !isSmtpConfigured()) {
    res.status(400).json({
      error: 'Configure SMTP email settings (SMTP_HOST, SMTP_USER, SMTP_PASS) in Secrets before enabling Email 2FA so you do not get locked out.',
    });
    return;
  }
  db.prepare('UPDATE admin_users SET two_factor_enabled = ? WHERE id = ?').run(
    enabled ? 1 : 0,
    req.adminUser!.id
  );
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'security',
    entityType: 'admin_users',
    entityId: req.adminUser!.id,
    summary: `${enabled ? 'Enabled' : 'Disabled'} 6-digit Email 2FA`,
  });
  res.json({ twoFactorEnabled: enabled });
});

authRouter.post('/me/password', requireAuth, requireCsrfHeader, async (req, res) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(req.adminUser!.id) as any;
  if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const pwdIssue = isStrongPassword(newPassword);
  if (pwdIssue) {
    res.status(400).json({ error: pwdIssue });
    return;
  }

  const nextHash = await hashPassword(newPassword);
  db.prepare('UPDATE admin_users SET password_hash = ? WHERE id = ?').run(nextHash, req.adminUser!.id);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'security',
    entityType: 'admin_users',
    entityId: req.adminUser!.id,
    summary: 'Updated account password',
  });
  res.json({ ok: true });
});
