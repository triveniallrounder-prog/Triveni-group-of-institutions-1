import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  FileText,
  Image as ImageIcon,
  Images,
  Briefcase,
  MessageSquare,
  Palette,
  Shield,
  LogOut,
  ExternalLink,
  Rocket,
  Loader2,
  Menu,
  X,
  CheckCircle2,
  AlertTriangle,
  Sun,
  Moon,
} from 'lucide-react';
import { adminFetch, getAdminToken, setAdminToken } from '../../lib/adminApi';
import { useApp } from '../../context/ThemeContext';
import { AdminAuthScreen } from './AdminAuthScreen';
import { MediaManagerTab } from './MediaManagerTab';
import { BrandingThemeTab } from './BrandingThemeTab';
import { PagesContentTab } from './PagesContentTab';
import { GalleryManagerTab } from './GalleryManagerTab';
import { ServicesManagerTab } from './ServicesManagerTab';
import { ReviewsEnquiriesTab } from './ReviewsEnquiriesTab';
import { ActivityAndUsersTab } from './ActivityAndUsersTab';
import type { AdminRole, SiteBundle } from '../../types/cms';

type AdminTabId =
  | 'overview'
  | 'pages'
  | 'services'
  | 'gallery'
  | 'media'
  | 'reviews'
  | 'branding'
  | 'security';

interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
}

