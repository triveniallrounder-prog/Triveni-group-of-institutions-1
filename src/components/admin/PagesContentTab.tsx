import React, { useState, useEffect } from 'react';
import {
  FileText,
  Globe,
  Menu as MenuIcon,
  Layers,
  Search as SeoIcon,
  Save,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import { MediaPickerModal } from './MediaManagerTab';
import type {
  AdminRole,
  BusinessInfo,
  CmsNavMenuItem,
  CmsPageSection,
  OverseasDestinationItem,
  OverseasProcessStep,
  SeoConfig,
  SiteBundle,
  SiteScope,
} from '../../types/cms';

interface Props {
  role: AdminRole;
  bundle: SiteBundle;
  onSaved: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type SubTab = 'main' | 'overseas' | 'menus' | 'custom' | 'seo';

export const PagesContentTab: React.FC<Props> = ({ role, bundle, onSaved, onNotify }) => {
  const [subTab, setSubTab] = useState<SubTab>('main');
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Forms hydrated from draft bundle
  const [sections, setSections] = useState<CmsPageSection[]>(bundle.sections);
  const [menus, setMenus] = useState<CmsNavMenuItem[]>(bundle.menus);
  const [business, setBusiness] = useState<BusinessInfo>(bundle.businessInfo);
  const [overseasData, setOverseasData] = useState(bundle.overseasData);
  const [seo, setSeo] = useState<SeoConfig>(bundle.seo);

  // New Menu Item
  const [newMenu, setNewMenu] = useState<{
    siteScope: SiteScope;
    location: 'header' | 'footer';
    label: string;
    href: string;
    isExternalSite: boolean;
  }>({
    siteScope: 'main',
    location: 'header',
    label: '',
    href: '#',
    isExternalSite: false,
  });

  // New Custom Section/Page
  const [newSection, setNewSection] = useState<{
    siteScope: SiteScope;
    sectionType: 'custom_banner' | 'custom_page';
    pageSlug: string;
    title: string;
    subtitle: string;
    body: string;
    ctaLabel: string;
    ctaHref: string;
    imageUrl: string;
  }>({
    siteScope: 'main',
    sectionType: 'custom_banner',
    pageSlug: 'announcements',
    title: '',
    subtitle: '',
    body: '',
    ctaLabel: 'Book Consultation',
    ctaHref: '#contact',
    imageUrl: '',
  });

  const [pickerTarget, setPickerTarget] = useState<{ type: 'new-section' | 'edit-section' | 'seo-og'; sectionId?: string } | null>(null);
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<string | null>(null);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);

  useEffect(() => {
    setSections(bundle.sections);
    setMenus(bundle.menus);
    setBusiness(bundle.businessInfo);
    setOverseasData(bundle.overseasData);
    setSeo(bundle.seo);
  }, [bundle]);

  const saveConfig = async (key: string, data: any, label: string) => {
    setSavingKey(key);
    try {
      await adminFetch(`/api/admin/config/${key}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      onNotify(`${label} saved to Draft.`, 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || `Failed saving ${label}.`, 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const updateLocalSection = (id: string, patch: Partial<CmsPageSection>) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const updateLocalSectionContent = (id: string, contentPatch: Record<string, any>) => {
    setSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, content: { ...s.content, ...contentPatch } } : s))
    );
  };

  const saveSection = async (sec: CmsPageSection) => {
    setSavingKey(sec.id);
    try {
      await adminFetch(`/api/admin/sections/${sec.id}`, {
        method: 'PUT',
        body: JSON.stringify(sec),
      });
      onNotify(`Section "${sec.title}" saved to Draft.`, 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed updating section.', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleAddCustomSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSection.title.trim()) {
      onNotify('Enter a section or page title.', 'error');
      return;
    }
    setSavingKey('add-section');
    try {
      await adminFetch('/api/admin/sections', {
        method: 'POST',
        body: JSON.stringify({
          siteScope: newSection.siteScope,
          sectionType: newSection.sectionType,
          pageSlug: newSection.pageSlug || 'home',
          title: newSection.title,
          subtitle: newSection.subtitle,
          isVisible: true,
          content: {
            body: newSection.body,
            ctaLabel: newSection.ctaLabel,
            ctaHref: newSection.ctaHref,
            imageUrl: newSection.imageUrl,
          },
        }),
      });
      setNewSection({
        siteScope: 'main',
        sectionType: 'custom_banner',
        pageSlug: 'announcements',
        title: '',
        subtitle: '',
        body: '',
        ctaLabel: 'Book Consultation',
        ctaHref: '#contact',
        imageUrl: '',
      });
      onNotify('Custom section added to Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed creating custom section.', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteSection = async (id: string) => {
    setSavingKey(`del-${id}`);
    try {
      await adminFetch(`/api/admin/sections/${id}`, { method: 'DELETE' });
      setConfirmDeleteSectionId(null);
      onNotify('Custom section deleted from Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Delete failed.', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenu.label.trim()) {
      onNotify('Menu label is required.', 'error');
      return;
    }
    setSavingKey('add-menu');
    try {
      await adminFetch('/api/admin/menus', {
        method: 'POST',
        body: JSON.stringify(newMenu),
      });
      setNewMenu({ ...newMenu, label: '', href: '#' });
      onNotify('Navigation link added to Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed adding link.', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleUpdateMenu = async (menu: CmsNavMenuItem) => {
    setSavingKey(menu.id);
    try {
      await adminFetch(`/api/admin/menus/${menu.id}`, {
        method: 'PUT',
        body: JSON.stringify(menu),
      });
      onNotify(`Saved menu link "${menu.label}".`, 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving menu link.', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const handleMoveMenu = async (list: CmsNavMenuItem[], index: number, dir: -1 | 1) => {
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= list.length) return;
    const a = list[index];
    const b = list[swapIdx];
    try {
      await Promise.all([
        adminFetch(`/api/admin/menus/${a.id}`, {
          method: 'PUT',
          body: JSON.stringify({ sortOrder: b.sortOrder }),
        }),
        adminFetch(`/api/admin/menus/${b.id}`, {
          method: 'PUT',
          body: JSON.stringify({ sortOrder: a.sortOrder }),
        }),
      ]);
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed reordering menus.', 'error');
    }
  };

  const handleDeleteMenu = async (id: string) => {
    setSavingKey(`del-menu-${id}`);
    try {
      await adminFetch(`/api/admin/menus/${id}`, { method: 'DELETE' });
      setConfirmDeleteMenuId(null);
      onNotify('Menu link removed.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed removing link.', 'error');
    } finally {
      setSavingKey(null);
    }
  };

  const mainSections = sections.filter(
    (s) => s.siteScope === 'main' && s.sectionType !== 'custom_banner' && s.sectionType !== 'custom_page'
  );
  const overseasHero = sections.find((s) => s.siteScope === 'overseas' && s.sectionType === 'hero');
  const customSections = sections.filter(
    (s) => s.sectionType === 'custom_banner' || s.sectionType === 'custom_page'
  );

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit max-w-full overflow-x-auto">
        {[
          { id: 'main', label: 'Main Site & Business Info', icon: FileText },
          { id: 'overseas', label: 'Triveni Overseas Content', icon: Globe },
          { id: 'menus', label: 'Navigation Menus', icon: MenuIcon },
          { id: 'custom', label: 'Custom Sections & Pages', icon: Layers },
          { id: 'seo', label: 'SEO Metadata', icon: SeoIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as SubTab)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-[#0a2463] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. MAIN SITE PAGES & BUSINESS INFO */}
      {subTab === 'main' && (
        <div className="space-y-6">
          {/* Core Sections */}
          {mainSections.map((sec) => (
            <div
              key={sec.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Section · {sec.sectionKey}
                  </div>
                  <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                    {sec.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateLocalSection(sec.id, { isVisible: !sec.isVisible })}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      sec.isVisible
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                        : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {sec.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{sec.isVisible ? 'Visible' : 'Hidden'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingKey === sec.id}
                    onClick={() => saveSection(sec)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {savingKey === sec.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#d4af37]" />}
                    <span>Save Section</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Section Title</label>
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => updateLocalSection(sec.id, { title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Section Subtitle / Kicker</label>
                  <input
                    type="text"
                    value={sec.subtitle}
                    onChange={(e) => updateLocalSection(sec.id, { subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>

              {/* Hero specific fields */}
              {sec.sectionType === 'hero' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Hero Badge</label>
                    <input
                      type="text"
                      value={sec.content?.badge || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { badge: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Headline Accent Text</label>
                    <input
                      type="text"
                      value={sec.content?.headlineAccent || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { headlineAccent: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Hero Description</label>
                    <textarea
                      rows={2}
                      value={sec.content?.description || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Primary CTA Label</label>
                    <input
                      type="text"
                      value={sec.content?.primaryCta || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { primaryCta: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Secondary CTA Label</label>
                    <input
                      type="text"
                      value={sec.content?.secondaryCta || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { secondaryCta: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Counters specific fields */}
              {sec.sectionType === 'counters' && Array.isArray(sec.content?.items) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                  {sec.content.items.map((item: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 space-y-2"
                    >
                      <div className="text-[11px] font-semibold text-slate-500">Metric #{idx + 1}</div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          value={item.value}
                          onChange={(e) => {
                            const next = [...sec.content.items];
                            next[idx] = { ...next[idx], value: Number(e.target.value) };
                            updateLocalSectionContent(sec.id, { items: next });
                          }}
                          className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs tabular-nums"
                          placeholder="Value"
                        />
                        <input
                          type="text"
                          value={item.suffix || ''}
                          onChange={(e) => {
                            const next = [...sec.content.items];
                            next[idx] = { ...next[idx], suffix: e.target.value };
                            updateLocalSectionContent(sec.id, { items: next });
                          }}
                          className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          placeholder="Suffix (+)"
                        />
                      </div>
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => {
                          const next = [...sec.content.items];
                          next[idx] = { ...next[idx], label: e.target.value };
                          updateLocalSectionContent(sec.id, { items: next });
                        }}
                        className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        placeholder="Label"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* About section specific fields */}
              {sec.sectionType === 'about' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Chairman Name</label>
                    <input
                      type="text"
                      value={sec.content?.chairmanName || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { chairmanName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Chairman Role</label>
                    <input
                      type="text"
                      value={sec.content?.chairmanRole || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { chairmanRole: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Chairman Story Paragraph 1</label>
                    <textarea
                      rows={2}
                      value={sec.content?.storyPara1 || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { storyPara1: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Chairman Story Paragraph 2</label>
                    <textarea
                      rows={2}
                      value={sec.content?.storyPara2 || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { storyPara2: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Leadership Quote</label>
                    <input
                      type="text"
                      value={sec.content?.quote || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { quote: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Divisions & Contact section */}
              {(sec.sectionType === 'divisions' || sec.sectionType === 'contact') && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Badge Label</label>
                    <input
                      type="text"
                      value={sec.content?.badge || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { badge: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Lead Paragraph</label>
                    <input
                      type="text"
                      value={sec.content?.description || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Business Info, Contact, Hours, Map, Social Links & Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveConfig('business_info', business, 'Business Info & Footer');
            }}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                  Business Info, Hours, Map, Social Links & Footer Copy
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Shared dynamically across Triveni Groups, Triveni Overseas, Contact Cards, and Footer.
                </p>
              </div>
              <button
                type="submit"
                disabled={savingKey === 'business_info'}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingKey === 'business_info' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#d4af37]" />}
                <span>Save Business Info</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Contact Email</label>
                <input
                  type="email"
                  value={business.email}
                  onChange={(e) => setBusiness({ ...business, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">WhatsApp Number (digits with country code)</label>
                <input
                  type="text"
                  value={business.whatsappNumber}
                  onChange={(e) => setBusiness({ ...business, whatsappNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Office Hours</label>
                <input
                  type="text"
                  value={business.hours}
                  onChange={(e) => setBusiness({ ...business, hours: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Primary Phone Display</label>
                <input
                  type="text"
                  value={business.phones[0]?.label || ''}
                  onChange={(e) => {
                    const next = [...business.phones];
                    next[0] = { ...(next[0] || { raw: '' }), label: e.target.value };
                    setBusiness({ ...business, phones: next });
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Primary Phone Raw (tel:)</label>
                <input
                  type="text"
                  value={business.phones[0]?.raw || ''}
                  onChange={(e) => {
                    const next = [...business.phones];
                    next[0] = { ...(next[0] || { label: '' }), raw: e.target.value };
                    setBusiness({ ...business, phones: next });
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Secondary Phone Display</label>
                <input
                  type="text"
                  value={business.phones[1]?.label || ''}
                  onChange={(e) => {
                    const next = [...business.phones];
                    next[1] = { label: e.target.value, raw: e.target.value.replace(/[^+\d]/g, '') };
                    setBusiness({ ...business, phones: next });
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Office Address</label>
                <textarea
                  rows={2}
                  value={business.address}
                  onChange={(e) => setBusiness({ ...business, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Landmark Note</label>
                <input
                  type="text"
                  value={business.landmark}
                  onChange={(e) => setBusiness({ ...business, landmark: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs mb-2"
                />
                <label className="block text-xs font-semibold mb-1">Google Maps Direct Link</label>
                <input
                  type="url"
                  value={business.googleMapLink}
                  onChange={(e) => setBusiness({ ...business, googleMapLink: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(['facebook', 'instagram', 'linkedin', 'youtube'] as const).map((net) => (
                <div key={net}>
                  <label className="block text-xs font-semibold mb-1 capitalize">{net} URL</label>
                  <input
                    type="text"
                    value={business.socialLinks?.[net] || ''}
                    onChange={(e) =>
                      setBusiness({
                        ...business,
                        socialLinks: { ...business.socialLinks, [net]: e.target.value },
                      })
                    }
                    placeholder={`https://${net}.com/...`}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Footer Brand Description (Main)</label>
                <textarea
                  rows={2}
                  value={business.footerAbout}
                  onChange={(e) => setBusiness({ ...business, footerAbout: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Footer Copyright Text</label>
                <input
                  type="text"
                  value={business.copyrightMain}
                  onChange={(e) => setBusiness({ ...business, copyrightMain: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs mb-2"
                />
                <input
                  type="text"
                  value={business.copyrightOverseas}
                  onChange={(e) => setBusiness({ ...business, copyrightOverseas: e.target.value })}
                  placeholder="Overseas copyright notice"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 2. TRIVENI OVERSEAS CONTENT */}
      {subTab === 'overseas' && (
        <div className="space-y-6">
          {overseasHero && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                  Triveni Overseas Hero & Introduction
                </h3>
                <button
                  type="button"
                  disabled={savingKey === overseasHero.id}
                  onClick={() => saveSection(overseasHero)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
                >
                  {savingKey === overseasHero.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#d4af37]" />}
                  <span>Save Hero</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Hero Headline</label>
                  <input
                    type="text"
                    value={overseasHero.title}
                    onChange={(e) => updateLocalSection(overseasHero.id, { title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Subtitle / Highlight</label>
                  <input
                    type="text"
                    value={overseasHero.subtitle}
                    onChange={(e) => updateLocalSection(overseasHero.id, { subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Hero Lead Description</label>
                  <textarea
                    rows={2}
                    value={overseasHero.content?.description || ''}
                    onChange={(e) => updateLocalSectionContent(overseasHero.id, { description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Destinations & Process Editor */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                  Study Destinations, Visa Process & Partner Highlights
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage countries, top universities, intakes, and admissions roadmap steps on /overseas.
                </p>
              </div>
              <button
                type="button"
                disabled={savingKey === 'overseas_data'}
                onClick={() => saveConfig('overseas_data', overseasData, 'Triveni Overseas Content')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
              >
                {savingKey === 'overseas_data' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#d4af37]" />}
                <span>Save Overseas Data</span>
              </button>
            </div>

            {/* Destinations */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-heading font-semibold text-sm">Study Destinations ({overseasData.destinations.length})</h4>
                <button
                  type="button"
                  onClick={() =>
                    setOverseasData({
                      ...overseasData,
                      destinations: [
                        ...overseasData.destinations,
                        {
                          code: 'NEW',
                          name: 'New Country',
                          flag: '🌍',
                          popularCourses: 'MS / MBA / UG',
                          intakes: 'Fall & Spring',
                          postStudyWork: '2-Year Stay Back',
                          topUniversities: ['Partner University Name'],
                          placeholderNotice: 'Admissions open for upcoming intake',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Country</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {overseasData.destinations.map((dest: OverseasDestinationItem, idx: number) => (
                  <div
                    key={`${dest.code}-${idx}`}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={dest.flag}
                          onChange={(e) => {
                            const next = [...overseasData.destinations];
                            next[idx] = { ...dest, flag: e.target.value };
                            setOverseasData({ ...overseasData, destinations: next });
                          }}
                          className="w-11 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-center text-sm"
                          title="Flag emoji"
                        />
                        <input
                          type="text"
                          value={dest.code}
                          onChange={(e) => {
                            const next = [...overseasData.destinations];
                            next[idx] = { ...dest, code: e.target.value.toUpperCase() };
                            setOverseasData({ ...overseasData, destinations: next });
                          }}
                          className="w-16 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
                          placeholder="Code"
                        />
                        <input
                          type="text"
                          value={dest.name}
                          onChange={(e) => {
                            const next = [...overseasData.destinations];
                            next[idx] = { ...dest, name: e.target.value };
                            setOverseasData({ ...overseasData, destinations: next });
                          }}
                          className="flex-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                          placeholder="Country name"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = overseasData.destinations.filter((_, i) => i !== idx);
                          setOverseasData({ ...overseasData, destinations: next });
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded"
                        title="Remove country"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={dest.popularCourses}
                      onChange={(e) => {
                        const next = [...overseasData.destinations];
                        next[idx] = { ...dest, popularCourses: e.target.value };
                        setOverseasData({ ...overseasData, destinations: next });
                      }}
                      placeholder="Popular courses"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={dest.intakes}
                        onChange={(e) => {
                          const next = [...overseasData.destinations];
                          next[idx] = { ...dest, intakes: e.target.value };
                          setOverseasData({ ...overseasData, destinations: next });
                        }}
                        placeholder="Intakes"
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <input
                        type="text"
                        value={dest.postStudyWork}
                        onChange={(e) => {
                          const next = [...overseasData.destinations];
                          next[idx] = { ...dest, postStudyWork: e.target.value };
                          setOverseasData({ ...overseasData, destinations: next });
                        }}
                        placeholder="Post-study work"
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={dest.topUniversities.join(', ')}
                      onChange={(e) => {
                        const next = [...overseasData.destinations];
                        next[idx] = {
                          ...dest,
                          topUniversities: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setOverseasData({ ...overseasData, destinations: next });
                      }}
                      placeholder="Universities (comma separated)"
                      className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Process Steps */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h4 className="font-heading font-semibold text-sm">Admissions & Visa Process Steps</h4>
              <div className="space-y-2.5">
                {overseasData.processSteps.map((st: OverseasProcessStep, idx: number) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40"
                  >
                    <input
                      type="text"
                      value={st.step}
                      onChange={(e) => {
                        const next = [...overseasData.processSteps];
                        next[idx] = { ...st, step: e.target.value };
                        setOverseasData({ ...overseasData, processSteps: next });
                      }}
                      className="md:col-span-1 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-center"
                    />
                    <input
                      type="text"
                      value={st.title}
                      onChange={(e) => {
                        const next = [...overseasData.processSteps];
                        next[idx] = { ...st, title: e.target.value };
                        setOverseasData({ ...overseasData, processSteps: next });
                      }}
                      className="md:col-span-3 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={st.desc}
                      onChange={(e) => {
                        const next = [...overseasData.processSteps];
                        next[idx] = { ...st, desc: e.target.value };
                        setOverseasData({ ...overseasData, processSteps: next });
                      }}
                      className="md:col-span-5 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <input
                      type="text"
                      value={st.note}
                      onChange={(e) => {
                        const next = [...overseasData.processSteps];
                        next[idx] = { ...st, note: e.target.value };
                        setOverseasData({ ...overseasData, processSteps: next });
                      }}
                      className="md:col-span-3 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Partners & Scholarships */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-2">
                <label className="block text-xs font-semibold">University Partners Card Title</label>
                <input
                  type="text"
                  value={overseasData.partnersTitle}
                  onChange={(e) => setOverseasData({ ...overseasData, partnersTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <textarea
                  rows={2}
                  value={overseasData.partnersDesc}
                  onChange={(e) => setOverseasData({ ...overseasData, partnersDesc: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold">Scholarships Card Title</label>
                <input
                  type="text"
                  value={overseasData.scholarshipsTitle}
                  onChange={(e) => setOverseasData({ ...overseasData, scholarshipsTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <textarea
                  rows={2}
                  value={overseasData.scholarshipsDesc}
                  onChange={(e) => setOverseasData({ ...overseasData, scholarshipsDesc: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. NAVIGATION MENUS */}
      {subTab === 'menus' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddMenu}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <h3 className="font-heading font-bold text-sm text-[#0a2463] dark:text-white">
              Add Navigation Link
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <select
                value={newMenu.siteScope}
                onChange={(e) => setNewMenu({ ...newMenu, siteScope: e.target.value as SiteScope })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="main">Triveni Groups (/)</option>
                <option value="overseas">Triveni Overseas (/overseas)</option>
              </select>
              <select
                value={newMenu.location}
                onChange={(e) => setNewMenu({ ...newMenu, location: e.target.value as 'header' | 'footer' })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="header">Header Navbar</option>
                <option value="footer">Footer Links</option>
              </select>
              <input
                type="text"
                value={newMenu.label}
                onChange={(e) => setNewMenu({ ...newMenu, label: e.target.value })}
                placeholder="Link label (e.g. Scholarships)"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                value={newMenu.href}
                onChange={(e) => setNewMenu({ ...newMenu, href: e.target.value })}
                placeholder="#section or https://..."
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button
                type="submit"
                disabled={savingKey === 'add-menu'}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Add Link</span>
              </button>
            </div>
          </form>

          {(['main', 'overseas'] as SiteScope[]).map((scope) => {
            const scopedMenus = menus.filter((m) => m.siteScope === scope);
            return (
              <div
                key={scope}
                className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <h4 className="font-heading font-bold text-sm text-[#0a2463] dark:text-white">
                  {scope === 'main' ? 'Triveni Groups Navigation Links' : 'Triveni Overseas Navigation Links'} ({scopedMenus.length})
                </h4>
                {scopedMenus.length === 0 ? (
                  <p className="text-xs text-slate-500">No links configured for this site yet.</p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {scopedMenus.map((m, idx) => (
                      <div key={m.id} className="py-3 flex flex-wrap items-center gap-2.5">
                        <span className="text-[11px] font-mono text-slate-500 w-14 shrink-0">
                          {m.location}
                        </span>
                        <input
                          type="text"
                          value={m.label}
                          onChange={(e) =>
                            setMenus((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, label: e.target.value } : x))
                            )
                          }
                          className="w-40 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium"
                        />
                        <input
                          type="text"
                          value={m.href}
                          onChange={(e) =>
                            setMenus((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, href: e.target.value } : x))
                            )
                          }
                          className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                        />
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveMenu(scopedMenus, idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveMenu(scopedMenus, idx, 1)}
                            disabled={idx === scopedMenus.length - 1}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateMenu({ ...m, isVisible: !m.isVisible })}
                            className={`p-1.5 rounded border text-xs ${
                              m.isVisible
                                ? 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400'
                                : 'border-slate-200 text-slate-400 dark:border-slate-700'
                            }`}
                            title={m.isVisible ? 'Visible (click to hide)' : 'Hidden (click to show)'}
                          >
                            {m.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            disabled={savingKey === m.id}
                            onClick={() => handleUpdateMenu(m)}
                            className="px-2.5 py-1.5 rounded bg-[#0a2463] text-white text-[11px] font-semibold"
                          >
                            Save
                          </button>
                          {confirmDeleteMenuId === m.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteMenu(m.id)}
                              className="px-2 py-1.5 rounded bg-rose-600 text-white text-[11px] font-semibold"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteMenuId(m.id)}
                              className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              title="Delete link"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. CUSTOM SECTIONS & PAGES BUILDER */}
      {subTab === 'custom' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCustomSection}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
              Add New Custom Section or Announcement Page
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Publish additional promotional banners, scholarship notices, or standalone content blocks directly onto Triveni Groups or Triveni Overseas.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Target Website</label>
                <select
                  value={newSection.siteScope}
                  onChange={(e) => setNewSection({ ...newSection, siteScope: e.target.value as SiteScope })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="main">Triveni Groups (/)</option>
                  <option value="overseas">Triveni Overseas (/overseas)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Block Style</label>
                <select
                  value={newSection.sectionType}
                  onChange={(e) =>
                    setNewSection({
                      ...newSection,
                      sectionType: e.target.value as 'custom_banner' | 'custom_page',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="custom_banner">Highlighted Feature Section</option>
                  <option value="custom_page">Full Editorial Content Block</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Anchor Slug</label>
                <input
                  type="text"
                  value={newSection.pageSlug}
                  onChange={(e) => setNewSection({ ...newSection, pageSlug: e.target.value })}
                  placeholder="e.g. scholarship-drive"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">Section Headline</label>
                <input
                  type="text"
                  value={newSection.title}
                  onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                  placeholder="e.g. 2026 Spot Admissions & Scholarship Camp"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subtitle</label>
                <input
                  type="text"
                  value={newSection.subtitle}
                  onChange={(e) => setNewSection({ ...newSection, subtitle: e.target.value })}
                  placeholder="Short kicker"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold mb-1">Body Copy</label>
                <textarea
                  rows={3}
                  value={newSection.body}
                  onChange={(e) => setNewSection({ ...newSection, body: e.target.value })}
                  placeholder="Write detailed announcement or page content..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">CTA Button Text</label>
                <input
                  type="text"
                  value={newSection.ctaLabel}
                  onChange={(e) => setNewSection({ ...newSection, ctaLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">CTA Target Link</label>
                <input
                  type="text"
                  value={newSection.ctaHref}
                  onChange={(e) => setNewSection({ ...newSection, ctaHref: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Optional Visual</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerTarget({ type: 'new-section' })}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>{newSection.imageUrl ? 'Change Image' : 'Pick Image'}</span>
                  </button>
                  {newSection.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setNewSection({ ...newSection, imageUrl: '' })}
                      className="text-xs text-rose-600 underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingKey === 'add-section'}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4 text-[#d4af37]" />
                <span>Create Custom Section</span>
              </button>
            </div>
          </form>

          {customSections.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <Layers className="w-7 h-7 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium">No custom sections created yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Use the form above to add new promotional sections or announcement pages.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {customSections.map((sec) => (
                <div
                  key={sec.id}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{sec.siteScope === 'overseas' ? 'Triveni Overseas' : 'Triveni Groups'}</span>
                      <span>·</span>
                      <span className="font-mono">#{sec.pageSlug}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveSection({ ...sec, isVisible: !sec.isVisible })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs ${
                          sec.isVisible
                            ? 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
                            : 'border-slate-200 text-slate-500 dark:border-slate-700'
                        }`}
                      >
                        {sec.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{sec.isVisible ? 'Visible' : 'Hidden'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => saveSection(sec)}
                        className="px-3 py-1 rounded bg-[#0a2463] text-white text-xs font-semibold"
                      >
                        Save
                      </button>
                      {confirmDeleteSectionId === sec.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(sec.id)}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(sec.id)}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={sec.title}
                      onChange={(e) => updateLocalSection(sec.id, { title: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                    />
                    <input
                      type="text"
                      value={sec.subtitle}
                      onChange={(e) => updateLocalSection(sec.id, { subtitle: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                    <textarea
                      rows={2}
                      value={sec.content?.body || ''}
                      onChange={(e) => updateLocalSectionContent(sec.id, { body: e.target.value })}
                      className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. SEO METADATA */}
      {subTab === 'seo' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveConfig('seo', seo, 'SEO Metadata');
          }}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                Search Engine & Social Share SEO Metadata
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dynamically updates document titles and meta descriptions across both websites.
              </p>
            </div>
            <button
              type="submit"
              disabled={savingKey === 'seo'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
            >
              {savingKey === 'seo' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#d4af37]" />}
              <span>Save SEO Settings</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#0a2463] dark:text-[#d4af37]">Triveni Groups (/)</div>
              <div>
                <label className="block text-xs font-semibold mb-1">Page Title</label>
                <input
                  type="text"
                  value={seo.mainTitle}
                  onChange={(e) => setSeo({ ...seo, mainTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Meta Description</label>
                <textarea
                  rows={3}
                  value={seo.mainDescription}
                  onChange={(e) => setSeo({ ...seo, mainDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Triveni Overseas (/overseas)</div>
              <div>
                <label className="block text-xs font-semibold mb-1">Page Title</label>
                <input
                  type="text"
                  value={seo.overseasTitle}
                  onChange={(e) => setSeo({ ...seo, overseasTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Meta Description</label>
                <textarea
                  rows={3}
                  value={seo.overseasDescription}
                  onChange={(e) => setSeo({ ...seo, overseasDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setPickerTarget({ type: 'seo-og' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Select Social Share OG Image</span>
            </button>
            {seo.ogImageUrl && (
              <span className="text-xs font-mono text-slate-500 truncate max-w-md">{seo.ogImageUrl}</span>
            )}
          </div>
        </form>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        onClose={() => setPickerTarget(null)}
        role={role}
        onNotify={onNotify}
        onPick={(asset) => {
          if (pickerTarget?.type === 'new-section') {
            setNewSection((prev) => ({ ...prev, imageUrl: asset.localUrl }));
          } else if (pickerTarget?.type === 'edit-section' && pickerTarget.sectionId) {
            updateLocalSectionContent(pickerTarget.sectionId, { imageUrl: asset.localUrl });
          } else if (pickerTarget?.type === 'seo-og') {
            setSeo((prev) => ({ ...prev, ogImageUrl: asset.localUrl }));
          }
        }}
      />
    </div>
  );
};
