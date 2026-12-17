import React, { useEffect, useState } from 'react';
import {
  History,
  RotateCcw,
  Shield,
  UserPlus,
  Trash2,
  MailCheck,
  KeyRound,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
} from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import type { ActivityLogItem, AdminRole, AdminUserItem } from '../../types/cms';

interface Props {
  currentUser: {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    twoFactorEnabled: boolean;
  };
  securitySettings: {
    sessionTimeoutMinutes: number;
    maxFailedAttempts: number;
    lockoutMinutes: number;
  } | null;
  onRestored: () => void;
  onUserUpdated: (patch: Partial<{ twoFactorEnabled: boolean }>) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const ActivityAndUsersTab: React.FC<Props> = ({
  currentUser,
  securitySettings,
  onRestored,
  onUserUpdated,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'activity' | 'security'>('activity');
  const [loading, setLoading] = useState(true);

  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  // Security & RBAC
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [setupInfo, setSetupInfo] = useState<{
    smtpConfigured: boolean;
    uploadDir: string;
    databaseType: string;
    envChecklist: { key: string; configured: boolean; purpose: string }[];
  } | null>(null);
  const [policy, setPolicy] = useState(
    securitySettings || { sessionTimeoutMinutes: 60, maxFailedAttempts: 5, lockoutMinutes: 15 }
  );

  // Own password & 2FA
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [toggling2FA, setToggling2FA] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);

  // Create team user
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'editor' as AdminRole,
  });
  const [creatingUser, setCreatingUser] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const isSuperAdmin = currentUser.role === 'super_admin';

  useEffect(() => {
    if (securitySettings) setPolicy(securitySettings);
  }, [securitySettings]);

  const loadData = async () => {
    setLoading(true);
    try {
      const actRes = await adminFetch<{ logs: ActivityLogItem[] }>('/api/admin/activity');
      setLogs(actRes.logs);

      if (isSuperAdmin) {
        const [usrRes, setupRes] = await Promise.all([
          adminFetch<{ users: AdminUserItem[] }>('/api/admin/users'),
          adminFetch<any>('/api/admin/setup-info'),
        ]);
        setUsers(usrRes.users);
        setSetupInfo(setupRes);
      }
    } catch (err: any) {
      onNotify(err?.message || 'Failed loading audit logs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isSuperAdmin]);

  const handleRestore = async (id: string) => {
    setRestoringId(id);
    try {
      const res = await adminFetch<{ message: string }>(`/api/admin/activity/${id}/restore`, {
        method: 'POST',
      });
      setConfirmRestoreId(null);
      onNotify(res.message || 'Previous version restored.', 'success');
      await loadData();
      onRestored();
    } catch (err: any) {
      onNotify(err?.message || 'Restore failed.', 'error');
    } finally {
      setRestoringId(null);
    }
  };

  const handleToggle2FA = async () => {
    setToggling2FA(true);
    try {
      const res = await adminFetch<{ twoFactorEnabled: boolean }>('/api/admin/me/2fa', {
        method: 'POST',
        body: JSON.stringify({ enabled: !currentUser.twoFactorEnabled }),
      });
      onUserUpdated({ twoFactorEnabled: res.twoFactorEnabled });
      onNotify(
        res.twoFactorEnabled ? '6-Digit Email 2FA enabled.' : 'Email 2FA disabled.',
        'success'
      );
    } catch (err: any) {
      onNotify(err?.message || 'Unable to change 2FA setting.', 'error');
    } finally {
      setToggling2FA(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      await adminFetch('/api/admin/me/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('Password updated securely.', 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Failed updating password.', 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      await adminFetch('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      setNewUser({ name: '', email: '', password: '', role: 'editor' });
      onNotify('Admin account created.', 'success');
      await loadData();
    } catch (err: any) {
      onNotify(err?.message || 'Failed creating user.', 'error');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUser = async (u: AdminUserItem, patch: Partial<AdminUserItem>) => {
    try {
      await adminFetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      onNotify(`Updated permissions for ${u.email}.`, 'success');
      await loadData();
    } catch (err: any) {
      onNotify(err?.message || 'Failed updating user.', 'error');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await adminFetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      setConfirmDeleteUserId(null);
      onNotify('Admin user deleted.', 'success');
      await loadData();
    } catch (err: any) {
      onNotify(err?.message || 'Failed deleting user.', 'error');
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/config/security_settings', {
        method: 'PUT',
        body: JSON.stringify(policy),
      });
      onNotify('Security & session timeout policy saved.', 'success');
      onRestored();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving policy.', 'error');
    }
  };

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    try {
      const res = await adminFetch<{ sent: boolean; message: string }>('/api/admin/security/test-smtp', {
        method: 'POST',
        body: JSON.stringify({ email: currentUser.email }),
      });
      onNotify(res.message || 'SMTP test email delivered!', 'success');
    } catch (err: any) {
      onNotify(err?.message || 'SMTP delivery check failed.', 'error');
    } finally {
      setTestingSmtp(false);
    }
  };

  const filteredLogs = logs.filter((l) => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.summary.toLowerCase().includes(q) ||
      l.userEmail.toLowerCase().includes(q) ||
      l.entityType.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('activity')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
            subTab === 'activity'
              ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Activity Log & Undo Restore</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('security')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
            subTab === 'security'
              ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Security, Users & Setup Guide</span>
        </button>
      </div>

      {subTab === 'activity' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search changes by admin email or item..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs"
              />
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isSuperAdmin
                ? 'Super Admins can roll back any logged edit or publish snapshot.'
                : 'Audit history of all workspace modifications.'}
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl border border-slate-200 dark:border-slate-800 skeleton-shimmer bg-slate-100 dark:bg-slate-900" />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
              No matching activity records found.
            </div>
          ) : (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.map((log) => {
                const expanded = expandedLogId === log.id;
                return (
                  <div key={log.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#0a2463] dark:text-white">{log.summary}</span>
                          {log.restoredAt && (
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                              · Restored {new Date(log.restoredAt).toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {log.userEmail} ({log.userRole}) · {log.action} · {log.entityType} ·{' '}
                          {new Date(log.createdAt).toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {log.hasSnapshot && (
                          <button
                            type="button"
                            onClick={() => setExpandedLogId(expanded ? null : log.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            <span>Snapshot</span>
                          </button>
                        )}
                        {isSuperAdmin && log.hasSnapshot && (
                          confirmRestoreId === log.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={restoringId === log.id}
                                onClick={() => handleRestore(log.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 text-white text-[11px] font-semibold"
                              >
                                {restoringId === log.id && <Loader2 className="w-3 h-3 animate-spin" />}
                                <span>Confirm Restore</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreId(null)}
                                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRestoreId(log.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-[11px] font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Restore</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {expanded && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-[11px] font-semibold mb-1 text-slate-500">Previous Version</div>
                          <pre className="text-[11px] font-mono overflow-x-auto whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300">
                            {log.previousSnapshot || '—'}
                          </pre>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-[11px] font-semibold mb-1 text-slate-500">Updated Version</div>
                          <pre className="text-[11px] font-mono overflow-x-auto whitespace-pre-wrap break-all text-slate-700 dark:text-slate-300">
                            {log.newSnapshot || '—'}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Security, Users & Setup */
        <div className="space-y-6">
          {/* Own Account Security */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white flex items-center gap-2">
                    <MailCheck className="w-4 h-4 text-[#d4af37]" />
                    <span>6-Digit Email 2FA Protection</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Require a one-time 6-digit verification code emailed to {currentUser.email} on every sign-in.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={toggling2FA}
                  onClick={handleToggle2FA}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 ${
                    currentUser.twoFactorEnabled
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#0a2463] text-white'
                  }`}
                >
                  {toggling2FA
                    ? 'Updating...'
                    : currentUser.twoFactorEnabled
                      ? '2FA Enabled (Disable)'
                      : 'Enable Email 2FA'}
                </button>
              </div>
              {isSuperAdmin && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    SMTP Status:{' '}
                    <strong className={setupInfo?.smtpConfigured ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-600'}>
                      {setupInfo?.smtpConfigured ? 'Configured' : 'Not configured yet'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    disabled={testingSmtp}
                    onClick={handleTestSmtp}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    {testingSmtp ? 'Sending...' : 'Send Test Email'}
                  </button>
                </div>
              )}
            </div>

            <form
              onSubmit={handleChangePassword}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3"
            >
              <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#d4af37]" />
                <span>Update Your Password</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (10+ chars, upper+lower+number)"
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={changingPwd}
                  className="px-4 py-2 rounded-lg bg-[#0a2463] text-white text-xs font-semibold"
                >
                  {changingPwd ? 'Updating...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>

          {/* Super Admin Sections */}
          {isSuperAdmin && (
            <>
              {/* Team & RBAC */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                    Admin Accounts & Role-Based Permissions (RBAC)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Super Admins control users, security, theme tokens, and logo/hero media. Editors manage website content, gallery, services, and reviews.
                  </p>
                </div>

                <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newUser.name}
                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    placeholder="Full name"
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    type="email"
                    required
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="Email address"
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    type="password"
                    required
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Strong password"
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <select
                    value={newUser.role}
                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value as AdminRole })}
                    className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <option value="editor">Editor (Content Only)</option>
                    <option value="super_admin">Super Admin (Full Control)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] text-white text-xs font-semibold"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#d4af37]" />
                    <span>Add Admin</span>
                  </button>
                </form>

                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">User</th>
                        <th className="py-2.5 px-3 font-semibold">Role</th>
                        <th className="py-2.5 px-3 font-semibold">2FA</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold">Last Login</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {users.map((u) => {
                        const isSelf = u.id === currentUser.id;
                        return (
                          <tr key={u.id}>
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-[#0a2463] dark:text-white">{u.name}</div>
                              <div className="text-[11px] text-slate-500">{u.email}</div>
                            </td>
                            <td className="py-2.5 px-3">
                              <select
                                disabled={isSelf}
                                value={u.role}
                                onChange={(e) => handleToggleUser(u, { role: e.target.value as AdminRole })}
                                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs disabled:opacity-60"
                              >
                                <option value="editor">Editor</option>
                                <option value="super_admin">Super Admin</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-3 text-[11px]">
                              {u.twoFactorEnabled ? 'Email OTP On' : 'Off'}
                            </td>
                            <td className="py-2.5 px-3">
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => handleToggleUser(u, { isActive: !u.isActive })}
                                className={`text-xs font-semibold ${
                                  u.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600'
                                } disabled:opacity-60`}
                              >
                                {u.isActive ? 'Active' : 'Suspended'}
                              </button>
                            </td>
                            <td className="py-2.5 px-3 tabular-nums text-[11px] text-slate-500">
                              {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {!isSelf && (
                                confirmDeleteUserId === u.id ? (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u.id)}
                                    className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold"
                                  >
                                    Confirm
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteUserId(u.id)}
                                    className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Session & Lockout Policy + Env Vars & Setup Instructions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSavePolicy}
                  className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
                >
                  <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                    Session Timeout & Brute-Force Lockout
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Idle Session Timeout (minutes)</label>
                      <input
                        type="number"
                        min={5}
                        max={480}
                        value={policy.sessionTimeoutMinutes}
                        onChange={(e) => setPolicy({ ...policy, sessionTimeoutMinutes: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Max Failed Login Attempts Before Lockout</label>
                      <input
                        type="number"
                        min={3}
                        max={15}
                        value={policy.maxFailedAttempts}
                        onChange={(e) => setPolicy({ ...policy, maxFailedAttempts: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Lockout Duration (minutes)</label>
                      <input
                        type="number"
                        min={5}
                        max={120}
                        value={policy.lockoutMinutes}
                        onChange={(e) => setPolicy({ ...policy, lockoutMinutes: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#0a2463] text-white text-xs font-semibold"
                  >
                    Save Security Policy
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#d4af37]" />
                      <span>Database, Environment Variables & Deployment Guide</span>
                    </h3>
                  </div>
                  {setupInfo && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-3">
                      <p>
                        Database Engine: <strong>{setupInfo.databaseType}</strong> · Local Upload Folder:{' '}
                        <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">/{setupInfo.uploadDir}</code>
                      </p>
                      <div className="border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                        {setupInfo.envChecklist.map((item) => (
                          <div key={item.key} className="px-3 py-2 flex items-center justify-between gap-3">
                            <div>
                              <span className="font-mono font-semibold text-[#0a2463] dark:text-white">{item.key}</span>
                              <div className="text-[11px] text-slate-500">{item.purpose}</div>
                            </div>
                            {item.configured ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Ready</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                                <AlertCircle className="w-3.5 h-3.5" />
                                <span>Optional / Unset</span>
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
