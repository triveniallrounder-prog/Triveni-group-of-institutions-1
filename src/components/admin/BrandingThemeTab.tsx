import React, { useState, useEffect } from 'react';
import { Lock, Save, Image as ImageIcon, Palette, Bell, Loader2 } from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import { MediaPickerModal } from './MediaManagerTab';
import type { AdminRole, BrandingConfig, ThemeConfig } from '../../types/cms';

interface Props {
  role: AdminRole;
  branding: BrandingConfig;
  theme: ThemeConfig;
  onSaved: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type ImageSlot =
  | 'logoUrl'
  | 'overseasLogoUrl'
  | 'faviconUrl'
  | 'mainHeroImageUrl'
  | 'overseasHeroImageUrl'
  | 'chairmanImageUrl';

const FONT_OPTIONS = ['Poppins', 'Plus Jakarta Sans', 'Outfit', 'Manrope', 'DM Sans', 'Inter'];

export const BrandingThemeTab: React.FC<Props> = ({ role, branding, theme, onSaved, onNotify }) => {
  const [brandForm, setBrandForm] = useState<BrandingConfig>(branding);
  const [themeForm, setThemeForm] = useState<ThemeConfig>(theme);
  const [savingBrand, setSavingBrand] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const [pickerSlot, setPickerSlot] = useState<ImageSlot | null>(null);

  useEffect(() => {
    setBrandForm(branding);
  }, [branding]);

  useEffect(() => {
    setThemeForm(theme);
  }, [theme]);

  const isSuperAdmin = role === 'super_admin';

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    try {
      await adminFetch('/api/admin/config/branding', {
        method: 'PUT',
        body: JSON.stringify(brandForm),
      });
      onNotify('Branding, logos, and banner settings saved to Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving branding.', 'error');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTheme(true);
    try {
      await adminFetch('/api/admin/config/theme', {
        method: 'PUT',
        body: JSON.stringify(themeForm),
      });
      onNotify('Theme colors and fonts saved to Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving theme.', 'error');
    } finally {
      setSavingTheme(false);
    }
  };

  const imageSlots: { key: ImageSlot; label: string; desc: string }[] = [
    { key: 'logoUrl', label: 'Triveni Groups Logo', desc: 'Displayed across main site header, footer, and preloader' },
    { key: 'overseasLogoUrl', label: 'Triveni Overseas Logo', desc: 'Displayed on the Triveni Overseas portal header, footer & cards' },
    { key: 'faviconUrl', label: 'Browser Favicon', desc: 'Square icon displayed in browser tabs' },
    { key: 'mainHeroImageUrl', label: 'Triveni Groups Hero Background', desc: 'Full-width hero backdrop on /' },
    { key: 'overseasHeroImageUrl', label: 'Triveni Overseas Hero Background', desc: 'Full-width hero backdrop on /overseas' },
    { key: 'chairmanImageUrl', label: 'Chairman Portrait Image', desc: 'Displayed in About Us leadership card' },
  ];

  return (
    <div className="space-y-8">
      {/* Branding Form */}
      <form
        onSubmit={handleSaveBranding}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-heading font-bold text-base text-[#0a2463] dark:text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#d4af37]" />
              <span>Site Identity, Logo, Favicon & Hero Visuals</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Controlled exclusively from this Admin Panel with live thumbnail preview.
            </p>
          </div>
          {!isSuperAdmin && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              <span>Logo/Favicon/Hero images require Super Admin</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Main Brand Name</label>
            <input
              type="text"
              value={brandForm.siteName}
              onChange={(e) => setBrandForm({ ...brandForm, siteName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Main Brand Tagline</label>
            <input
              type="text"
              value={brandForm.tagline}
              onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Overseas Portal Name</label>
            <input
              type="text"
              value={brandForm.overseasName}
              onChange={(e) => setBrandForm({ ...brandForm, overseasName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Overseas Tagline</label>
            <input
              type="text"
              value={brandForm.overseasTagline}
              onChange={(e) => setBrandForm({ ...brandForm, overseasTagline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
        </div>

        {/* Visual Assets Live Preview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-2">
          {imageSlots.map((slot) => (
            <div
              key={slot.key}
              className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="text-xs font-semibold text-[#0a2463] dark:text-white">{slot.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 mb-3">{slot.desc}</div>
                <div className="aspect-[16/9] rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center p-2">
                  {brandForm[slot.key] ? (
                    <img
                      src={brandForm[slot.key]}
                      alt={slot.label}
                      className={`max-h-full max-w-full ${
                        slot.key === 'logoUrl' || slot.key === 'overseasLogoUrl' || slot.key === 'faviconUrl'
                          ? 'object-contain'
                          : 'w-full h-full object-cover rounded'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">No image selected</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={!isSuperAdmin}
                onClick={() => setPickerSlot(slot.key)}
                className="w-full py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Change Image
              </button>
            </div>
          ))}
        </div>

        {/* Promotional Banner & Announcement Popup */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <h3 className="font-heading font-semibold text-sm text-[#0a2463] dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#d4af37]" />
            <span>Top Promotional Banner & Announcement Popup</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <label className="flex items-center justify-between text-xs font-semibold">
                <span>Show Top Announcement Banner</span>
                <input
                  type="checkbox"
                  checked={brandForm.promoBannerEnabled}
                  onChange={(e) => setBrandForm({ ...brandForm, promoBannerEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0a2463]"
                />
              </label>
              <input
                type="text"
                value={brandForm.promoBannerText}
                onChange={(e) => setBrandForm({ ...brandForm, promoBannerText: e.target.value })}
                placeholder="Banner announcement message"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={brandForm.promoBannerCtaLabel}
                  onChange={(e) => setBrandForm({ ...brandForm, promoBannerCtaLabel: e.target.value })}
                  placeholder="Button label"
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={brandForm.promoBannerCtaHref}
                  onChange={(e) => setBrandForm({ ...brandForm, promoBannerCtaHref: e.target.value })}
                  placeholder="#contact"
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <label className="flex items-center justify-between text-xs font-semibold">
                <span>Enable Timed Counseling Popup</span>
                <input
                  type="checkbox"
                  checked={brandForm.popupEnabled}
                  onChange={(e) => setBrandForm({ ...brandForm, popupEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0a2463]"
                />
              </label>
              <input
                type="text"
                value={brandForm.popupTitle}
                onChange={(e) => setBrandForm({ ...brandForm, popupTitle: e.target.value })}
                placeholder="Popup headline"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <textarea
                rows={2}
                value={brandForm.popupBody}
                onChange={(e) => setBrandForm({ ...brandForm, popupBody: e.target.value })}
                placeholder="Popup body text"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={brandForm.popupCtaLabel}
                  onChange={(e) => setBrandForm({ ...brandForm, popupCtaLabel: e.target.value })}
                  placeholder="CTA Label"
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  type="text"
                  value={brandForm.popupCtaHref}
                  onChange={(e) => setBrandForm({ ...brandForm, popupCtaHref: e.target.value })}
                  placeholder="#contact"
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingBrand}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold disabled:opacity-60"
          >
            {savingBrand ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#d4af37]" />}
            <span>Save Branding Draft</span>
          </button>
        </div>
      </form>

      {/* Theme Colors & Typography */}
      <form
        onSubmit={handleSaveTheme}
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6"
      >
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="font-heading font-bold text-base text-[#0a2463] dark:text-white flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#d4af37]" />
              <span>Theme Colors & Typography</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Customize live palette tokens and font pairings across both websites.
            </p>
          </div>
          {!isSuperAdmin && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              <span>Super Admin only</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { key: 'primaryColor', label: 'Primary Navy' },
            { key: 'accentColor', label: 'Imperial Gold' },
            { key: 'overseasAccentColor', label: 'Overseas Emerald' },
            { key: 'lightBackgroundColor', label: 'Light Canvas' },
            { key: 'darkBackgroundColor', label: 'Dark Canvas' },
          ].map((c) => (
            <div key={c.key} className="space-y-1.5">
              <label className="block text-xs font-semibold">{c.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  disabled={!isSuperAdmin}
                  value={(themeForm as any)[c.key]}
                  onChange={(e) => setThemeForm({ ...themeForm, [c.key]: e.target.value })}
                  className="w-10 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
                <input
                  type="text"
                  disabled={!isSuperAdmin}
                  value={(themeForm as any)[c.key]}
                  onChange={(e) => setThemeForm({ ...themeForm, [c.key]: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Heading Font</label>
            <select
              disabled={!isSuperAdmin}
              value={themeForm.headingFont}
              onChange={(e) => setThemeForm({ ...themeForm, headingFont: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Body Font</label>
            <select
              disabled={!isSuperAdmin}
              value={themeForm.bodyFont}
              onChange={(e) => setThemeForm({ ...themeForm, bodyFont: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Default Color Mode</label>
            <select
              disabled={!isSuperAdmin}
              value={themeForm.defaultMode}
              onChange={(e) => setThemeForm({ ...themeForm, defaultMode: e.target.value as 'light' | 'dark' })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>

        {isSuperAdmin && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingTheme}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold disabled:opacity-60"
            >
              {savingTheme ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#d4af37]" />}
              <span>Save Theme Draft</span>
            </button>
          </div>
        )}
      </form>

      <MediaPickerModal
        open={pickerSlot !== null}
        onClose={() => setPickerSlot(null)}
        role={role}
        onNotify={onNotify}
        onPick={(asset) => {
          if (pickerSlot) {
            setBrandForm((prev) => ({ ...prev, [pickerSlot]: asset.localUrl }));
          }
        }}
      />
    </div>
  );
};
