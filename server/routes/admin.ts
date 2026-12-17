import express from 'express';
import {
  db,
  getConfigEntry,
  getSiteBundle,
  hasUnpublishedChanges,
  markUnpublishedChanges,
  newId,
  publishAllDraftsToLive,
  UPLOAD_DIR,
} from '../db.ts';
import { captureFullCmsSnapshot, logActivity, restoreFromActivityLog } from '../audit.ts';
import { isSmtpConfigured, sendSmtpTestEmail } from '../email.ts';
import {
  hashPassword,
  isStrongPassword,
  isValidEmail,
  requireCsrfHeader,
  requireSuperAdmin,
  sanitizePlainText,
  sanitizeRichText,
  sanitizeUrl,
} from '../security.ts';
import { requireAuth } from './auth.ts';
import type {
  BrandingConfig,
  BusinessInfo,
  CmsNavMenuItem,
  CmsPageSection,
  CmsServiceItem,
  RatingSummaryConfig,
  SeoConfig,
  ThemeConfig,
} from '../../src/types/cms.ts';

export const adminRouter = express.Router();

adminRouter.use(requireAuth);
adminRouter.use(requireCsrfHeader);

// 1. Overview & Draft Bundle
adminRouter.get('/overview', (req, res) => {
  const servicesCount = (db.prepare('SELECT COUNT(*) as c FROM services_items').get() as any).c;
  const albumsCount = (db.prepare('SELECT COUNT(*) as c FROM gallery_albums').get() as any).c;
  const photosCount = (db.prepare('SELECT COUNT(*) as c FROM gallery_photos').get() as any).c;
  const mediaCount = (db.prepare('SELECT COUNT(*) as c FROM media_assets').get() as any).c;
  const pendingReviews = (
    db.prepare("SELECT COUNT(*) as c FROM reviews_testimonials WHERE status = 'pending'").get() as any
  ).c;
  const totalReviews = (db.prepare('SELECT COUNT(*) as c FROM reviews_testimonials').get() as any).c;
  const newEnquiries = (
    db.prepare("SELECT COUNT(*) as c FROM contact_enquiries WHERE status = 'New'").get() as any
  ).c;
  const totalEnquiries = (db.prepare('SELECT COUNT(*) as c FROM contact_enquiries').get() as any).c;
  const usersCount = (db.prepare('SELECT COUNT(*) as c FROM admin_users').get() as any).c;

  const recentLogs = db
    .prepare('SELECT id, user_email, user_role, action, entity_type, summary, created_at FROM activity_logs ORDER BY created_at DESC LIMIT 8')
    .all();

  res.json({
    stats: {
      servicesCount,
      albumsCount,
      photosCount,
      mediaCount,
      pendingReviews,
      totalReviews,
      newEnquiries,
      totalEnquiries,
      usersCount,
    },
    hasUnpublishedChanges: hasUnpublishedChanges(),
    role: req.adminUser!.role,
    recentLogs,
  });
});

adminRouter.get('/draft-bundle', (req, res) => {
  const bundle = getSiteBundle('preview');
  const securitySettings =
    req.adminUser!.role === 'super_admin' ? getConfigEntry('security_settings', 'preview') : null;
  res.json({ bundle, securitySettings });
});

