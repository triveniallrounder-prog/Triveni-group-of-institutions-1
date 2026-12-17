import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  BrandingConfig,
  BusinessInfo,
  CmsNavMenuItem,
  CmsPageSection,
  CmsServiceItem,
  GalleryAlbum,
  GalleryPhotoItem,
  RatingSummaryConfig,
  ReviewItem,
  SeoConfig,
  SiteBundle,
  ThemeConfig,
} from '../src/types/cms.ts';

const DB_PATH = path.resolve(process.env.DATABASE_PATH || './data/triveni.db');
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');
export const SEED_UPLOAD_DIR = path.join(UPLOAD_DIR, 'seed');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(SEED_UPLOAD_DIR, { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Copy static generated image assets into /uploads/seed on boot so CMS/Media Library manages them seamlessly
function ensureSeedImages() {
  const srcDir = path.resolve('src/assets/images');
  if (!fs.existsSync(srcDir)) return;
  const files = fs.readdirSync(srcDir);
  for (const file of files) {
    if (/\.(jpg|jpeg|png|webp)$/i.test(file)) {
      const dest = path.join(SEED_UPLOAD_DIR, file);
      if (!fs.existsSync(dest)) {
        fs.copyFileSync(path.join(srcDir, file), dest);
      }
    }
  }
}

export function initDatabaseSchema() {
  ensureSeedImages();

  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('super_admin', 'editor')),
      two_factor_enabled INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      last_login_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      last_active_at TEXT NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      used_at TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS site_config (
      key TEXT PRIMARY KEY,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      updated_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pages_sections (
      id TEXT PRIMARY KEY,
      site_scope TEXT NOT NULL CHECK(site_scope IN ('main', 'overseas')),
      page_slug TEXT NOT NULL,
      section_key TEXT NOT NULL,
      section_type TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS navigation_menus (
      id TEXT PRIMARY KEY,
      site_scope TEXT NOT NULL CHECK(site_scope IN ('main', 'overseas')),
      location TEXT NOT NULL CHECK(location IN ('header', 'footer')),
      label TEXT NOT NULL,
      href TEXT NOT NULL,
      is_external_site INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services_items (
      id TEXT PRIMARY KEY,
      site_scope TEXT NOT NULL CHECK(site_scope IN ('main', 'overseas')),
      number TEXT NOT NULL DEFAULT '01',
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      price TEXT NOT NULL DEFAULT '',
      discount_price TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Consultancy',
      tags_json TEXT NOT NULL DEFAULT '[]',
      availability_status TEXT NOT NULL DEFAULT 'Available',
      is_featured INTEGER NOT NULL DEFAULT 0,
      images_json TEXT NOT NULL DEFAULT '[]',
      button_text TEXT NOT NULL DEFAULT 'Learn More',
      action_type TEXT NOT NULL DEFAULT 'enquiry',
      college_type TEXT,
      highlights_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      local_url TEXT NOT NULL,
      drive_file_id TEXT,
      drive_web_link TEXT,
      source_type TEXT NOT NULL CHECK(source_type IN ('upload', 'google_photos', 'seed')),
      mime_type TEXT NOT NULL,
      width INTEGER,
      height INTEGER,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      alt_text TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      uploaded_by_email TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_albums (
      id TEXT PRIMARY KEY,
      site_scope TEXT NOT NULL CHECK(site_scope IN ('main', 'overseas')),
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      description TEXT NOT NULL DEFAULT '',
      cover_media_id TEXT,
      cover_url TEXT NOT NULL DEFAULT '',
      is_visible INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gallery_photos (
      id TEXT PRIMARY KEY,
      album_id TEXT NOT NULL,
      media_id TEXT,
      url TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      caption TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'counselling',
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      draft_json TEXT NOT NULL,
      published_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (album_id) REFERENCES gallery_albums(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews_testimonials (
      id TEXT PRIMARY KEY,
      site_scope TEXT NOT NULL CHECK(site_scope IN ('main', 'overseas')),
      author_name TEXT NOT NULL,
      author_location TEXT NOT NULL DEFAULT '',
      author_role TEXT NOT NULL DEFAULT '',
      service TEXT NOT NULL DEFAULT 'General Advisory',
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      admin_reply TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('pending', 'approved', 'hidden')) DEFAULT 'approved',
      is_manual INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      user_email TEXT NOT NULL,
      user_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      previous_snapshot_json TEXT,
      new_snapshot_json TEXT,
      restored_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_enquiries (
      id TEXT PRIMARY KEY,
      site_scope TEXT NOT NULL CHECK(site_scope IN ('main', 'overseas')),
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      service TEXT NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cms_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  seedInitialContent();
  ensureOverseasLogoDefault();
  ensureGalleryAndSampleRatingsV2();
}

function ensureOverseasLogoDefault() {
  const row = db
    .prepare('SELECT draft_json, published_json FROM site_config WHERE key = ?')
    .get('branding') as { draft_json: string; published_json: string } | undefined;
  if (!row) return;
  const draft = JSON.parse(row.draft_json);
  const published = JSON.parse(row.published_json);
  const defaultUrl = '/assets/aistudio/TRIVENI_OVERSEAS_LOGO__5fd6ae04.jpeg';
  let changed = false;
  if (!draft.overseasLogoUrl) {
    draft.overseasLogoUrl = defaultUrl;
    changed = true;
  }
  if (!published.overseasLogoUrl) {
    published.overseasLogoUrl = defaultUrl;
    changed = true;
  }
  if (changed) {
    db.prepare('UPDATE site_config SET draft_json = ?, published_json = ? WHERE key = ?').run(
      JSON.stringify(draft),
      JSON.stringify(published),
      'branding'
    );
  }
}

function ensureGalleryAndSampleRatingsV2() {
  const migrated = db
    .prepare('SELECT value FROM cms_meta WHERE key = ?')
    .get('migration_gallery_and_ratings_v2') as { value: string } | undefined;
  if (migrated?.value === '1') {
    return;
  }

  const now = new Date().toISOString();

  // 1. Remove auto-seeded stock photos so Gallery starts clean without images until Admin uploads photos
  db.prepare("DELETE FROM gallery_photos WHERE id IN ('g-1', 'g-2', 'g-3', 'g-4')").run();

  const mainAlbum = db
    .prepare('SELECT id, draft_json, published_json FROM gallery_albums WHERE id = ?')
    .get('album-life-at-triveni') as { id: string; draft_json: string; published_json: string } | undefined;
  if (mainAlbum) {
    const d = JSON.parse(mainAlbum.draft_json);
    const p = JSON.parse(mainAlbum.published_json);
    const nextTitle = 'Campus & Career Chronicle';
    const nextDesc =
      'Curated showcase spaces for Guntur counseling milestones, academic seminars, and career events.';
    d.title = d.title === 'Life at Triveni' ? nextTitle : d.title;
    p.title = p.title === 'Life at Triveni' ? nextTitle : p.title;
    if (d.coverUrl?.startsWith('/uploads/seed/')) {
      d.coverUrl = '';
      d.coverMediaId = undefined;
    }
    if (p.coverUrl?.startsWith('/uploads/seed/')) {
      p.coverUrl = '';
      p.coverMediaId = undefined;
    }
    d.description = nextDesc;
    p.description = nextDesc;
    db.prepare(
      'UPDATE gallery_albums SET title = ?, description = ?, cover_media_id = NULL, cover_url = ?, draft_json = ?, published_json = ?, updated_at = ? WHERE id = ?'
    ).run(p.title, nextDesc, '', JSON.stringify(d), JSON.stringify(p), now, 'album-life-at-triveni');
  }

  const overseasAlbumObj = {
    id: 'album-overseas-diaries',
    siteScope: 'overseas',
    title: 'Global University & Visa Gallery',
    category: 'Global Campuses',
    description:
      'Dedicated collection frames for international campus visits, visa approval celebrations, and pre-departure orientations.',
    coverMediaId: undefined,
    coverUrl: '',
    isVisible: true,
    sortOrder: 1,
  };
  db.prepare(
    `INSERT OR IGNORE INTO gallery_albums (id, site_scope, title, category, description, cover_media_id, cover_url, is_visible, sort_order, draft_json, published_json, updated_at)
     VALUES (?, ?, ?, ?, ?, NULL, '', 1, ?, ?, ?, ?)`
  ).run(
    overseasAlbumObj.id,
    'overseas',
    overseasAlbumObj.title,
    overseasAlbumObj.category,
    overseasAlbumObj.description,
    1,
    JSON.stringify(overseasAlbumObj),
    JSON.stringify(overseasAlbumObj),
    now
  );

  // 2. Ensure gallery page_sections exist for both sites with distinct heading names
  const gallerySections: CmsPageSection[] = [
    {
      id: 'sec-main-gallery',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-gallery',
      sectionType: 'custom_banner',
      title: 'Campus & Career Chronicle',
      subtitle: 'Curated Visual Archive',
      sortOrder: 3,
      isVisible: true,
      content: {
        description:
          'Dedicated showcase spaces for student counseling milestones, convocation events, and career workshops in Guntur.',
      },
    },
    {
      id: 'sec-overseas-gallery',
      siteScope: 'overseas',
      pageSlug: 'home',
      sectionKey: 'overseas-gallery',
      sectionType: 'custom_banner',
      title: 'Global University & Visa Gallery',
      subtitle: 'International Student Showcase',
      sortOrder: 1,
      isVisible: true,
      content: {
        description:
          'Curated showcase collections for partner university visits, visa success stories, and pre-departure briefings.',
      },
    },
  ];
  const insertSec = db.prepare(`
    INSERT OR IGNORE INTO pages_sections (id, site_scope, page_slug, section_key, section_type, title, subtitle, sort_order, is_visible, draft_json, published_json, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'published', ?)
  `);
  for (const sec of gallerySections) {
    const json = JSON.stringify(sec);
    insertSec.run(sec.id, sec.siteScope, sec.pageSlug, sec.sectionKey, sec.sectionType, sec.title, sec.subtitle, sec.sortOrder, json, json, now);
  }

  // 3. Ensure Overseas header nav includes Gallery
  const ovGalleryMenu: CmsNavMenuItem = {
    id: 'nav-ov-gallery',
    siteScope: 'overseas',
    location: 'header',
    label: 'Gallery',
    href: '#overseas-gallery',
    isExternalSite: false,
    sortOrder: 4,
    isVisible: true,
  };
  const ovGalleryJson = JSON.stringify(ovGalleryMenu);
  db.prepare(
    `INSERT OR IGNORE INTO navigation_menus (id, site_scope, location, label, href, is_external_site, sort_order, is_visible, draft_json, published_json, updated_at)
     VALUES (?, 'overseas', 'header', ?, ?, 0, 4, 1, ?, ?, ?)`
  ).run(ovGalleryMenu.id, ovGalleryMenu.label, ovGalleryMenu.href, ovGalleryJson, ovGalleryJson, now);
  db.prepare("UPDATE navigation_menus SET sort_order = 5 WHERE id = 'nav-ov-5'").run();

  // 4. Add rich sample ratings across BOTH Triveni Groups and Triveni Overseas
  const extraReviews: Omit<ReviewItem, 'createdAt'>[] = [
    {
      id: 't-m-3',
      siteScope: 'main',
      authorName: 'Srinivasa Rao Ch.',
      authorLocation: 'Tenali, Andhra Pradesh',
      authorRole: 'Parent of B.Tech Scholar',
      service: 'Education Loans',
      rating: 5,
      comment:
        'We needed an urgent non-collateral education loan for my daughter’s engineering degree. Triveni Groups coordinated directly with the bank and completed the entire documentation cleanly in 10 days.',
      adminReply: 'Happy to assist your family, Srinivasa Rao garu!',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-4',
      siteScope: 'main',
      authorName: 'Harika Nallamothu',
      authorLocation: 'Bengaluru / Guntur',
      authorRole: 'Software Analyst',
      service: 'ITC & MNC Job Placements',
      rating: 5,
      comment:
        'Their resume review and mock technical interviews prepared me thoroughly. Within three weeks of registering with the placement desk, I cleared two MNC interview rounds.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-5',
      siteScope: 'main',
      authorName: 'Prakash Varma M.',
      authorLocation: 'Narasaraopet, AP',
      authorRole: 'Engineering Aspirant',
      service: 'Engineering Admissions',
      rating: 4,
      comment:
        'Transparent fee breakdown and helpful college comparisons across AP and Telangana. They listened patiently to our budget and rank preferences before shortlisting options.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-6',
      siteScope: 'main',
      authorName: 'Lakshmi Narayana K.',
      authorLocation: 'Ongole, AP',
      authorRole: 'Family Member',
      service: 'Marriage Bureau',
      rating: 5,
      comment:
        'Very respectful and confidential matchmaking support. Every profile shared with our family was thoroughly verified and aligned with our preferences.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-3',
      siteScope: 'overseas',
      authorName: 'Ananya Kothapalli',
      authorLocation: 'Manchester, United Kingdom',
      authorRole: 'MSc Business Analytics Student',
      service: 'Triveni Overseas - UK',
      rating: 5,
      comment:
        'Secured an offer from a Russell Group university along with a £4,000 merit scholarship. Triveni Overseas guided my SOP drafts and UK Tier-4 visa filing smoothly.',
      adminReply: 'Congratulations on the scholarship, Ananya!',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-4',
      siteScope: 'overseas',
      authorName: 'Karthikeya Varma',
      authorLocation: 'Toronto, Canada',
      authorRole: 'Post-Graduate AI Diploma',
      service: 'Triveni Overseas - Canada',
      rating: 5,
      comment:
        'From selecting an eligible DLI college in Ontario to completing GIC and SDS visa filing without a single query, the Guntur overseas counselors handled everything reliably.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-5',
      siteScope: 'overseas',
      authorName: 'Sneha Madhuri G.',
      authorLocation: 'Melbourne, Australia',
      authorRole: 'Master of IT Student',
      service: 'Triveni Overseas - Australia',
      rating: 4,
      comment:
        'Very helpful guidance on GTE documentation and OSHC health cover. They stayed in touch right until I landed in Melbourne and connected me with seniors.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-6',
      siteScope: 'overseas',
      authorName: 'Rohith Chowdary B.',
      authorLocation: 'Dublin, Ireland',
      authorRole: 'MSc Data Analytics Graduate',
      service: 'Triveni Overseas - Ireland',
      rating: 5,
      comment:
        'Applied to Dublin universities for the Autumn intake with their SOP/LOR mentoring and received two unconditional offers in just three weeks. Highly trustworthy team.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
  ];

  const insertExtraReview = db.prepare(`
    INSERT OR IGNORE INTO reviews_testimonials (id, site_scope, author_name, author_location, author_role, service, rating, comment, admin_reply, status, is_manual, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of extraReviews) {
    insertExtraReview.run(
      r.id,
      r.siteScope,
      r.authorName,
      r.authorLocation,
      r.authorRole,
      r.service,
      r.rating,
      r.comment,
      r.adminReply,
      r.status,
      r.isManual ? 1 : 0,
      now,
      now
    );
  }

  db.prepare('INSERT OR REPLACE INTO cms_meta (key, value) VALUES (?, ?)').run(
    'migration_gallery_and_ratings_v2',
    '1'
  );
}

function seedInitialContent() {
  const existingConfig = db.prepare('SELECT COUNT(*) as cnt FROM site_config').get() as { cnt: number };
  if (existingConfig.cnt > 0) {
    return;
  }

  const now = new Date().toISOString();

  const defaultBranding: BrandingConfig = {
    siteName: 'Triveni Groups',
    overseasName: 'Triveni Overseas',
    tagline: 'Guntur, AP · Since 2009',
    overseasTagline: 'Study Abroad · A Triveni Groups Portal',
    logoUrl: '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png',
    overseasLogoUrl: '/assets/aistudio/TRIVENI_OVERSEAS_LOGO__5fd6ae04.jpeg',
    faviconUrl: '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png',
    mainHeroImageUrl: '/uploads/seed/hero_educational_consultancy_1794401559206.jpg',
    overseasHeroImageUrl: '/uploads/seed/overseas_campus_global_1794401560789.jpg',
    chairmanImageUrl: '/uploads/seed/chairman_portrait_1794401558636.jpg',
    promoBannerEnabled: false,
    promoBannerText: 'Fall 2026 & Spring 2027 Overseas Admissions & AP/TS EAPCET Counseling Open!',
    promoBannerCtaLabel: 'Book Free Counselling',
    promoBannerCtaHref: '#contact',
    popupEnabled: false,
    popupTitle: 'Free 1-on-1 Admissions & Study Abroad Assessment',
    popupBody: 'Speak directly with our senior counselors in Guntur or online for Engineering, Medical, or Global University admissions.',
    popupCtaLabel: 'Schedule Now',
    popupCtaHref: '#contact',
  };

  const defaultTheme: ThemeConfig = {
    primaryColor: '#0a2463',
    accentColor: '#d4af37',
    overseasAccentColor: '#047857',
    darkBackgroundColor: '#000000',
    lightBackgroundColor: '#f8fafc',
    headingFont: 'Poppins',
    bodyFont: 'Inter',
    defaultMode: 'light',
  };

  const defaultBusinessInfo: BusinessInfo = {
    phones: [
      { label: '+91 84649 01763', raw: '+918464901763' },
      { label: '+91 92471 21563', raw: '+919247121563' },
    ],
    whatsappNumber: '918464901763',
    email: 'trivenigroups98@gmail.com',
    address:
      "Triveni Groups, Dr.No: 52-4-329, Indhrabhavanam, 1st Floor, Gunturuvarithota 3rd Line, Opp. Amma Children's Hospital Road, Guntur - 522001, Andhra Pradesh, India",
    landmark: "Opp. Amma Children's Hospital Road, Gunturuvarithota 3rd Line, Guntur",
    hours: 'Monday – Saturday: 10:00 AM – 6:00 PM (Sunday Closed)',
    establishedYear: '2009',
    googleMapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3829.414406085189!2d80.4435!3d16.3067!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a4a755d9d9fbf1b%3A0x6e6e28f11ecdc99!2sGuntur%2C%20Andhra%20Pradesh!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
    googleMapLink: 'https://maps.google.com/?q=Gunturuvarithota+Guntur',
    socialLinks: {
      facebook: '',
      instagram: '',
      linkedin: '',
      youtube: '',
    },
    footerAbout:
      'Your trusted partner for admissions, visas, career guidance, and comprehensive consultancy services across India and the world.',
    footerSubAbout:
      'Founded by Shri V. Satyanarayana (Satayam Master) in Guntur, Andhra Pradesh. Built on complete transparency, zero hidden charges, and student-first commitment.',
    copyrightMain: '© 2026 Triveni Groups. All rights reserved.',
    copyrightOverseas: '© 2026 Triveni Overseas · A Triveni Groups Enterprise.',
  };

  const defaultSeo: SeoConfig = {
    mainTitle: 'Triveni Groups × Triveni Overseas – Your Gateway to a Brighter Future',
    mainDescription:
      'Triveni Groups is a leading consultancy offering Engineering & Medical Admissions, Work Visa, ITC Jobs, Higher Studies Abroad, Marriage Bureau, Education Loans, and Social Services across India and worldwide.',
    overseasTitle: 'Triveni Overseas – Study Abroad & Global Visa Portal | Triveni Groups',
    overseasDescription:
      'End-to-end international education consultancy across 50+ countries. University shortlisting, SOP/LOR, scholarships, education loans, and visa guidance.',
    ogImageUrl: '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png',
  };

  const defaultRatingSummary: RatingSummaryConfig = {
    overrideEnabled: false,
    averageRating: 4.9,
    totalReviewsCount: 5000,
    summaryHeadline: 'Over 5000 individuals have walked through the doorway of Triveni Groups.',
  };

  const defaultOverseasData = {
    destinations: [
      {
        code: 'US',
        name: 'United States of America',
        flag: '🇺🇸',
        popularCourses: 'MS in CS/Data Science, MBA, Engineering, Healthcare',
        intakes: 'Fall (Aug/Sep), Spring (Jan), Summer',
        postStudyWork: 'Up to 3 Years (STEM OPT extension)',
        topUniversities: ['State Universities & Ivy League', 'Tech-focused Research Institutes', 'Business Schools with STEM MBA'],
        placeholderNotice: 'Official US partner universities available at consultation',
      },
      {
        code: 'UK',
        name: 'United Kingdom',
        flag: '🇬🇧',
        popularCourses: "1-Year Master's, Business Analytics, Cyber Security, Medicine",
        intakes: 'September / October & January / February',
        postStudyWork: 'Graduate Route (2 Years post-study work visa)',
        topUniversities: ['Russell Group Universities', 'London & Manchester Metro Universities', 'Specialized Technology Colleges'],
        placeholderNotice: 'Direct UK university application support',
      },
      {
        code: 'CA',
        name: 'Canada',
        flag: '🇨🇦',
        popularCourses: "Post-Graduate Diplomas, Master's in AI, Healthcare, Finance",
        intakes: 'Fall (September), Winter (January), Summer (May)',
        postStudyWork: 'PGWP up to 3 years with PR pathways',
        topUniversities: ['Designated Learning Institutions (DLI)', 'Ontario & BC Public Universities', 'Leading Applied Colleges'],
        placeholderNotice: 'Canadian DLI & SDS visa desk',
      },
      {
        code: 'AU',
        name: 'Australia',
        flag: '🇦🇺',
        popularCourses: 'IT, Nursing, Professional Accounting, Construction Management',
        intakes: 'Semester 1 (Feb/Mar) & Semester 2 (Jul/Aug)',
        postStudyWork: '2 to 4 Years Post-Study Work Rights',
        topUniversities: ['Group of Eight (Go8) & Regional Universities', 'Innovative Tech Institutions in Sydney & Melbourne'],
        placeholderNotice: 'CRICOS accredited institutional partners',
      },
      {
        code: 'DE',
        name: 'Germany',
        flag: '🇩🇪',
        popularCourses: 'Automotive, Mechanical Engineering, Mechatronics, Computer Science',
        intakes: 'Winter (October) & Summer (April)',
        postStudyWork: '18-Month Jobseeker Visa with low/zero tuition public universities',
        topUniversities: ['TU9 Technical Universities', 'Universities of Applied Sciences (Fachhochschulen)'],
        placeholderNotice: 'APS & German public university guidance',
      },
      {
        code: 'IE',
        name: 'Ireland',
        flag: '🇮🇪',
        popularCourses: 'Data Analytics, Cloud Computing, Pharmaceutical Sciences, FinTech',
        intakes: 'Autumn (September) & Spring (January)',
        postStudyWork: '2-Year Third Level Graduate Scheme (European Tech Hub)',
        topUniversities: ['Dublin & Cork National Universities', 'Institutes of Technology'],
        placeholderNotice: 'Irish institutional admissions support',
      },
    ],
    processSteps: [
      {
        step: '01',
        title: 'Free Profile Evaluation & Career Counselling',
        desc: 'Deep assessment of your academic background, test scores (IELTS/PTE/GRE), career aspirations, and financial plan to craft your personalized roadmap.',
        note: 'Triveni Overseas personalized counseling workflow',
      },
      {
        step: '02',
        title: 'University & Course Shortlisting',
        desc: 'Selecting top-tier accredited universities offering the best ROI, high employment placement rates, and generous scholarship opportunities.',
        note: 'Curated university selection criteria',
      },
      {
        step: '03',
        title: 'Application & Documentation Processing',
        desc: 'Expert assistance with drafting winning Statements of Purpose (SOP), Letters of Recommendation (LOR), CV styling, and deadline submissions.',
        note: 'Complete SOP/LOR editorial support',
      },
      {
        step: '04',
        title: 'Financial Planning, Loans & Visa Filing',
        desc: 'Guidance through bank statement verification, education loan sanctions, biometric appointments, and mock visa interview training.',
        note: 'Dedicated loan & visa mock prep',
      },
      {
        step: '05',
        title: 'Pre-Departure Briefing & On-Arrival Care',
        desc: 'Forex card setup, international SIM cards, luggage guidelines, accommodation booking assistance, and connecting with senior student alumni.',
        note: 'Pre-departure & alumni connect',
      },
    ],
    partnersTitle: 'Global Partner Universities',
    partnersDesc:
      'Triveni Overseas works directly with admissions offices and verified representative channels across North America, Europe, the UK, and Australasia.',
    scholarshipsTitle: 'Scholarships & Financial Aid',
    scholarshipsDesc:
      'Never let finances derail your ambition. We provide full guidance for international scholarships, state government overseas study schemes, and low-interest bank loans.',
  };

  const defaultSecuritySettings = {
    sessionTimeoutMinutes: Number(process.env.SESSION_TIMEOUT_MINUTES || '60'),
    maxFailedAttempts: 5,
    lockoutMinutes: 15,
  };

  const insertConfig = db.prepare(
    'INSERT INTO site_config (key, draft_json, published_json, updated_by, updated_at) VALUES (?, ?, ?, ?, ?)'
  );

  const configs: [string, unknown][] = [
    ['branding', defaultBranding],
    ['theme', defaultTheme],
    ['business_info', defaultBusinessInfo],
    ['seo', defaultSeo],
    ['rating_summary', defaultRatingSummary],
    ['overseas_data', defaultOverseasData],
    ['security_settings', defaultSecuritySettings],
  ];

  for (const [k, v] of configs) {
    const json = JSON.stringify(v);
    insertConfig.run(k, json, json, 'system_seed', now);
  }

  db.prepare('INSERT OR REPLACE INTO cms_meta (key, value) VALUES (?, ?)').run('has_unpublished_changes', '0');

  // Seed Media Assets
  const seedAssets = [
    {
      id: 'media-seed-hero',
      filename: 'hero_educational_consultancy_1794401559206.jpg',
      local_url: '/uploads/seed/hero_educational_consultancy_1794401559206.jpg',
      mime_type: 'image/jpeg',
      alt_text: 'Triveni Groups Educational Advisory and Global Admissions Hub',
      title: 'Main Hero — Educational Advisory Hub',
      source_type: 'seed',
    },
    {
      id: 'media-seed-overseas',
      filename: 'overseas_campus_global_1794401560789.jpg',
      local_url: '/uploads/seed/overseas_campus_global_1794401560789.jpg',
      mime_type: 'image/jpeg',
      alt_text: 'Triveni Overseas Global University Study Hub',
      title: 'Global University Partner Campuses',
      source_type: 'seed',
    },
    {
      id: 'media-seed-counselling',
      filename: 'gallery_student_counselling_1794401560990.jpg',
      local_url: '/uploads/seed/gallery_student_counselling_1794401560990.jpg',
      mime_type: 'image/jpeg',
      alt_text: 'Personalized Educational Counseling Session in Guntur',
      title: 'Personalized Educational Counseling',
      source_type: 'seed',
    },
    {
      id: 'media-seed-graduation',
      filename: 'gallery_visa_graduation_1794401560380.jpg',
      local_url: '/uploads/seed/gallery_visa_graduation_1794401560380.jpg',
      mime_type: 'image/jpeg',
      alt_text: 'Graduation & International Convocation Success',
      title: 'Graduation & International Convocation',
      source_type: 'seed',
    },
    {
      id: 'media-seed-chairman',
      filename: 'chairman_portrait_1794401558636.jpg',
      local_url: '/uploads/seed/chairman_portrait_1794401558636.jpg',
      mime_type: 'image/jpeg',
      alt_text: 'V. Satyanarayana (Satayam Master) - Founder & Chairman',
      title: 'Founder & Chairman Portrait',
      source_type: 'seed',
    },
  ];

  const insertMedia = db.prepare(`
    INSERT INTO media_assets (id, filename, local_url, drive_file_id, drive_web_link, source_type, mime_type, width, height, size_bytes, alt_text, title, uploaded_by_email, created_at)
    VALUES (?, ?, ?, NULL, NULL, ?, ?, NULL, NULL, 0, ?, ?, 'system@trivenigroups.in', ?)
  `);
  for (const m of seedAssets) {
    const filePath = path.join(SEED_UPLOAD_DIR, m.filename);
    const size = fs.existsSync(filePath) ? fs.statSync(filePath).size : 0;
    insertMedia.run(m.id, m.filename, m.local_url, m.source_type, m.mime_type, m.alt_text, m.title, now);
    if (size > 0) {
      db.prepare('UPDATE media_assets SET size_bytes = ? WHERE id = ?').run(size, m.id);
    }
  }

  // Seed Gallery Albums (clean photo-free collections ready for Admin uploads)
  const insertAlbum = db.prepare(`
    INSERT INTO gallery_albums (id, site_scope, title, category, description, cover_media_id, cover_url, is_visible, sort_order, draft_json, published_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const seedAlbums = [
    {
      id: 'album-life-at-triveni',
      siteScope: 'main' as const,
      title: 'Campus & Career Chronicle',
      category: 'Counseling',
      description: 'Curated showcase spaces for Guntur counseling milestones, academic seminars, and career events.',
      coverMediaId: undefined,
      coverUrl: '',
      isVisible: true,
      sortOrder: 0,
    },
    {
      id: 'album-overseas-diaries',
      siteScope: 'overseas' as const,
      title: 'Global University & Visa Gallery',
      category: 'Global Campuses',
      description: 'Dedicated collection frames for international campus visits, visa approval celebrations, and pre-departure orientations.',
      coverMediaId: undefined,
      coverUrl: '',
      isVisible: true,
      sortOrder: 1,
    },
  ];
  for (const albumDraft of seedAlbums) {
    insertAlbum.run(
      albumDraft.id,
      albumDraft.siteScope,
      albumDraft.title,
      albumDraft.category,
      albumDraft.description,
      null,
      '',
      1,
      albumDraft.sortOrder,
      JSON.stringify(albumDraft),
      JSON.stringify(albumDraft),
      now
    );
  }

  // Seed Navigation Menus
  const seedMenus: CmsNavMenuItem[] = [
    { id: 'nav-main-1', siteScope: 'main', location: 'header', label: 'Home', href: '#home', isExternalSite: false, sortOrder: 0, isVisible: true },
    { id: 'nav-main-2', siteScope: 'main', location: 'header', label: 'Our Services', href: '#services', isExternalSite: false, sortOrder: 1, isVisible: true },
    { id: 'nav-main-3', siteScope: 'main', location: 'header', label: 'Triveni Overseas', href: '/overseas', isExternalSite: true, sortOrder: 2, isVisible: true },
    { id: 'nav-main-4', siteScope: 'main', location: 'header', label: 'About Us', href: '#about', isExternalSite: false, sortOrder: 3, isVisible: true },
    { id: 'nav-main-5', siteScope: 'main', location: 'header', label: 'Gallery', href: '#gallery', isExternalSite: false, sortOrder: 4, isVisible: true },
    { id: 'nav-main-6', siteScope: 'main', location: 'header', label: 'Contact', href: '#contact', isExternalSite: false, sortOrder: 5, isVisible: true },
    { id: 'nav-ov-1', siteScope: 'overseas', location: 'header', label: 'Destinations', href: '#overseas-destinations', isExternalSite: false, sortOrder: 0, isVisible: true },
    { id: 'nav-ov-2', siteScope: 'overseas', location: 'header', label: 'Process', href: '#overseas-process', isExternalSite: false, sortOrder: 1, isVisible: true },
    { id: 'nav-ov-3', siteScope: 'overseas', location: 'header', label: 'Partners', href: '#overseas-partners', isExternalSite: false, sortOrder: 2, isVisible: true },
    { id: 'nav-ov-4', siteScope: 'overseas', location: 'header', label: 'Stories', href: '#overseas-stories', isExternalSite: false, sortOrder: 3, isVisible: true },
    { id: 'nav-ov-gallery', siteScope: 'overseas', location: 'header', label: 'Gallery', href: '#overseas-gallery', isExternalSite: false, sortOrder: 4, isVisible: true },
    { id: 'nav-ov-5', siteScope: 'overseas', location: 'header', label: 'Apply Now', href: '#overseas-contact', isExternalSite: false, sortOrder: 5, isVisible: true },
  ];
  const insertMenu = db.prepare(`
    INSERT INTO navigation_menus (id, site_scope, location, label, href, is_external_site, sort_order, is_visible, draft_json, published_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const m of seedMenus) {
    const json = JSON.stringify(m);
    insertMenu.run(m.id, m.siteScope, m.location, m.label, m.href, m.isExternalSite ? 1 : 0, m.sortOrder, 1, json, json, now);
  }

  // Seed Services
  const seedServices: CmsServiceItem[] = [
    {
      id: 'engineering-admissions',
      siteScope: 'main',
      number: '01',
      title: 'Engineering Admissions',
      subtitle: 'Top Engineering Colleges',
      description: 'Secure your seat in top engineering colleges across India and abroad. From selecting the right branch and institution to navigating entrance exams, counseling rounds, and enrollment formalities — we provide end-to-end guidance to launch your engineering career.',
      price: 'Free Initial Counselling',
      discountPrice: '',
      category: 'Admissions',
      tags: ['B.Tech', 'EAPCET', 'JEE', 'NIRF'],
      availabilityStatus: 'Available',
      isFeatured: true,
      images: ['/uploads/seed/hero_educational_consultancy_1794401559206.jpg'],
      buttonText: 'View Colleges by State',
      actionType: 'college-modal',
      collegeType: 'engineering',
      highlights: ['B.Tech / B.E. Specializations', 'Management & Convener Quota Guidance', 'JEE & State Counseling Support', 'NIRF Ranked Institutions'],
      sortOrder: 0,
      isVisible: true,
    },
    {
      id: 'medical-admissions',
      siteScope: 'main',
      number: '02',
      title: 'Medical Admissions',
      subtitle: 'Top Medical Colleges',
      description: 'Achieve your dream of becoming a doctor with expert guidance for medical college admissions. We assist with NEET counseling, seat allocation, documentation, and enrollment in premier medical institutions across India and overseas.',
      price: 'Free Initial Counselling',
      discountPrice: '',
      category: 'Admissions',
      tags: ['MBBS', 'NEET', 'NMC Approved'],
      availabilityStatus: 'Available',
      isFeatured: true,
      images: ['/uploads/seed/gallery_student_counselling_1794401560990.jpg'],
      buttonText: 'View Colleges by State',
      actionType: 'college-modal',
      collegeType: 'medical',
      highlights: ['MBBS, BDS, MD & MS Guidance', 'NEET UG / PG Seat Allocation', 'Government & Private Medical Colleges', 'Overseas NMC / WHO Approved MBBS'],
      sortOrder: 1,
      isVisible: true,
    },
    {
      id: 'work-visa',
      siteScope: 'main',
      number: '03',
      title: 'Work Visa',
      subtitle: 'Global Opportunities',
      description: 'Navigate the complex world of work visas with confidence. Our expert consultants handle documentation, filing, and follow-ups for work permits to countries across the globe, making your international career dreams a reality.',
      price: 'Custom Case Filing',
      discountPrice: '',
      category: 'Visas & Careers',
      tags: ['Work Permit', 'Europe', 'Sponsorship'],
      availabilityStatus: 'Available',
      isFeatured: false,
      images: [],
      buttonText: 'Check Eligibility',
      actionType: 'enquiry',
      highlights: ['Skilled Worker Visas', 'Employer Sponsorship Assistance', 'Filing & Document Verification', 'Pre-Interview Preparation'],
      sortOrder: 2,
      isVisible: true,
    },
    {
      id: 'itc-mnc-jobs',
      siteScope: 'main',
      number: '04',
      title: 'ITC & MNC Job Placements',
      subtitle: 'Connecting Skilled Professionals',
      description: 'Connecting skilled professionals with leading ITC & MNC companies. We bridge the gap between talent and opportunity, providing end-to-end placement support including interview preparation, resume building, and documentation assistance for top corporate positions.',
      price: 'Career Desk Support',
      discountPrice: '',
      category: 'Visas & Careers',
      tags: ['ITC', 'MNC', 'Placements'],
      availabilityStatus: 'Available',
      isFeatured: false,
      images: [],
      buttonText: 'Connect With Recruiter',
      actionType: 'enquiry',
      highlights: ['Resume Re-engineering', 'Technical Mock Interviews', 'Leading MNC Tie-ups', 'Corporate Onboarding Support'],
      sortOrder: 3,
      isVisible: true,
    },
    {
      id: 'higher-studies-abroad',
      siteScope: 'overseas',
      number: '05',
      title: 'Higher Studies in Abroad',
      subtitle: 'World-Class Education',
      description: 'Pursue your higher education dreams at prestigious universities around the world. From university selection and application processing to visa assistance and pre-departure orientation, we make studying abroad effortless.',
      price: 'Zero Processing Fee*',
      discountPrice: '',
      category: 'Study Abroad',
      tags: ['USA', 'UK', 'Canada', 'Australia', 'Germany'],
      availabilityStatus: 'Available',
      isFeatured: true,
      images: ['/uploads/seed/overseas_campus_global_1794401560789.jpg'],
      buttonText: 'Explore Triveni Overseas',
      actionType: 'overseas-scroll',
      highlights: ['USA, UK, Canada, Australia & Europe', 'Scholarship & Loan Guidance', 'IELTS / GRE Preparation Roadmap', 'Visa Mock Interviews'],
      sortOrder: 4,
      isVisible: true,
    },
    {
      id: 'education-loans',
      siteScope: 'main',
      number: '06',
      title: 'Education Loans',
      subtitle: 'Financial Support',
      description: 'Make education affordable with our education loan assistance. We partner with leading banks and financial institutions to help you secure loans at competitive interest rates with flexible repayment options for your academic journey.',
      price: 'Bank Tie-Up Support',
      discountPrice: '',
      category: 'Admissions',
      tags: ['Loans', 'Collateral', 'Non-Collateral'],
      availabilityStatus: 'Available',
      isFeatured: false,
      images: [],
      buttonText: 'Calculate Loan Support',
      actionType: 'enquiry',
      highlights: ['Collateral & Non-Collateral Options', 'Quick Sanctioning Assistance', 'Nationalized & Private Banks', '100% Transparent Documentation'],
      sortOrder: 5,
      isVisible: true,
    },
    {
      id: 'social-service',
      siteScope: 'main',
      number: '07',
      title: 'Social Service',
      subtitle: 'Community Impact',
      description: 'Giving back to the community is at the heart of Triveni Groups. Our social service initiatives support underprivileged students, promote education awareness, and contribute to societal development through meaningful outreach programs.',
      price: 'Community Initiative',
      discountPrice: '',
      category: 'Visas & Careers',
      tags: ['Scholarships', 'Outreach', 'Mentorship'],
      availabilityStatus: 'Available',
      isFeatured: false,
      images: [],
      buttonText: 'Learn About Outreach',
      actionType: 'enquiry',
      highlights: ['Merit Scholarships for Needy Students', 'Career Awareness in Rural Schools', 'Community Mentorship Drives', 'Free Educational Guidance Camps'],
      sortOrder: 6,
      isVisible: true,
    },
    {
      id: 'marriage-bureau',
      siteScope: 'main',
      number: '08',
      title: 'Marriage Bureau',
      subtitle: 'Trusted Matchmaking',
      description: 'A discreet, authentic matrimony consultancy bringing cultured families and eligible professionals together. Built on trust, confidential verified profiles, and deep respect for traditional family values.',
      price: 'Confidential Registration',
      discountPrice: '',
      category: 'Visas & Careers',
      tags: ['Matrimony', 'Verified Profiles'],
      availabilityStatus: 'Available',
      isFeatured: false,
      images: [],
      buttonText: 'Register Profile',
      actionType: 'enquiry',
      highlights: ['100% Verified Profiles', 'Confidential Family Service', 'Professional & Overseas Matches', 'Personalized Matchmaking Support'],
      sortOrder: 7,
      isVisible: true,
    },
  ];

  const insertService = db.prepare(`
    INSERT INTO services_items (
      id, site_scope, number, title, subtitle, description, price, discount_price, category, tags_json,
      availability_status, is_featured, images_json, button_text, action_type, college_type, highlights_json,
      sort_order, is_visible, draft_json, published_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const s of seedServices) {
    const json = JSON.stringify(s);
    insertService.run(
      s.id,
      s.siteScope,
      s.number,
      s.title,
      s.subtitle,
      s.description,
      s.price,
      s.discountPrice,
      s.category,
      JSON.stringify(s.tags),
      s.availabilityStatus,
      s.isFeatured ? 1 : 0,
      JSON.stringify(s.images),
      s.buttonText,
      s.actionType,
      s.collegeType || null,
      JSON.stringify(s.highlights),
      s.sortOrder,
      s.isVisible ? 1 : 0,
      json,
      json,
      now
    );
  }

  // Seed Pages & Sections
  const seedSections: CmsPageSection[] = [
    {
      id: 'sec-main-hero',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-hero',
      sectionType: 'hero',
      title: 'Your Gateway to a Brighter Future',
      subtitle: 'Trusted Consultancy Since 2009 · Guntur, Andhra Pradesh',
      sortOrder: 0,
      isVisible: true,
      content: {
        badge: 'Trusted Consultancy Since 2009',
        headlineAccent: 'Brighter Future',
        description:
          "India's trusted multi-service consultancy for admissions, visas, abroad studies, career placements, and more — serving clients across 50+ countries worldwide.",
        primaryCta: 'Explore Our Services',
        secondaryCta: 'Contact Us',
      },
    },
    {
      id: 'sec-main-counters',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-counters',
      sectionType: 'counters',
      title: 'Consultancy Impact Metrics',
      subtitle: 'Proven numbers across India & Abroad',
      sortOrder: 1,
      isVisible: true,
      content: {
        items: [
          { value: 5000, suffix: '+', label: 'Happy Clients', sub: 'Across India & Abroad' },
          { value: 50, suffix: '+', label: 'Countries Served', sub: 'Global Reach & Network' },
          { value: 15, suffix: '+', label: 'Years of Experience', sub: 'Guiding Since 2009' },
          { value: 7, suffix: '', label: 'Core Services', sub: 'End-to-End Solutions' },
        ],
      },
    },
    {
      id: 'sec-main-divisions',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-divisions',
      sectionType: 'divisions',
      title: 'Our Unified Structure',
      subtitle: 'Two Specialized Divisions · One Trusted Legacy',
      sortOrder: 2,
      isVisible: true,
      content: {
        badge: 'Two Specialized Divisions · One Trusted Legacy',
        description:
          'Whether you are aiming for premier admissions in India, international corporate placements, or studying abroad, our two divisions work seamlessly to support your aspirations.',
      },
    },
    {
      id: 'sec-main-about',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-about',
      sectionType: 'about',
      title: 'About Triveni Groups',
      subtitle: 'Who We Are',
      sortOrder: 3,
      isVisible: true,
      content: {
        description:
          'A trusted multi-service consultancy built on integrity, expertise, and a deep commitment to helping individuals and families achieve their dreams — across India and around the world.',
        storyHeading: 'Bridging Aspiration & Opportunity Since 2009',
        storyPara1:
          "Triveni Groups was founded with a singular vision — to bridge the gap between aspiration and opportunity. What started as a small consultancy has grown into one of India's most trusted multi-service organizations, serving thousands of clients across 50+ countries.",
        storyPara2:
          "Our name 'Triveni' symbolizes the confluence of three sacred rivers, representing the coming together of knowledge, trust, and service. From engineering and medical admissions to global work visas and education loans, we stand by our clients at every step.",
        chairmanName: 'V. Satyanarayana',
        chairmanNickname: '(Satayam Master)',
        chairmanRole: 'Founder & Chairman',
        chairmanBio:
          'With a lifelong dedication to empowering communities through education and opportunity, Shri V. Satyanarayana — affectionately known as Satayam Master — founded Triveni Groups to make quality guidance accessible to every family. His vision of trust, transparency, and social responsibility continues to drive every service we offer.',
        quote: 'Every dream deserves a doorway. Triveni Groups is that doorway.',
      },
    },
    {
      id: 'sec-main-contact',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-contact',
      sectionType: 'contact',
      title: 'Contact Triveni Groups',
      subtitle: 'Get in Touch',
      sortOrder: 4,
      isVisible: true,
      content: {
        badge: 'Get in Touch',
        description:
          'Visit our Guntur office, call our counselors directly, or submit the form for a free, no-obligation consultation.',
      },
    },
    {
      id: 'sec-main-gallery',
      siteScope: 'main',
      pageSlug: 'home',
      sectionKey: 'main-gallery',
      sectionType: 'custom_banner',
      title: 'Campus & Career Chronicle',
      subtitle: 'Curated Visual Archive',
      sortOrder: 3,
      isVisible: true,
      content: {
        description:
          'Dedicated showcase spaces for student counseling milestones, convocation events, and career workshops in Guntur.',
      },
    },
    {
      id: 'sec-overseas-hero',
      siteScope: 'overseas',
      pageSlug: 'home',
      sectionKey: 'overseas-hero',
      sectionType: 'hero',
      title: 'Your Global University & Visa Gateway',
      subtitle: 'Collaborating Study Abroad Portal of Triveni Groups',
      sortOrder: 0,
      isVisible: true,
      content: {
        badge: 'Triveni Overseas',
        headlineAccent: 'Visa Gateway',
        description:
          'End-to-end international education consultancy across 50+ countries. From university shortlisting, SOP/LOR preparation, scholarships, and education loans with Triveni Groups to F1/Tier-4 visa success.',
        primaryCta: 'Explore 6 Flagship Destinations',
        secondaryCta: 'Return to Triveni Groups Main Site',
      },
    },
    {
      id: 'sec-overseas-gallery',
      siteScope: 'overseas',
      pageSlug: 'home',
      sectionKey: 'overseas-gallery',
      sectionType: 'custom_banner',
      title: 'Global University & Visa Gallery',
      subtitle: 'International Student Showcase',
      sortOrder: 1,
      isVisible: true,
      content: {
        description:
          'Curated showcase collections for partner university visits, visa success stories, and pre-departure briefings.',
      },
    },
  ];

  const insertSection = db.prepare(`
    INSERT INTO pages_sections (id, site_scope, page_slug, section_key, section_type, title, subtitle, sort_order, is_visible, draft_json, published_json, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)
  `);
  for (const sec of seedSections) {
    const json = JSON.stringify(sec);
    insertSection.run(sec.id, sec.siteScope, sec.pageSlug, sec.sectionKey, sec.sectionType, sec.title, sec.subtitle, sec.sortOrder, 1, json, json, now);
  }

  // Seed Reviews & Testimonials (both main & overseas)
  const seedReviews: Omit<ReviewItem, 'createdAt'>[] = [
    {
      id: 't-1',
      siteScope: 'main',
      authorName: 'Sai Krishna Murthy',
      authorLocation: 'Guntur, Andhra Pradesh',
      authorRole: 'Parent of B.Tech Student',
      service: 'Engineering Admissions',
      rating: 5,
      comment:
        'Satayam Master and the team at Triveni Groups gave us honest and crystal clear guidance during EAPCET counseling. They ensured my son secured CSE in a top accredited college without any stress.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-3',
      siteScope: 'main',
      authorName: 'Dr. Ramesh Babu P.',
      authorLocation: 'Vijayawada, AP',
      authorRole: 'NEET Aspirant Parent',
      service: 'Medical Admissions',
      rating: 5,
      comment:
        'Securing a medical seat is full of complexity. Triveni Groups handled our NEET counseling documentation meticulously. True professionalism and unmatched integrity in Guntur.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-3',
      siteScope: 'main',
      authorName: 'Srinivasa Rao Ch.',
      authorLocation: 'Tenali, Andhra Pradesh',
      authorRole: 'Parent of B.Tech Scholar',
      service: 'Education Loans',
      rating: 5,
      comment:
        'We needed an urgent non-collateral education loan for my daughter’s engineering degree. Triveni Groups coordinated directly with the bank and completed the entire documentation cleanly in 10 days.',
      adminReply: 'Happy to assist your family, Srinivasa Rao garu!',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-4',
      siteScope: 'main',
      authorName: 'Harika Nallamothu',
      authorLocation: 'Bengaluru / Guntur',
      authorRole: 'Software Analyst',
      service: 'ITC & MNC Job Placements',
      rating: 5,
      comment:
        'Their resume review and mock technical interviews prepared me thoroughly. Within three weeks of registering with the placement desk, I cleared two MNC interview rounds.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-5',
      siteScope: 'main',
      authorName: 'Prakash Varma M.',
      authorLocation: 'Narasaraopet, AP',
      authorRole: 'Engineering Aspirant',
      service: 'Engineering Admissions',
      rating: 4,
      comment:
        'Transparent fee breakdown and helpful college comparisons across AP and Telangana. They listened patiently to our budget and rank preferences before shortlisting options.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-m-6',
      siteScope: 'main',
      authorName: 'Lakshmi Narayana K.',
      authorLocation: 'Ongole, AP',
      authorRole: 'Family Member',
      service: 'Marriage Bureau',
      rating: 5,
      comment:
        'Very respectful and confidential matchmaking support. Every profile shared with our family was thoroughly verified and aligned with our preferences.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-2',
      siteScope: 'overseas',
      authorName: 'Divya Reddy',
      authorLocation: 'Dallas, Texas (USA)',
      authorRole: 'MS in Computer Science Graduate',
      service: 'Triveni Overseas',
      rating: 5,
      comment:
        'From university shortlisting to my F1 visa mock interview in Hyderabad, Triveni Overseas stood by me. Their documentation was flawless, and their loan assistance saved months of delay.',
      adminReply: 'Wishing you continued success in Dallas, Divya!',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-4',
      siteScope: 'overseas',
      authorName: 'K. Venkateswarlu',
      authorLocation: 'Munich, Germany',
      authorRole: 'Automotive Software Engineer',
      service: 'Work Visa & MNC Jobs',
      rating: 5,
      comment:
        'The work visa documentation and employer placement consultation through Triveni was fast and transparent. They are truly the most dependable consultants in Andhra Pradesh.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-3',
      siteScope: 'overseas',
      authorName: 'Ananya Kothapalli',
      authorLocation: 'Manchester, United Kingdom',
      authorRole: 'MSc Business Analytics Student',
      service: 'Triveni Overseas - UK',
      rating: 5,
      comment:
        'Secured an offer from a Russell Group university along with a £4,000 merit scholarship. Triveni Overseas guided my SOP drafts and UK Tier-4 visa filing smoothly.',
      adminReply: 'Congratulations on the scholarship, Ananya!',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-4',
      siteScope: 'overseas',
      authorName: 'Karthikeya Varma',
      authorLocation: 'Toronto, Canada',
      authorRole: 'Post-Graduate AI Diploma',
      service: 'Triveni Overseas - Canada',
      rating: 5,
      comment:
        'From selecting an eligible DLI college in Ontario to completing GIC and SDS visa filing without a single query, the Guntur overseas counselors handled everything reliably.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-5',
      siteScope: 'overseas',
      authorName: 'Sneha Madhuri G.',
      authorLocation: 'Melbourne, Australia',
      authorRole: 'Master of IT Student',
      service: 'Triveni Overseas - Australia',
      rating: 4,
      comment:
        'Very helpful guidance on GTE documentation and OSHC health cover. They stayed in touch right until I landed in Melbourne and connected me with seniors.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
    {
      id: 't-o-6',
      siteScope: 'overseas',
      authorName: 'Rohith Chowdary B.',
      authorLocation: 'Dublin, Ireland',
      authorRole: 'MSc Data Analytics Graduate',
      service: 'Triveni Overseas - Ireland',
      rating: 5,
      comment:
        'Applied to Dublin universities for the Autumn intake with their SOP/LOR mentoring and received two unconditional offers in just three weeks. Highly trustworthy team.',
      adminReply: '',
      status: 'approved',
      isManual: true,
    },
  ];

  const insertReview = db.prepare(`
    INSERT INTO reviews_testimonials (id, site_scope, author_name, author_location, author_role, service, rating, comment, admin_reply, status, is_manual, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of seedReviews) {
    insertReview.run(
      r.id,
      r.siteScope,
      r.authorName,
      r.authorLocation,
      r.authorRole,
      r.service,
      r.rating,
      r.comment,
      r.adminReply,
      r.status,
      r.isManual ? 1 : 0,
      now,
      now
    );
  }

  // Seed 2 Enquiries
  const insertEnquiry = db.prepare(`
    INSERT INTO contact_enquiries (id, site_scope, name, phone, email, service, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertEnquiry.run(
    'enq-seed-1',
    'main',
    'P. Venkat Rao',
    '+91 98480 12345',
    'venkat.p@gmail.com',
    'Engineering Admissions',
    'Looking for B.Tech CSE seat under management quota in Guntur/Vijayawada region.',
    'New',
    now
  );
  insertEnquiry.run(
    'enq-seed-2',
    'overseas',
    'Kavitha Devi',
    '+91 94401 67890',
    'kavitha.us@yahoo.com',
    'Triveni Overseas - USA Admissions',
    'Need F1 visa slot assistance and SOP review for Fall 2026 MS intake.',
    'Contacted',
    now
  );
}

export function markUnpublishedChanges(dirty: boolean) {
  db.prepare('INSERT OR REPLACE INTO cms_meta (key, value) VALUES (?, ?)').run(
    'has_unpublished_changes',
    dirty ? '1' : '0'
  );
}

export function hasUnpublishedChanges(): boolean {
  const row = db.prepare('SELECT value FROM cms_meta WHERE key = ?').get('has_unpublished_changes') as { value: string } | undefined;
  return row?.value === '1';
}

export function getConfigEntry<T>(key: string, mode: 'published' | 'preview'): T {
  const row = db.prepare('SELECT draft_json, published_json FROM site_config WHERE key = ?').get(key) as
    | { draft_json: string; published_json: string }
    | undefined;
  if (!row) {
    return {} as T;
  }
  const raw = mode === 'preview' ? row.draft_json : row.published_json;
  return JSON.parse(raw) as T;
}

export function getSiteBundle(mode: 'published' | 'preview'): SiteBundle {
  const col = mode === 'preview' ? 'draft_json' : 'published_json';

  const branding = getConfigEntry<BrandingConfig>('branding', mode);
  const theme = getConfigEntry<ThemeConfig>('theme', mode);
  const businessInfo = getConfigEntry<BusinessInfo>('business_info', mode);
  const seo = getConfigEntry<SeoConfig>('seo', mode);
  const ratingSummary = getConfigEntry<RatingSummaryConfig>('rating_summary', mode);
  const overseasData = getConfigEntry<SiteBundle['overseasData']>('overseas_data', mode);

  const menuRows = db.prepare(`SELECT ${col} as payload FROM navigation_menus ORDER BY sort_order ASC`).all() as { payload: string }[];
  const menus = menuRows
    .map((r) => JSON.parse(r.payload) as CmsNavMenuItem)
    .filter((m) => mode === 'preview' || m.isVisible);

  const sectionRows = db.prepare(`SELECT ${col} as payload FROM pages_sections ORDER BY sort_order ASC`).all() as { payload: string }[];
  const sections = sectionRows
    .map((r) => JSON.parse(r.payload) as CmsPageSection)
    .filter((s) => mode === 'preview' || s.isVisible);

  const serviceRows = db.prepare(`SELECT ${col} as payload FROM services_items ORDER BY sort_order ASC`).all() as { payload: string }[];
  const services = serviceRows
    .map((r) => JSON.parse(r.payload) as CmsServiceItem)
    .filter((s) => mode === 'preview' || s.isVisible);

  const albumRows = db.prepare(`SELECT ${col} as payload FROM gallery_albums ORDER BY sort_order ASC`).all() as { payload: string }[];
  const photoRows = db.prepare(`SELECT ${col} as payload FROM gallery_photos ORDER BY sort_order ASC`).all() as { payload: string }[];
  const allPhotos = photoRows
    .map((r) => JSON.parse(r.payload) as GalleryPhotoItem)
    .filter((p) => mode === 'preview' || p.isVisible);

  const albums: GalleryAlbum[] = albumRows
    .map((r) => JSON.parse(r.payload) as Omit<GalleryAlbum, 'photos'>)
    .filter((a) => mode === 'preview' || a.isVisible)
    .map((a) => ({
      ...a,
      photos: allPhotos.filter((p) => p.albumId === a.id),
    }));

  const reviewRows = db
    .prepare(
      mode === 'preview'
        ? `SELECT * FROM reviews_testimonials WHERE status != 'hidden' ORDER BY created_at DESC`
        : `SELECT * FROM reviews_testimonials WHERE status = 'approved' ORDER BY created_at DESC`
    )
    .all() as any[];

  const reviews: ReviewItem[] = reviewRows.map((r) => ({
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
  }));

  const approvedOnly = reviews.filter((r) => r.status === 'approved');
  const calculatedAvg =
    approvedOnly.length > 0
      ? Number((approvedOnly.reduce((sum, r) => sum + r.rating, 0) / approvedOnly.length).toFixed(1))
      : 5.0;

  const computedRating = {
    average: ratingSummary.overrideEnabled ? ratingSummary.averageRating : calculatedAvg,
    count: ratingSummary.overrideEnabled ? ratingSummary.totalReviewsCount : approvedOnly.length,
    headline: ratingSummary.summaryHeadline,
  };

  return {
    mode,
    hasUnpublishedChanges: hasUnpublishedChanges(),
    branding,
    theme,
    businessInfo,
    seo,
    ratingSummary,
    overseasData,
    menus,
    sections,
    services,
    albums,
    reviews,
    computedRating,
  };
}

export function publishAllDraftsToLive(adminEmail: string) {
  const now = new Date().toISOString();
  const tx = db.transaction(() => {
    db.prepare('UPDATE site_config SET published_json = draft_json, updated_by = ?, updated_at = ?').run(adminEmail, now);
    db.prepare(`UPDATE pages_sections SET published_json = draft_json, status = 'published', updated_at = ?`).run(now);
    db.prepare('UPDATE navigation_menus SET published_json = draft_json, updated_at = ?').run(now);
    db.prepare('UPDATE services_items SET published_json = draft_json, updated_at = ?').run(now);
    db.prepare('UPDATE gallery_albums SET published_json = draft_json, updated_at = ?').run(now);
    db.prepare('UPDATE gallery_photos SET published_json = draft_json, updated_at = ?').run(now);
    markUnpublishedChanges(false);
  });
  tx();
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}