export const AdminApp: React.FC = () => {
  const { theme, toggleTheme, navigateToSite, setPreviewMode, refreshSiteData } = useApp();

  const [checkingSession, setCheckingSession] = useState(true);
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState(60);
  const [lastActivityAt, setLastActivityAt] = useState(Date.now());
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [bundle, setBundle] = useState<SiteBundle | null>(null);
  const [securitySettings, setSecuritySettings] = useState<any>(null);
  const [overview, setOverview] = useState<any>(null);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const notify = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 4500);
  }, []);

  const loadWorkspace = useCallback(async () => {
    try {
      const [ov, draftRes] = await Promise.all([
        adminFetch('/api/admin/overview'),
        adminFetch<{ bundle: SiteBundle; securitySettings: any }>('/api/admin/draft-bundle'),
      ]);
      setOverview(ov);
      setBundle(draftRes.bundle);
      setSecuritySettings(draftRes.securitySettings);
    } catch (err: any) {
      if (err?.status === 401) {
        setAdminToken(null);
        setUser(null);
      } else {
        notify(err?.message || 'Failed loading CMS workspace.', 'error');
      }
    }
  }, [notify]);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }
    adminFetch<{ user: AuthenticatedUser; idleTimeoutMinutes: number }>('/api/admin/me')
      .then((res) => {
        setUser(res.user);
        setIdleTimeoutMinutes(res.idleTimeoutMinutes || 60);
        return loadWorkspace();
      })
      .catch(() => {
        setAdminToken(null);
        setUser(null);
      })
      .finally(() => setCheckingSession(false));
  }, [loadWorkspace]);

  // Client-side sliding idle session tracker
  useEffect(() => {
    if (!user) return;
    const bump = () => setLastActivityAt(Date.now());
    window.addEventListener('pointerdown', bump);
    window.addEventListener('keydown', bump);

    const timer = setInterval(() => {
      const limitMs = (securitySettings?.sessionTimeoutMinutes || idleTimeoutMinutes || 60) * 60 * 1000;
      if (Date.now() - lastActivityAt > limitMs) {
        handleLogout();
        notify('Signed out due to session inactivity timeout.', 'error');
      }
    }, 30000);

    return () => {
      window.removeEventListener('pointerdown', bump);
      window.removeEventListener('keydown', bump);
      clearInterval(timer);
    };
  }, [user, lastActivityAt, idleTimeoutMinutes, securitySettings]);

  const handleAuthenticated = async (authUser: AuthenticatedUser, timeoutMins: number) => {
    setUser(authUser);
    setIdleTimeoutMinutes(timeoutMins || 60);
    setLastActivityAt(Date.now());
    await loadWorkspace();
  };

  const handleLogout = async () => {
    try {
      await adminFetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // ignore if token already expired
    }
    setAdminToken(null);
    setPreviewMode(false);
    setUser(null);
    setBundle(null);
  };

  const handlePublishLive = async () => {
    setPublishing(true);
    try {
      await adminFetch('/api/admin/publish', { method: 'POST' });
      await Promise.all([loadWorkspace(), refreshSiteData(false)]);
      notify('All draft edits published live across Triveni Groups & Triveni Overseas!', 'success');
    } catch (err: any) {
      notify(err?.message || 'Failed publishing live.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handlePreviewSite = (site: 'groups' | 'overseas') => {
    setPreviewMode(true);
    navigateToSite(site);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#050811]">
        <Loader2 className="w-7 h-7 animate-spin text-[#0a2463] dark:text-[#d4af37]" />
      </div>
    );
  }

  if (!user) {
    return (
      <AdminAuthScreen
        onSuccess={(state) => handleAuthenticated(state.user, state.idleTimeoutMinutes)}
        onBackToSite={() => navigateToSite('groups')}
      />
    );
  }

  const navItems: { id: AdminTabId; label: string; icon: any }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pages', label: 'Pages, Text & Menus', icon: FileText },
    { id: 'services', label: 'Services & Items', icon: Briefcase },
    { id: 'gallery', label: 'Gallery & Albums', icon: Images },
    { id: 'media', label: 'Media & Google Photos', icon: ImageIcon },
    { id: 'reviews', label: 'Reviews & Enquiries', icon: MessageSquare },
    { id: 'branding', label: 'Logo, Banners & Theme', icon: Palette },
    { id: 'security', label: 'Activity Log & Security', icon: Shield },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'Dashboard';

  return (
    <div className="min-h-screen flex bg-[#f8fafc] dark:bg-[#050811] text-[#0a2463] dark:text-slate-100">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:w-[260px] lg:flex-col lg:fixed lg:inset-y-0 bg-white dark:bg-[#0b1120] border-r border-slate-200 dark:border-slate-800 z-30">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
          {bundle?.branding?.logoUrl && (
            <img
              src={bundle.branding.logoUrl}
              alt={bundle.branding.siteName}
              className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
              referrerPolicy="no-referrer"
            />
          )}
          <div className="min-w-0">
            <div className="font-heading font-bold text-sm truncate text-[#0a2463] dark:text-white">
              Triveni CMS
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user.role === 'super_admin' ? 'Super Admin' : 'Content Editor'}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0a2463] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#d4af37]' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs px-1">
            <div className="font-semibold truncate">{user.name}</div>
            <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle color mode"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#d4af37]" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-72 h-full bg-white dark:bg-[#0b1120] border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-heading font-bold text-sm">Triveni CMS</span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-left ${
                        active
                          ? 'bg-[#0a2463] text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[260px] flex flex-col min-w-0">
        {/* Top Action Bar */}
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Triveni Admin / {activeNavLabel}
              </div>
              <h1 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {bundle?.hasUnpublishedChanges && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 mr-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Unpublished Drafts</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => handlePreviewSite('groups')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Preview Main (/)</span>
            </button>
            <button
              type="button"
              onClick={() => handlePreviewSite('overseas')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
              <span>Preview Overseas</span>
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishLive}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Rocket className="w-3.5 h-3.5 text-[#d4af37]" />
              )}
              <span>{publishing ? 'Publishing...' : 'Publish Changes Live'}</span>
            </button>
          </div>
        </header>

        {/* Toast Banner */}
        {toast && (
          <div className="px-4 sm:px-6 pt-4">
            <div
              className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
                toast.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{toast.msg}</span>
              </div>
              <button type="button" onClick={() => setToast(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {!bundle ? (
            <div className="py-20 flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#0a2463] dark:text-[#d4af37]" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Services & Items', value: overview.stats.servicesCount, tab: 'services' as AdminTabId },
                      { label: 'Gallery Photos', value: overview.stats.photosCount, tab: 'gallery' as AdminTabId },
                      { label: 'Media Assets', value: overview.stats.mediaCount, tab: 'media' as AdminTabId },
                      { label: 'Pending Reviews', value: overview.stats.pendingReviews, tab: 'reviews' as AdminTabId },
                      { label: 'New Enquiries', value: overview.stats.newEnquiries, tab: 'reviews' as AdminTabId },
                      { label: 'Total Enquiries', value: overview.stats.totalEnquiries, tab: 'reviews' as AdminTabId },
                      { label: 'Gallery Albums', value: overview.stats.albumsCount, tab: 'gallery' as AdminTabId },
                      { label: 'Admin Accounts', value: overview.stats.usersCount, tab: 'security' as AdminTabId },
                    ].map((stat) => (
                      <button
                        key={stat.label}
                        type="button"
                        onClick={() => setActiveTab(stat.tab)}
                        className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-[#d4af37] rounded-xl p-5 transition-colors"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
                        <div className="font-heading font-extrabold text-2xl text-[#0a2463] dark:text-white mt-1 tabular-nums">
                          {stat.value}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading font-bold text-base">Recent CMS Activity</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('security')}
                        className="text-xs font-semibold text-[#0a2463] dark:text-[#d4af37] hover:underline"
                      >
                        Open Full Audit Log & Restore
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(overview.recentLogs || []).map((log: any) => (
                        <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-semibold text-[#0a2463] dark:text-white">{log.summary}</span>
                            <div className="text-[11px] text-slate-500">
                              {log.user_email} ({log.user_role}) · {log.action}
                            </div>
                          </div>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'pages' && (
                <PagesContentTab role={user.role} bundle={bundle} onSaved={loadWorkspace} onNotify={notify} />
              )}

              {activeTab === 'services' && (
                <ServicesManagerTab
                  role={user.role}
                  services={bundle.services}
                  onSaved={loadWorkspace}
                  onNotify={notify}
                />
              )}

              {activeTab === 'gallery' && (
                <GalleryManagerTab
                  role={user.role}
                  albums={bundle.albums}
                  onSaved={loadWorkspace}
                  onNotify={notify}
                />
              )}

              {activeTab === 'media' && <MediaManagerTab role={user.role} onNotify={notify} />}

              {activeTab === 'reviews' && <ReviewsEnquiriesTab onSaved={loadWorkspace} onNotify={notify} />}

              {activeTab === 'branding' && (
                <BrandingThemeTab
                  role={user.role}
                  branding={bundle.branding}
                  theme={bundle.theme}
                  onSaved={loadWorkspace}
                  onNotify={notify}
                />
              )}

              {activeTab === 'security' && (
                <ActivityAndUsersTab
                  currentUser={user}
                  securitySettings={securitySettings}
                  onRestored={loadWorkspace}
                  onUserUpdated={(patch) => setUser((prev) => (prev ? { ...prev, ...patch } : prev))}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