// 2. Site Configuration (Draft edits for Branding, Theme, Business Info, SEO, Rating Summary, Overseas Data, Security)
adminRouter.put('/config/:key', (req, res) => {
  const key = sanitizePlainText(req.params.key, 40);
  const allowedKeys = [
    'branding',
    'theme',
    'business_info',
    'seo',
    'rating_summary',
    'overseas_data',
    'security_settings',
  ];
  if (!allowedKeys.includes(key)) {
    res.status(400).json({ error: 'Unknown configuration key.' });
    return;
  }

  if ((key === 'security_settings' || key === 'theme') && req.adminUser!.role !== 'super_admin') {
    res.status(403).json({ error: 'Only Super Admins can modify theme tokens or security settings.' });
    return;
  }

  const previous = getConfigEntry<any>(key, 'preview');
  const payload = req.body || {};
  let sanitized: any = payload;

  if (key === 'branding') {
    const b = payload as Partial<BrandingConfig>;
    const protectedMediaChanged =
      (b.logoUrl !== undefined && b.logoUrl !== previous.logoUrl) ||
      (b.overseasLogoUrl !== undefined && b.overseasLogoUrl !== previous.overseasLogoUrl) ||
      (b.faviconUrl !== undefined && b.faviconUrl !== previous.faviconUrl) ||
      (b.mainHeroImageUrl !== undefined && b.mainHeroImageUrl !== previous.mainHeroImageUrl) ||
      (b.overseasHeroImageUrl !== undefined && b.overseasHeroImageUrl !== previous.overseasHeroImageUrl);

    if (protectedMediaChanged && req.adminUser!.role !== 'super_admin') {
      res.status(403).json({ error: 'Only Super Admins can change site logos, favicon, or hero images.' });
      return;
    }

    sanitized = {
      siteName: sanitizePlainText(b.siteName ?? previous.siteName, 80),
      overseasName: sanitizePlainText(b.overseasName ?? previous.overseasName, 80),
      tagline: sanitizePlainText(b.tagline ?? previous.tagline, 120),
      overseasTagline: sanitizePlainText(b.overseasTagline ?? previous.overseasTagline, 120),
      logoUrl: sanitizeUrl(b.logoUrl ?? previous.logoUrl, previous.logoUrl),
      overseasLogoUrl: sanitizeUrl(
        b.overseasLogoUrl ?? previous.overseasLogoUrl,
        previous.overseasLogoUrl || '/assets/aistudio/TRIVENI_OVERSEAS_LOGO__5fd6ae04.jpeg'
      ),
      faviconUrl: sanitizeUrl(b.faviconUrl ?? previous.faviconUrl, previous.faviconUrl),
      mainHeroImageUrl: sanitizeUrl(b.mainHeroImageUrl ?? previous.mainHeroImageUrl, previous.mainHeroImageUrl),
      overseasHeroImageUrl: sanitizeUrl(b.overseasHeroImageUrl ?? previous.overseasHeroImageUrl, previous.overseasHeroImageUrl),
      chairmanImageUrl: sanitizeUrl(b.chairmanImageUrl ?? previous.chairmanImageUrl, previous.chairmanImageUrl),
      promoBannerEnabled: Boolean(b.promoBannerEnabled ?? previous.promoBannerEnabled),
      promoBannerText: sanitizePlainText(b.promoBannerText ?? previous.promoBannerText, 240),
      promoBannerCtaLabel: sanitizePlainText(b.promoBannerCtaLabel ?? previous.promoBannerCtaLabel, 60),
      promoBannerCtaHref: sanitizeUrl(b.promoBannerCtaHref ?? previous.promoBannerCtaHref, '#contact'),
      popupEnabled: Boolean(b.popupEnabled ?? previous.popupEnabled),
      popupTitle: sanitizePlainText(b.popupTitle ?? previous.popupTitle, 140),
      popupBody: sanitizePlainText(b.popupBody ?? previous.popupBody, 600),
      popupCtaLabel: sanitizePlainText(b.popupCtaLabel ?? previous.popupCtaLabel, 60),
      popupCtaHref: sanitizeUrl(b.popupCtaHref ?? previous.popupCtaHref, '#contact'),
    } satisfies BrandingConfig;
  } else if (key === 'theme') {
    const t = payload as Partial<ThemeConfig>;
    sanitized = {
      primaryColor: sanitizePlainText(t.primaryColor ?? previous.primaryColor, 32) || '#0a2463',
      accentColor: sanitizePlainText(t.accentColor ?? previous.accentColor, 32) || '#d4af37',
      overseasAccentColor: sanitizePlainText(t.overseasAccentColor ?? previous.overseasAccentColor, 32) || '#047857',
      darkBackgroundColor: sanitizePlainText(t.darkBackgroundColor ?? previous.darkBackgroundColor, 32) || '#000000',
      lightBackgroundColor: sanitizePlainText(t.lightBackgroundColor ?? previous.lightBackgroundColor, 32) || '#f8fafc',
      headingFont: sanitizePlainText(t.headingFont ?? previous.headingFont, 60) || 'Poppins',
      bodyFont: sanitizePlainText(t.bodyFont ?? previous.bodyFont, 60) || 'Inter',
      defaultMode: t.defaultMode === 'dark' ? 'dark' : 'light',
    } satisfies ThemeConfig;
  } else if (key === 'business_info') {
    const info = payload as Partial<BusinessInfo>;
    sanitized = {
      phones: Array.isArray(info.phones)
        ? info.phones.slice(0, 4).map((p) => ({
            label: sanitizePlainText(p.label, 40),
            raw: sanitizePlainText(p.raw, 30),
          }))
        : previous.phones,
      whatsappNumber: sanitizePlainText(info.whatsappNumber ?? previous.whatsappNumber, 30).replace(/[^\d]/g, ''),
      email: sanitizePlainText(info.email ?? previous.email, 160),
      address: sanitizePlainText(info.address ?? previous.address, 500),
      landmark: sanitizePlainText(info.landmark ?? previous.landmark, 240),
      hours: sanitizePlainText(info.hours ?? previous.hours, 180),
      establishedYear: sanitizePlainText(info.establishedYear ?? previous.establishedYear, 10),
      googleMapEmbedUrl: sanitizeUrl(info.googleMapEmbedUrl ?? previous.googleMapEmbedUrl, previous.googleMapEmbedUrl),
      googleMapLink: sanitizeUrl(info.googleMapLink ?? previous.googleMapLink, previous.googleMapLink),
      socialLinks: {
        facebook: sanitizeUrl(info.socialLinks?.facebook ?? previous.socialLinks?.facebook ?? '', ''),
        instagram: sanitizeUrl(info.socialLinks?.instagram ?? previous.socialLinks?.instagram ?? '', ''),
        linkedin: sanitizeUrl(info.socialLinks?.linkedin ?? previous.socialLinks?.linkedin ?? '', ''),
        youtube: sanitizeUrl(info.socialLinks?.youtube ?? previous.socialLinks?.youtube ?? '', ''),
      },
      footerAbout: sanitizePlainText(info.footerAbout ?? previous.footerAbout, 600),
      footerSubAbout: sanitizePlainText(info.footerSubAbout ?? previous.footerSubAbout, 600),
      copyrightMain: sanitizePlainText(info.copyrightMain ?? previous.copyrightMain, 180),
      copyrightOverseas: sanitizePlainText(info.copyrightOverseas ?? previous.copyrightOverseas, 180),
    } satisfies BusinessInfo;
  } else if (key === 'seo') {
    const s = payload as Partial<SeoConfig>;
    sanitized = {
      mainTitle: sanitizePlainText(s.mainTitle ?? previous.mainTitle, 140),
      mainDescription: sanitizePlainText(s.mainDescription ?? previous.mainDescription, 320),
      overseasTitle: sanitizePlainText(s.overseasTitle ?? previous.overseasTitle, 140),
      overseasDescription: sanitizePlainText(s.overseasDescription ?? previous.overseasDescription, 320),
      ogImageUrl: sanitizeUrl(s.ogImageUrl ?? previous.ogImageUrl, previous.ogImageUrl),
    } satisfies SeoConfig;
  } else if (key === 'rating_summary') {
    const r = payload as Partial<RatingSummaryConfig>;
    const avg = Math.min(5, Math.max(1, Number(r.averageRating ?? previous.averageRating)));
    const count = Math.max(0, Math.round(Number(r.totalReviewsCount ?? previous.totalReviewsCount)));
    sanitized = {
      overrideEnabled: Boolean(r.overrideEnabled ?? previous.overrideEnabled),
      averageRating: Number.isFinite(avg) ? Number(avg.toFixed(1)) : 5.0,
      totalReviewsCount: Number.isFinite(count) ? count : 0,
      summaryHeadline: sanitizePlainText(r.summaryHeadline ?? previous.summaryHeadline, 240),
    } satisfies RatingSummaryConfig;
  } else if (key === 'security_settings') {
    const timeout = Math.min(480, Math.max(5, Math.round(Number(payload.sessionTimeoutMinutes || 60))));
    const maxFails = Math.min(15, Math.max(3, Math.round(Number(payload.maxFailedAttempts || 5))));
    const lockMins = Math.min(120, Math.max(5, Math.round(Number(payload.lockoutMinutes || 15))));
    sanitized = {
      sessionTimeoutMinutes: timeout,
      maxFailedAttempts: maxFails,
      lockoutMinutes: lockMins,
    };
  } else if (key === 'overseas_data') {
    const o = payload as any;
    sanitized = {
      destinations: Array.isArray(o.destinations)
        ? o.destinations.slice(0, 20).map((d: any) => ({
            code: sanitizePlainText(d.code, 10).toUpperCase(),
            name: sanitizePlainText(d.name, 80),
            flag: sanitizePlainText(d.flag, 12),
            popularCourses: sanitizePlainText(d.popularCourses, 240),
            intakes: sanitizePlainText(d.intakes, 160),
            postStudyWork: sanitizePlainText(d.postStudyWork, 200),
            topUniversities: Array.isArray(d.topUniversities)
              ? d.topUniversities.slice(0, 10).map((u: any) => sanitizePlainText(u, 140)).filter(Boolean)
              : [],
            placeholderNotice: sanitizePlainText(d.placeholderNotice, 180),
          }))
        : previous.destinations,
      processSteps: Array.isArray(o.processSteps)
        ? o.processSteps.slice(0, 15).map((s: any, idx: number) => ({
            step: sanitizePlainText(s.step, 10) || String(idx + 1).padStart(2, '0'),
            title: sanitizePlainText(s.title, 140),
            desc: sanitizePlainText(s.desc, 500),
            note: sanitizePlainText(s.note, 180),
          }))
        : previous.processSteps,
      partnersTitle: sanitizePlainText(o.partnersTitle ?? previous.partnersTitle, 140),
      partnersDesc: sanitizePlainText(o.partnersDesc ?? previous.partnersDesc, 600),
      scholarshipsTitle: sanitizePlainText(o.scholarshipsTitle ?? previous.scholarshipsTitle, 140),
      scholarshipsDesc: sanitizePlainText(o.scholarshipsDesc ?? previous.scholarshipsDesc, 600),
    };
  }

  const now = new Date().toISOString();
  const json = JSON.stringify(sanitized);

  if (key === 'security_settings') {
    db.prepare('UPDATE site_config SET draft_json = ?, published_json = ?, updated_by = ?, updated_at = ? WHERE key = ?').run(
      json,
      json,
      req.adminUser!.email,
      now,
      key
    );
  } else {
    db.prepare('UPDATE site_config SET draft_json = ?, updated_by = ?, updated_at = ? WHERE key = ?').run(
      json,
      req.adminUser!.email,
      now,
      key
    );
    markUnpublishedChanges(true);
  }

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'site_config',
    entityId: key,
    summary: `Updated ${key.replace('_', ' ')} settings (draft)`,
    previousSnapshot: previous,
    newSnapshot: sanitized,
  });

  res.json({ ok: true, data: sanitized, hasUnpublishedChanges: hasUnpublishedChanges() });
});

