import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  KeyRound,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { adminFetch, setAdminToken } from '../../lib/adminApi';
import type { AdminRole } from '../../types/cms';

export interface LoggedInAdminState {
  user: {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    twoFactorEnabled: boolean;
  };
  idleTimeoutMinutes: number;
  smtpConfigured: boolean;
}

interface Props {
  onSuccess: (state: LoggedInAdminState) => void;
  onBackToSite: () => void;
}

export const AdminAuthScreen: React.FC<Props> = ({ onSuccess, onBackToSite }) => {
  const [checking, setChecking] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // 2FA challenge state
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState('');
  const [deliveryNotice, setDeliveryNotice] = useState('');
  const [otpCode, setOtpCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/bootstrap-status')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setNeedsBootstrap(Boolean(data.needsBootstrap));
        setSmtpConfigured(Boolean(data.smtpConfigured));
      })
      .catch(() => {
        if (active) setError('Unable to reach server authentication service.');
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await adminFetch<any>('/api/admin/bootstrap', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setAdminToken(res.token);
      onSuccess({
        user: res.user,
        idleTimeoutMinutes: res.idleTimeoutMinutes,
        smtpConfigured,
      });
    } catch (err: any) {
      setError(err?.message || 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await adminFetch<any>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (res.requires2FA) {
        setChallengeId(res.challengeId);
        setEmailHint(res.emailHint || email);
        setDeliveryNotice(res.delivery?.message || 'Enter the 6-digit verification code.');
        return;
      }

      setAdminToken(res.token);
      onSuccess({
        user: res.user,
        idleTimeoutMinutes: res.idleTimeoutMinutes,
        smtpConfigured,
      });
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await adminFetch<any>('/api/admin/verify-2fa', {
        method: 'POST',
        body: JSON.stringify({ challengeId, code: otpCode }),
      });
      setAdminToken(res.token);
      onSuccess({
        user: res.user,
        idleTimeoutMinutes: res.idleTimeoutMinutes,
        smtpConfigured,
      });
    } catch (err: any) {
      setError(err?.message || 'Invalid verification code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!challengeId) return;
    setError('');
    try {
      const res = await adminFetch<any>('/api/admin/resend-2fa', {
        method: 'POST',
        body: JSON.stringify({ challengeId }),
      });
      setChallengeId(res.challengeId);
      setDeliveryNotice(res.delivery?.message || 'A fresh 6-digit code was sent.');
    } catch (err: any) {
      setError(err?.message || 'Failed to resend verification code.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex flex-col justify-center items-center px-4 py-10 text-[#0a2463] dark:text-white">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0a2463] dark:hover:text-[#d4af37] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Triveni Groups Website</span>
        </button>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3.5 pb-6 mb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="w-11 h-11 rounded-xl bg-[#0a2463] text-[#d4af37] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-heading font-bold text-lg text-[#0a2463] dark:text-white leading-tight">
                {needsBootstrap
                  ? 'Initialize Super Admin'
                  : challengeId
                  ? 'Two-Factor Verification'
                  : 'Triveni CMS Admin Login'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {needsBootstrap
                  ? 'Create the primary Super Admin account to unlock the CMS'
                  : 'Triveni Groups × Triveni Overseas Management'}
              </p>
            </div>
          </div>

          {checking ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#0a2463] dark:text-[#d4af37]" />
              <span className="text-xs font-medium">Verifying portal status...</span>
            </div>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {needsBootstrap ? (
                <form onSubmit={handleBootstrap} className="space-y-4">
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs leading-relaxed">
                    First-run setup: this claim form permanently locks once the first Super Admin account is created.
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5" htmlFor="boot-name">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="boot-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Satayam Master"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5" htmlFor="boot-email">
                      Admin Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="boot-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@trivenigroups.in"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5" htmlFor="boot-password">
                      Strong Password (min 8 chars, upper/lower/number)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="boot-password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-[#d4af37]" />}
                    <span>Create Super Admin & Enter CMS</span>
                  </button>
                </form>
              ) : challengeId ? (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                    <p className="font-semibold text-[#0a2463] dark:text-[#d4af37] mb-1">
                      Verification sent for {emailHint}
                    </p>
                    <p>{deliveryNotice}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5" htmlFor="otp-input">
                      6-Digit Email Code
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="otp-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center font-mono text-lg tracking-[0.4em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || otpCode.length !== 6}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-[#d4af37]" />}
                    <span>Verify & Sign In</span>
                  </button>

                  <div className="flex items-center justify-between pt-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setChallengeId(null);
                        setOtpCode('');
                        setError('');
                      }}
                      className="text-slate-600 dark:text-slate-400 hover:underline"
                    >
                      Use different account
                    </button>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      className="inline-flex items-center gap-1 font-semibold text-[#0a2463] dark:text-[#d4af37] hover:underline"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Resend code</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" htmlFor="login-email">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@trivenigroups.in"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5" htmlFor="login-password">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        id="login-password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#d4af37]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4 text-[#d4af37]" />}
                    <span>Sign In to Admin Panel</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