// 3. Publish All Drafts Instantly
adminRouter.post('/publish', (req, res) => {
  const beforeSnapshot = captureFullCmsSnapshot();
  publishAllDraftsToLive(req.adminUser!.email);
  const afterSnapshot = captureFullCmsSnapshot();

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'publish',
    entityType: 'full_site',
    entityId: 'snapshot',
    summary: 'Published all draft changes live to Triveni Groups & Triveni Overseas',
    previousSnapshot: beforeSnapshot,
    newSnapshot: afterSnapshot,
  });

  res.json({ ok: true, publishedAt: new Date().toISOString(), hasUnpublishedChanges: false });
});

// 4. Pages & Sections CRUD + Reorder
adminRouter.get('/sections', (_req, res) => {
  const rows = db.prepare('SELECT * FROM pages_sections ORDER BY sort_order ASC').all() as any[];
  res.json({ sections: rows.map((r) => JSON.parse(r.draft_json)) });
});

adminRouter.post('/sections', (req, res) => {
  const siteScope = req.body?.siteScope === 'overseas' ? 'overseas' : 'main';
  const pageSlug = sanitizePlainText(req.body?.pageSlug || 'home', 80).toLowerCase().replace(/[^a-z0-9-_]/g, '-') || 'home';
  const sectionType = ['hero', 'counters', 'divisions', 'about', 'contact', 'custom_banner', 'custom_page'].includes(
    req.body?.sectionType
  )
    ? req.body.sectionType
    : 'custom_banner';
  const title = sanitizePlainText(req.body?.title, 160);
  const subtitle = sanitizePlainText(req.body?.subtitle, 240);

  if (!title) {
    res.status(400).json({ error: 'Section title is required.' });
    return;
  }

  const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM pages_sections').get() as any).m;
  const id = newId('sec');
  const sectionKey = sanitizePlainText(req.body?.sectionKey || id, 80);
  const now = new Date().toISOString();

  const sec: CmsPageSection = {
    id,
    siteScope,
    pageSlug,
    sectionKey,
    sectionType,
    title,
    subtitle,
    sortOrder: Number(maxSort) + 1,
    isVisible: req.body?.isVisible !== false,
    content: {
      body: sanitizeRichText(req.body?.content?.body || '', 8000),
      ctaLabel: sanitizePlainText(req.body?.content?.ctaLabel || '', 60),
      ctaHref: sanitizeUrl(req.body?.content?.ctaHref || '#contact', '#contact'),
      imageUrl: sanitizeUrl(req.body?.content?.imageUrl || '', ''),
      ...req.body?.content,
    },
  };

  const json = JSON.stringify(sec);
  db.prepare(
    `INSERT INTO pages_sections (id, site_scope, page_slug, section_key, section_type, title, subtitle, sort_order, is_visible, draft_json, published_json, status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', 'draft', ?)`
  ).run(id, siteScope, pageSlug, sectionKey, sectionType, title, subtitle, sec.sortOrder, sec.isVisible ? 1 : 0, json, now);

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'pages_sections',
    entityId: id,
    summary: `Added section "${title}" (${siteScope})`,
    previousSnapshot: { id },
    newSnapshot: sec,
  });

  res.status(201).json({ section: sec });
});

adminRouter.put('/sections/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM pages_sections WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Section not found.' });
    return;
  }

  const prevDraft = JSON.parse(row.draft_json) as CmsPageSection;
  const updated: CmsPageSection = {
    ...prevDraft,
    siteScope: req.body?.siteScope === 'overseas' ? 'overseas' : req.body?.siteScope === 'main' ? 'main' : prevDraft.siteScope,
    pageSlug: req.body?.pageSlug ? sanitizePlainText(req.body.pageSlug, 80) : prevDraft.pageSlug,
    title: req.body?.title !== undefined ? sanitizePlainText(req.body.title, 160) : prevDraft.title,
    subtitle: req.body?.subtitle !== undefined ? sanitizePlainText(req.body.subtitle, 240) : prevDraft.subtitle,
    isVisible: req.body?.isVisible !== undefined ? Boolean(req.body.isVisible) : prevDraft.isVisible,
    sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : prevDraft.sortOrder,
    content: req.body?.content !== undefined ? req.body.content : prevDraft.content,
  };

  if (updated.content?.body) {
    updated.content.body = sanitizeRichText(updated.content.body, 8000);
  }
  if (updated.content?.ctaHref) {
    updated.content.ctaHref = sanitizeUrl(updated.content.ctaHref, '#contact');
  }
  if (updated.content?.imageUrl) {
    updated.content.imageUrl = sanitizeUrl(updated.content.imageUrl, '');
  }

  const now = new Date().toISOString();
  const json = JSON.stringify(updated);
  db.prepare(
    `UPDATE pages_sections SET site_scope = ?, page_slug = ?, title = ?, subtitle = ?, sort_order = ?, is_visible = ?, draft_json = ?, status = 'draft', updated_at = ? WHERE id = ?`
  ).run(updated.siteScope, updated.pageSlug, updated.title, updated.subtitle, updated.sortOrder, updated.isVisible ? 1 : 0, json, now, id);

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'pages_sections',
    entityId: id,
    summary: `Edited section "${updated.title}"`,
    previousSnapshot: row,
    newSnapshot: updated,
  });

  res.json({ section: updated });
});

adminRouter.delete('/sections/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM pages_sections WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Section not found.' });
    return;
  }

  db.prepare('DELETE FROM pages_sections WHERE id = ?').run(id);
  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'pages_sections',
    entityId: id,
    summary: `Removed section "${row.title}"`,
    previousSnapshot: row,
  });

  res.json({ ok: true });
});

// 5. Navigation Menus CRUD
adminRouter.get('/menus', (_req, res) => {
  const rows = db.prepare('SELECT * FROM navigation_menus ORDER BY sort_order ASC').all() as any[];
  res.json({ menus: rows.map((r) => JSON.parse(r.draft_json)) });
});

adminRouter.post('/menus', (req, res) => {
  const siteScope = req.body?.siteScope === 'overseas' ? 'overseas' : 'main';
  const location = req.body?.location === 'footer' ? 'footer' : 'header';
  const label = sanitizePlainText(req.body?.label, 60);
  const href = sanitizeUrl(req.body?.href, '#home');
  if (!label) {
    res.status(400).json({ error: 'Menu label is required.' });
    return;
  }

  const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM navigation_menus').get() as any).m;
  const id = newId('nav');
  const now = new Date().toISOString();
  const menu: CmsNavMenuItem = {
    id,
    siteScope,
    location,
    label,
    href,
    isExternalSite: Boolean(req.body?.isExternalSite),
    sortOrder: Number(maxSort) + 1,
    isVisible: req.body?.isVisible !== false,
  };
  const json = JSON.stringify(menu);
  db.prepare(
    `INSERT INTO navigation_menus (id, site_scope, location, label, href, is_external_site, sort_order, is_visible, draft_json, published_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)`
  ).run(id, siteScope, location, label, href, menu.isExternalSite ? 1 : 0, menu.sortOrder, menu.isVisible ? 1 : 0, json, now);

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'navigation_menus',
    entityId: id,
    summary: `Added menu link "${label}" (${siteScope})`,
    previousSnapshot: { id },
    newSnapshot: menu,
  });

  res.status(201).json({ menu });
});

adminRouter.put('/menus/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM navigation_menus WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Menu item not found.' });
    return;
  }
  const prev = JSON.parse(row.draft_json) as CmsNavMenuItem;
  const updated: CmsNavMenuItem = {
    ...prev,
    label: req.body?.label !== undefined ? sanitizePlainText(req.body.label, 60) : prev.label,
    href: req.body?.href !== undefined ? sanitizeUrl(req.body.href, prev.href) : prev.href,
    isExternalSite: req.body?.isExternalSite !== undefined ? Boolean(req.body.isExternalSite) : prev.isExternalSite,
    isVisible: req.body?.isVisible !== undefined ? Boolean(req.body.isVisible) : prev.isVisible,
    sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : prev.sortOrder,
  };

  const now = new Date().toISOString();
  const json = JSON.stringify(updated);
  db.prepare(
    `UPDATE navigation_menus SET label = ?, href = ?, is_external_site = ?, sort_order = ?, is_visible = ?, draft_json = ?, updated_at = ? WHERE id = ?`
  ).run(updated.label, updated.href, updated.isExternalSite ? 1 : 0, updated.sortOrder, updated.isVisible ? 1 : 0, json, now, id);

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'navigation_menus',
    entityId: id,
    summary: `Updated menu link "${updated.label}"`,
    previousSnapshot: row,
    newSnapshot: updated,
  });

  res.json({ menu: updated });
});

adminRouter.delete('/menus/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM navigation_menus WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Menu item not found.' });
    return;
  }
  db.prepare('DELETE FROM navigation_menus WHERE id = ?').run(id);
  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'navigation_menus',
    entityId: id,
    summary: `Deleted menu link "${row.label}"`,
    previousSnapshot: row,
  });
  res.json({ ok: true });
});

// 6. Services / Items CRUD + Duplicate
adminRouter.get('/services', (_req, res) => {
  const rows = db.prepare('SELECT * FROM services_items ORDER BY sort_order ASC').all() as any[];
  res.json({ services: rows.map((r) => JSON.parse(r.draft_json)) });
});

adminRouter.post('/services', (req, res) => {
  const title = sanitizePlainText(req.body?.title, 120);
  const description = sanitizePlainText(req.body?.description, 2000);
  if (!title || !description) {
    res.status(400).json({ error: 'Title and description are required.' });
    return;
  }

  const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM services_items').get() as any).m;
  const nextOrder = Number(maxSort) + 1;
  const id = newId('svc');
  const now = new Date().toISOString();

  const item: CmsServiceItem = {
    id,
    siteScope: req.body?.siteScope === 'overseas' ? 'overseas' : 'main',
    number: sanitizePlainText(req.body?.number, 10) || String(nextOrder + 1).padStart(2, '0'),
    title,
    subtitle: sanitizePlainText(req.body?.subtitle, 120),
    description,
    price: sanitizePlainText(req.body?.price, 60),
    discountPrice: sanitizePlainText(req.body?.discountPrice, 60),
    category: sanitizePlainText(req.body?.category, 60) || 'Consultancy',
    tags: Array.isArray(req.body?.tags)
      ? req.body.tags.slice(0, 10).map((t: any) => sanitizePlainText(t, 40)).filter(Boolean)
      : [],
    availabilityStatus: ['Available', 'Limited Seats', 'Upcoming', 'Paused'].includes(req.body?.availabilityStatus)
      ? req.body.availabilityStatus
      : 'Available',
    isFeatured: Boolean(req.body?.isFeatured),
    images: Array.isArray(req.body?.images)
      ? req.body.images.slice(0, 8).map((u: any) => sanitizeUrl(u, '')).filter(Boolean)
      : [],
    buttonText: sanitizePlainText(req.body?.buttonText, 50) || 'Learn More',
    actionType: ['college-modal', 'enquiry', 'overseas-scroll'].includes(req.body?.actionType)
      ? req.body.actionType
      : 'enquiry',
    collegeType: req.body?.collegeType === 'medical' ? 'medical' : req.body?.collegeType === 'engineering' ? 'engineering' : undefined,
    highlights: Array.isArray(req.body?.highlights)
      ? req.body.highlights.slice(0, 8).map((h: any) => sanitizePlainText(h, 120)).filter(Boolean)
      : [],
    sortOrder: nextOrder,
    isVisible: req.body?.isVisible !== false,
  };

  const json = JSON.stringify(item);
  db.prepare(
    `INSERT INTO services_items (
      id, site_scope, number, title, subtitle, description, price, discount_price, category, tags_json,
      availability_status, is_featured, images_json, button_text, action_type, college_type, highlights_json,
      sort_order, is_visible, draft_json, published_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)`
  ).run(
    item.id,
    item.siteScope,
    item.number,
    item.title,
    item.subtitle,
    item.description,
    item.price,
    item.discountPrice,
    item.category,
    JSON.stringify(item.tags),
    item.availabilityStatus,
    item.isFeatured ? 1 : 0,
    JSON.stringify(item.images),
    item.buttonText,
    item.actionType,
    item.collegeType || null,
    JSON.stringify(item.highlights),
    item.sortOrder,
    item.isVisible ? 1 : 0,
    json,
    now
  );

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'services_items',
    entityId: id,
    summary: `Created service/item "${title}"`,
    previousSnapshot: { id },
    newSnapshot: item,
  });

  res.status(201).json({ service: item });
});

adminRouter.put('/services/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM services_items WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Service/item not found.' });
    return;
  }

  const prev = JSON.parse(row.draft_json) as CmsServiceItem;
  const updated: CmsServiceItem = {
    ...prev,
    siteScope: req.body?.siteScope === 'overseas' ? 'overseas' : req.body?.siteScope === 'main' ? 'main' : prev.siteScope,
    number: req.body?.number !== undefined ? sanitizePlainText(req.body.number, 10) : prev.number,
    title: req.body?.title !== undefined ? sanitizePlainText(req.body.title, 120) : prev.title,
    subtitle: req.body?.subtitle !== undefined ? sanitizePlainText(req.body.subtitle, 120) : prev.subtitle,
    description: req.body?.description !== undefined ? sanitizePlainText(req.body.description, 2000) : prev.description,
    price: req.body?.price !== undefined ? sanitizePlainText(req.body.price, 60) : prev.price,
    discountPrice: req.body?.discountPrice !== undefined ? sanitizePlainText(req.body.discountPrice, 60) : prev.discountPrice,
    category: req.body?.category !== undefined ? sanitizePlainText(req.body.category, 60) : prev.category,
    tags: Array.isArray(req.body?.tags)
      ? req.body.tags.slice(0, 10).map((t: any) => sanitizePlainText(t, 40)).filter(Boolean)
      : prev.tags,
    availabilityStatus: ['Available', 'Limited Seats', 'Upcoming', 'Paused'].includes(req.body?.availabilityStatus)
      ? req.body.availabilityStatus
      : prev.availabilityStatus,
    isFeatured: req.body?.isFeatured !== undefined ? Boolean(req.body.isFeatured) : prev.isFeatured,
    images: Array.isArray(req.body?.images)
      ? req.body.images.slice(0, 8).map((u: any) => sanitizeUrl(u, '')).filter(Boolean)
      : prev.images,
    buttonText: req.body?.buttonText !== undefined ? sanitizePlainText(req.body.buttonText, 50) : prev.buttonText,
    actionType: ['college-modal', 'enquiry', 'overseas-scroll'].includes(req.body?.actionType)
      ? req.body.actionType
      : prev.actionType,
    highlights: Array.isArray(req.body?.highlights)
      ? req.body.highlights.slice(0, 8).map((h: any) => sanitizePlainText(h, 120)).filter(Boolean)
      : prev.highlights,
    sortOrder: req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : prev.sortOrder,
    isVisible: req.body?.isVisible !== undefined ? Boolean(req.body.isVisible) : prev.isVisible,
  };

  const now = new Date().toISOString();
  const json = JSON.stringify(updated);
  db.prepare(
    `UPDATE services_items SET
      site_scope = ?, number = ?, title = ?, subtitle = ?, description = ?, price = ?, discount_price = ?,
      category = ?, tags_json = ?, availability_status = ?, is_featured = ?, images_json = ?,
      button_text = ?, action_type = ?, highlights_json = ?, sort_order = ?, is_visible = ?, draft_json = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    updated.siteScope,
    updated.number,
    updated.title,
    updated.subtitle,
    updated.description,
    updated.price,
    updated.discountPrice,
    updated.category,
    JSON.stringify(updated.tags),
    updated.availabilityStatus,
    updated.isFeatured ? 1 : 0,
    JSON.stringify(updated.images),
    updated.buttonText,
    updated.actionType,
    JSON.stringify(updated.highlights),
    updated.sortOrder,
    updated.isVisible ? 1 : 0,
    json,
    now,
    id
  );

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'services_items',
    entityId: id,
    summary: `Updated service/item "${updated.title}"`,
    previousSnapshot: row,
    newSnapshot: updated,
  });

  res.json({ service: updated });
});

adminRouter.post('/services/:id/duplicate', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM services_items WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Service/item not found.' });
    return;
  }

  const orig = JSON.parse(row.draft_json) as CmsServiceItem;
  const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM services_items').get() as any).m;
  const nextOrder = Number(maxSort) + 1;
  const newServiceId = newId('svc');
  const now = new Date().toISOString();

  const copy: CmsServiceItem = {
    ...orig,
    id: newServiceId,
    title: `${orig.title} (Copy)`,
    number: String(nextOrder + 1).padStart(2, '0'),
    sortOrder: nextOrder,
    isFeatured: false,
  };

  const json = JSON.stringify(copy);
  db.prepare(
    `INSERT INTO services_items (
      id, site_scope, number, title, subtitle, description, price, discount_price, category, tags_json,
      availability_status, is_featured, images_json, button_text, action_type, college_type, highlights_json,
      sort_order, is_visible, draft_json, published_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)`
  ).run(
    copy.id,
    copy.siteScope,
    copy.number,
    copy.title,
    copy.subtitle,
    copy.description,
    copy.price,
    copy.discountPrice,
    copy.category,
    JSON.stringify(copy.tags),
    copy.availabilityStatus,
    0,
    JSON.stringify(copy.images),
    copy.buttonText,
    copy.actionType,
    copy.collegeType || null,
    JSON.stringify(copy.highlights),
    copy.sortOrder,
    copy.isVisible ? 1 : 0,
    json,
    now
  );

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'services_items',
    entityId: newServiceId,
    summary: `Duplicated service "${orig.title}"`,
    previousSnapshot: { id: newServiceId },
    newSnapshot: copy,
  });

  res.status(201).json({ service: copy });
});

adminRouter.delete('/services/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM services_items WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Service/item not found.' });
    return;
  }
  db.prepare('DELETE FROM services_items WHERE id = ?').run(id);
  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'services_items',
    entityId: id,
    summary: `Deleted service/item "${row.title}"`,
    previousSnapshot: row,
  });
  res.json({ ok: true });
});

// 7. Gallery Albums & Photos (Drag & Drop Reorder, Cover, Show/Hide)
adminRouter.get('/gallery', (_req, res) => {
  const bundle = getSiteBundle('preview');
  res.json({ albums: bundle.albums });
});

adminRouter.post('/gallery/albums', (req, res) => {
  const title = sanitizePlainText(req.body?.title, 120);
  if (!title) {
    res.status(400).json({ error: 'Album title is required.' });
    return;
  }
  const maxSort = (db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM gallery_albums').get() as any).m;
  const id = newId('alb');
  const now = new Date().toISOString();
  const album = {
    id,
    siteScope: req.body?.siteScope === 'overseas' ? 'overseas' : 'main',
    title,
    category: sanitizePlainText(req.body?.category, 60) || 'General',
    description: sanitizePlainText(req.body?.description, 500),
    coverMediaId: req.body?.coverMediaId ? sanitizePlainText(req.body.coverMediaId, 64) : null,
    coverUrl: sanitizeUrl(req.body?.coverUrl || '', ''),
    isVisible: req.body?.isVisible !== false,
    sortOrder: Number(maxSort) + 1,
  };
  const json = JSON.stringify(album);
  db.prepare(
    `INSERT INTO gallery_albums (id, site_scope, title, category, description, cover_media_id, cover_url, is_visible, sort_order, draft_json, published_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)`
  ).run(
    id,
    album.siteScope,
    album.title,
    album.category,
    album.description,
    album.coverMediaId,
    album.coverUrl,
    album.isVisible ? 1 : 0,
    album.sortOrder,
    json,
    now
  );

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'gallery_albums',
    entityId: id,
    summary: `Created gallery album "${title}"`,
    previousSnapshot: { id },
    newSnapshot: album,
  });

  res.status(201).json({ album: { ...album, photos: [] } });
});

adminRouter.put('/gallery/albums/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Album not found.' });
    return;
  }
  const prev = JSON.parse(row.draft_json);
  const updated = {
    ...prev,
    siteScope: req.body?.siteScope === 'overseas' ? 'overseas' : req.body?.siteScope === 'main' ? 'main' : prev.siteScope,
    title: req.body?.title !== undefined ? sanitizePlainText(req.body.title, 120) : prev.title,
    category: req.body?.category !== undefined ? sanitizePlainText(req.body.category, 60) : prev.category,
    description: req.body?.description !== undefined ? sanitizePlainText(req.body.description, 500) : prev.description,
    coverMediaId: req.body?.coverMediaId !== undefined ? req.body.coverMediaId : prev.coverMediaId,
    coverUrl: req.body?.coverUrl !== undefined ? sanitizeUrl(req.body.coverUrl, '') : prev.coverUrl,
    isVisible: req.body?.isVisible !== undefined ? Boolean(req.body.isVisible) : prev.isVisible,
  };
  const now = new Date().toISOString();
  const json = JSON.stringify(updated);
  db.prepare(
    `UPDATE gallery_albums SET site_scope = ?, title = ?, category = ?, description = ?, cover_media_id = ?, cover_url = ?, is_visible = ?, draft_json = ?, updated_at = ? WHERE id = ?`
  ).run(updated.siteScope, updated.title, updated.category, updated.description, updated.coverMediaId || null, updated.coverUrl, updated.isVisible ? 1 : 0, json, now, id);

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'gallery_albums',
    entityId: id,
    summary: `Updated album "${updated.title}"`,
    previousSnapshot: row,
    newSnapshot: updated,
  });

  res.json({ album: updated });
});

adminRouter.delete('/gallery/albums/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Album not found.' });
    return;
  }
  db.prepare('DELETE FROM gallery_albums WHERE id = ?').run(id);
  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'gallery_albums',
    entityId: id,
    summary: `Deleted album "${row.title}"`,
    previousSnapshot: row,
  });
  res.json({ ok: true });
});

adminRouter.post('/gallery/photos', (req, res) => {
  const albumId = sanitizePlainText(req.body?.albumId, 64);
  const album = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(albumId) as any;
  if (!album) {
    res.status(404).json({ error: 'Target album not found.' });
    return;
  }
  const url = sanitizeUrl(req.body?.url, '');
  if (!url) {
    res.status(400).json({ error: 'Valid image URL is required.' });
    return;
  }

  const maxSort = (
    db.prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM gallery_photos WHERE album_id = ?').get(albumId) as any
  ).m;

  const id = newId('gph');
  const now = new Date().toISOString();
  const photo = {
    id,
    albumId,
    mediaId: req.body?.mediaId ? sanitizePlainText(req.body.mediaId, 64) : null,
    url,
    title: sanitizePlainText(req.body?.title, 140) || 'Gallery Photo',
    caption: sanitizePlainText(req.body?.caption, 400),
    category: sanitizePlainText(req.body?.category, 60) || 'counselling',
    altText: sanitizePlainText(req.body?.altText, 240) || sanitizePlainText(req.body?.title, 140) || 'Triveni photo',
    sortOrder: Number(maxSort) + 1,
    isVisible: req.body?.isVisible !== false,
  };
  const json = JSON.stringify(photo);
  db.prepare(
    `INSERT INTO gallery_photos (id, album_id, media_id, url, title, caption, category, alt_text, sort_order, is_visible, draft_json, published_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', ?)`
  ).run(id, albumId, photo.mediaId, photo.url, photo.title, photo.caption, photo.category, photo.altText, photo.sortOrder, photo.isVisible ? 1 : 0, json, now);

  // Set album cover automatically if empty
  if (!album.cover_url) {
    const albDraft = JSON.parse(album.draft_json);
    albDraft.coverUrl = photo.url;
    albDraft.coverMediaId = photo.mediaId;
    db.prepare('UPDATE gallery_albums SET cover_url = ?, cover_media_id = ?, draft_json = ?, updated_at = ? WHERE id = ?').run(
      photo.url,
      photo.mediaId,
      JSON.stringify(albDraft),
      now,
      albumId
    );
  }

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'gallery_photos',
    entityId: id,
    summary: `Added photo "${photo.title}" to album "${album.title}"`,
    previousSnapshot: { id },
    newSnapshot: photo,
  });

  res.status(201).json({ photo });
});

adminRouter.put('/gallery/photos/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM gallery_photos WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Gallery photo not found.' });
    return;
  }
  const prev = JSON.parse(row.draft_json);
  const updated = {
    ...prev,
    title: req.body?.title !== undefined ? sanitizePlainText(req.body.title, 140) : prev.title,
    caption: req.body?.caption !== undefined ? sanitizePlainText(req.body.caption, 400) : prev.caption,
    category: req.body?.category !== undefined ? sanitizePlainText(req.body.category, 60) : prev.category,
    altText: req.body?.altText !== undefined ? sanitizePlainText(req.body.altText, 240) : prev.altText,
    isVisible: req.body?.isVisible !== undefined ? Boolean(req.body.isVisible) : prev.isVisible,
  };
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE gallery_photos SET title = ?, caption = ?, category = ?, alt_text = ?, is_visible = ?, draft_json = ?, updated_at = ? WHERE id = ?`
  ).run(updated.title, updated.caption, updated.category, updated.altText, updated.isVisible ? 1 : 0, JSON.stringify(updated), now, id);

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'gallery_photos',
    entityId: id,
    summary: `Updated photo "${updated.title}"`,
    previousSnapshot: row,
    newSnapshot: updated,
  });
  res.json({ photo: updated });
});

adminRouter.post('/gallery/reorder', (req, res) => {
  const albumId = sanitizePlainText(req.body?.albumId, 64);
  const orderedIds = Array.isArray(req.body?.photoIds) ? req.body.photoIds.map((x: any) => sanitizePlainText(x, 64)) : [];
  if (!albumId || orderedIds.length === 0) {
    res.status(400).json({ error: 'Album ID and ordered photo IDs are required.' });
    return;
  }

  const prevRows = db.prepare('SELECT id, sort_order, draft_json FROM gallery_photos WHERE album_id = ?').all(albumId) as any[];
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    orderedIds.forEach((pid: string, idx: number) => {
      const existing = prevRows.find((r) => r.id === pid);
      if (existing) {
        const draft = JSON.parse(existing.draft_json);
        draft.sortOrder = idx;
        db.prepare('UPDATE gallery_photos SET sort_order = ?, draft_json = ?, updated_at = ? WHERE id = ? AND album_id = ?').run(
          idx,
          JSON.stringify(draft),
          now,
          pid,
          albumId
        );
      }
    });
  });
  tx();

  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'gallery_photos',
    entityId: albumId,
    summary: `Reordered ${orderedIds.length} photos in gallery`,
    previousSnapshot: prevRows,
    newSnapshot: orderedIds,
  });

  res.json({ ok: true });
});

adminRouter.delete('/gallery/photos/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM gallery_photos WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  db.prepare('DELETE FROM gallery_photos WHERE id = ?').run(id);
  markUnpublishedChanges(true);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'gallery_photos',
    entityId: id,
    summary: `Removed photo "${row.title}" from gallery`,
    previousSnapshot: row,
  });
  res.json({ ok: true });
});

// 8. Ratings & Reviews Moderation + Manual Testimonials
adminRouter.get('/reviews', (_req, res) => {
  const rows = db.prepare('SELECT * FROM reviews_testimonials ORDER BY created_at DESC').all() as any[];
  res.json({
    reviews: rows.map((r) => ({
      id: r.id,
      siteScope: r.site_scope,
      authorName: r.author_name,
      authorLocation: r.author_location,
      authorRole: r.author_role,
      service: r.service,
      rating: r.rating,
      comment: r.comment,
      adminReply: r.admin_reply,
      status: r.status,
      isManual: Boolean(r.is_manual),
      createdAt: r.created_at,
    })),
    ratingSummary: getConfigEntry<RatingSummaryConfig>('rating_summary', 'preview'),
  });
});

adminRouter.post('/reviews', (req, res) => {
  const authorName = sanitizePlainText(req.body?.authorName, 100);
  const comment = sanitizePlainText(req.body?.comment, 1200);
  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body?.rating || 5))));
  if (!authorName || !comment) {
    res.status(400).json({ error: 'Author name and testimonial text are required.' });
    return;
  }

  const id = newId('rev');
  const now = new Date().toISOString();
  const siteScope = req.body?.siteScope === 'overseas' ? 'overseas' : 'main';
  const status = ['pending', 'approved', 'hidden'].includes(req.body?.status) ? req.body.status : 'approved';
  const authorLocation = sanitizePlainText(req.body?.authorLocation, 100);
  const authorRole = sanitizePlainText(req.body?.authorRole, 100) || 'Student / Parent';
  const service = sanitizePlainText(req.body?.service, 100) || 'General Advisory';
  const adminReply = sanitizePlainText(req.body?.adminReply, 600);

  db.prepare(
    `INSERT INTO reviews_testimonials (id, site_scope, author_name, author_location, author_role, service, rating, comment, admin_reply, status, is_manual, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(id, siteScope, authorName, authorLocation, authorRole, service, rating, comment, adminReply, status, now, now);

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'reviews_testimonials',
    entityId: id,
    summary: `Added manual testimonial by ${authorName}`,
    previousSnapshot: { id },
  });

  res.status(201).json({
    review: {
      id,
      siteScope,
      authorName,
      authorLocation,
      authorRole,
      service,
      rating,
      comment,
      adminReply,
      status,
      isManual: true,
      createdAt: now,
    },
  });
});

adminRouter.patch('/reviews/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM reviews_testimonials WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }

  const status = ['pending', 'approved', 'hidden'].includes(req.body?.status) ? req.body.status : row.status;
  const adminReply =
    req.body?.adminReply !== undefined ? sanitizePlainText(req.body.adminReply, 800) : row.admin_reply;
  const comment = req.body?.comment !== undefined ? sanitizePlainText(req.body.comment, 1200) : row.comment;
  const rating =
    req.body?.rating !== undefined
      ? Math.min(5, Math.max(1, Math.round(Number(req.body.rating))))
      : row.rating;
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE reviews_testimonials SET status = ?, admin_reply = ?, comment = ?, rating = ?, updated_at = ? WHERE id = ?`
  ).run(status, adminReply, comment, rating, now, id);

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'reviews_testimonials',
    entityId: id,
    summary: `Moderated review by ${row.author_name} (${status})`,
    previousSnapshot: row,
  });

  res.json({ ok: true });
});

adminRouter.delete('/reviews/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const row = db.prepare('SELECT * FROM reviews_testimonials WHERE id = ?').get(id) as any;
  if (!row) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  db.prepare('DELETE FROM reviews_testimonials WHERE id = ?').run(id);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'reviews_testimonials',
    entityId: id,
    summary: `Deleted review by ${row.author_name}`,
    previousSnapshot: row,
  });
  res.json({ ok: true });
});

// 9. Client Enquiries Inbox
adminRouter.get('/enquiries', (_req, res) => {
  const rows = db.prepare('SELECT * FROM contact_enquiries ORDER BY created_at DESC').all() as any[];
  res.json({
    enquiries: rows.map((r) => ({
      id: r.id,
      siteScope: r.site_scope,
      name: r.name,
      phone: r.phone,
      email: r.email,
      service: r.service,
      message: r.message,
      status: r.status,
      createdAt: r.created_at,
    })),
  });
});

adminRouter.patch('/enquiries/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const status = ['New', 'Contacted', 'Enrolled', 'Closed'].includes(req.body?.status) ? req.body.status : null;
  if (!status) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const existing = db.prepare('SELECT * FROM contact_enquiries WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  db.prepare('UPDATE contact_enquiries SET status = ? WHERE id = ?').run(status, id);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'contact_enquiries',
    entityId: id,
    summary: `Marked enquiry from ${existing.name} as ${status}`,
  });
  res.json({ ok: true });
});

adminRouter.delete('/enquiries/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const existing = db.prepare('SELECT * FROM contact_enquiries WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  db.prepare('DELETE FROM contact_enquiries WHERE id = ?').run(id);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'contact_enquiries',
    entityId: id,
    summary: `Deleted enquiry from ${existing.name}`,
  });
  res.json({ ok: true });
});

// 10. User & Role Management (Super Admin ONLY)
adminRouter.get('/users', requireSuperAdmin, (_req, res) => {
  const rows = db
    .prepare('SELECT id, name, email, role, two_factor_enabled, is_active, last_login_at, created_at FROM admin_users ORDER BY created_at ASC')
    .all() as any[];

  res.json({
    users: rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      twoFactorEnabled: Boolean(u.two_factor_enabled),
      isActive: Boolean(u.is_active),
      lastLoginAt: u.last_login_at,
      createdAt: u.created_at,
    })),
  });
});

adminRouter.post('/users', requireSuperAdmin, async (req, res) => {
  const name = sanitizePlainText(req.body?.name, 100);
  const email = sanitizePlainText(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const role = req.body?.role === 'super_admin' ? 'super_admin' : 'editor';

  if (!name || !isValidEmail(email)) {
    res.status(400).json({ error: 'Valid name and email are required.' });
    return;
  }
  const pwdIssue = isStrongPassword(password);
  if (pwdIssue) {
    res.status(400).json({ error: pwdIssue });
    return;
  }

  const existing = db.prepare('SELECT id FROM admin_users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An admin user with that email already exists.' });
    return;
  }

  const id = newId('usr');
  const now = new Date().toISOString();
  const hash = await hashPassword(password);

  db.prepare(
    `INSERT INTO admin_users (id, name, email, password_hash, role, two_factor_enabled, is_active, failed_attempts, locked_until, last_login_at, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 1, 0, NULL, NULL, ?)`
  ).run(id, name, email, hash, role, now);

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'create',
    entityType: 'admin_users',
    entityId: id,
    summary: `Created ${role} account for ${email}`,
  });

  res.status(201).json({
    user: { id, name, email, role, twoFactorEnabled: false, isActive: true, lastLoginAt: null, createdAt: now },
  });
});

adminRouter.patch('/users/:id', requireSuperAdmin, (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const target = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as any;
  if (!target) {
    res.status(404).json({ error: 'Admin user not found.' });
    return;
  }

  if (id === req.adminUser!.id && (req.body?.isActive === false || req.body?.role === 'editor')) {
    res.status(400).json({ error: 'You cannot deactivate or demote your own Super Admin account.' });
    return;
  }

  const nextRole = req.body?.role === 'super_admin' || req.body?.role === 'editor' ? req.body.role : target.role;
  const nextActive = req.body?.isActive !== undefined ? (req.body.isActive ? 1 : 0) : target.is_active;

  db.prepare('UPDATE admin_users SET role = ?, is_active = ? WHERE id = ?').run(nextRole, nextActive, id);
  if (!nextActive) {
    db.prepare('DELETE FROM admin_sessions WHERE user_id = ?').run(id);
  }

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'security',
    entityType: 'admin_users',
    entityId: id,
    summary: `Updated permissions for ${target.email} (role: ${nextRole}, active: ${Boolean(nextActive)})`,
  });

  res.json({ ok: true });
});

adminRouter.delete('/users/:id', requireSuperAdmin, (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  if (id === req.adminUser!.id) {
    res.status(400).json({ error: 'You cannot delete your own active account.' });
    return;
  }
  const target = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as any;
  if (!target) {
    res.status(404).json({ error: 'Admin user not found.' });
    return;
  }
  db.prepare('DELETE FROM admin_users WHERE id = ?').run(id);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'admin_users',
    entityId: id,
    summary: `Deleted admin user ${target.email}`,
  });
  res.json({ ok: true });
});

// 11. SMTP Test & System Setup Info (Super Admin ONLY)
adminRouter.post('/security/test-smtp', requireSuperAdmin, async (req, res) => {
  const targetEmail = sanitizePlainText(req.body?.email, 160) || req.adminUser!.email;
  const result = await sendSmtpTestEmail(targetEmail);
  res.status(result.sent ? 200 : 400).json(result);
});

adminRouter.get('/setup-info', requireSuperAdmin, (_req, res) => {
  res.json({
    smtpConfigured: isSmtpConfigured(),
    uploadDir: pathInfo(UPLOAD_DIR),
    databaseType: 'SQLite (WAL Mode, Parameterized Prepared Statements)',
    envChecklist: [
      { key: 'APP_URL', configured: Boolean(process.env.APP_URL), purpose: 'Hosted app URL for callbacks & links' },
      { key: 'DATABASE_PATH', configured: true, purpose: 'SQLite database file path (default ./data/triveni.db)' },
      { key: 'UPLOAD_DIR', configured: true, purpose: 'Local media upload storage directory (default ./uploads)' },
      { key: 'SESSION_TIMEOUT_MINUTES', configured: true, purpose: 'Idle session expiration window (default 60)' },
      { key: 'SMTP_HOST', configured: Boolean(process.env.SMTP_HOST), purpose: 'SMTP server hostname for 6-digit Email 2FA' },
      { key: 'SMTP_PORT', configured: Boolean(process.env.SMTP_PORT), purpose: 'SMTP port (587 STARTTLS or 465 SSL)' },
      { key: 'SMTP_USER', configured: Boolean(process.env.SMTP_USER), purpose: 'SMTP username / sender login' },
      { key: 'SMTP_PASS', configured: Boolean(process.env.SMTP_PASS), purpose: 'SMTP password / app-specific secret' },
      { key: 'SMTP_FROM', configured: Boolean(process.env.SMTP_FROM), purpose: 'Sender email address shown on 2FA codes' },
    ],
  });
});

function pathInfo(p: string) {
  return p.split(/[\\/]/).slice(-1)[0] || 'uploads';
}

// 12. Activity Log & One-Click Restore
adminRouter.get('/activity', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 120')
    .all() as any[];

  res.json({
    logs: rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userEmail: r.user_email,
      userRole: r.user_role,
      action: r.action,
      entityType: r.entity_type,
      entityId: r.entity_id,
      summary: r.summary,
      hasSnapshot: Boolean(r.previous_snapshot_json),
      previousSnapshot: r.previous_snapshot_json ? r.previous_snapshot_json.slice(0, 600) : null,
      newSnapshot: r.new_snapshot_json ? r.new_snapshot_json.slice(0, 600) : null,
      restoredAt: r.restored_at,
      createdAt: r.created_at,
    })),
  });
});

adminRouter.post('/activity/:id/restore', requireSuperAdmin, (req, res) => {
  try {
    const id = sanitizePlainText(req.params.id, 64);
    const result = restoreFromActivityLog(id, req.adminUser!);
    res.json({ ok: true, message: result.summary });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Unable to restore snapshot.' });
  }
});
