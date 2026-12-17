export type SiteScope = 'main' | 'overseas';
export type AdminRole = 'super_admin' | 'editor';
export type ReviewStatus = 'pending' | 'approved' | 'hidden';
export type EnquiryStatus = 'New' | 'Contacted' | 'Enrolled' | 'Closed';

export interface BrandingConfig {
  siteName: string;
  overseasName: string;
  tagline: string;
  overseasTagline: string;
  logoUrl: string;
  overseasLogoUrl: string;
  faviconUrl: string;
  mainHeroImageUrl: string;
  overseasHeroImageUrl: string;
  chairmanImageUrl: string;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  promoBannerCtaLabel: string;
  promoBannerCtaHref: string;
  popupEnabled: boolean;
  popupTitle: string;
  popupBody: string;
  popupCtaLabel: string;
  popupCtaHref: string;
}

export interface ThemeConfig {
  primaryColor: string;
  accentColor: string;
  overseasAccentColor: string;
  darkBackgroundColor: string;
  lightBackgroundColor: string;
  headingFont: string;
  bodyFont: string;
  defaultMode: 'light' | 'dark';
}

export interface BusinessInfo {
  phones: { label: string; raw: string }[];
  whatsappNumber: string;
  email: string;
  address: string;
  landmark: string;
  hours: string;
  establishedYear: string;
  googleMapEmbedUrl: string;
  googleMapLink: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    linkedin: string;
    youtube: string;
  };
  footerAbout: string;
  footerSubAbout: string;
  copyrightMain: string;
  copyrightOverseas: string;
}

export interface SeoConfig {
  mainTitle: string;
  mainDescription: string;
  overseasTitle: string;
  overseasDescription: string;
  ogImageUrl: string;
}

export interface RatingSummaryConfig {
  overrideEnabled: boolean;
  averageRating: number;
  totalReviewsCount: number;
  summaryHeadline: string;
}

export interface OverseasDestinationItem {
  code: string;
  name: string;
  flag: string;
  popularCourses: string;
  intakes: string;
  postStudyWork: string;
  topUniversities: string[];
  placeholderNotice: string;
}

export interface OverseasProcessStep {
  step: string;
  title: string;
  desc: string;
  note: string;
}

export interface CmsServiceItem {
  id: string;
  siteScope: SiteScope;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  price: string;
  discountPrice: string;
  category: string;
  tags: string[];
  availabilityStatus: 'Available' | 'Limited Seats' | 'Upcoming' | 'Paused';
  isFeatured: boolean;
  images: string[];
  buttonText: string;
  actionType: 'college-modal' | 'enquiry' | 'overseas-scroll';
  collegeType?: 'engineering' | 'medical';
  highlights: string[];
  sortOrder: number;
  isVisible: boolean;
}

export interface CmsNavMenuItem {
  id: string;
  siteScope: SiteScope;
  location: 'header' | 'footer';
  label: string;
  href: string;
  isExternalSite: boolean;
  sortOrder: number;
  isVisible: boolean;
}

export interface CmsPageSection {
  id: string;
  siteScope: SiteScope;
  pageSlug: string;
  sectionKey: string;
  sectionType: 'hero' | 'counters' | 'divisions' | 'about' | 'contact' | 'custom_banner' | 'custom_page';
  title: string;
  subtitle: string;
  sortOrder: number;
  isVisible: boolean;
  content: Record<string, any>;
}

export interface GalleryPhotoItem {
  id: string;
  albumId: string;
  mediaId?: string | null;
  url: string;
  title: string;
  caption: string;
  category: string;
  altText: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface GalleryAlbum {
  id: string;
  siteScope: SiteScope;
  title: string;
  category: string;
  description: string;
  coverMediaId?: string | null;
  coverUrl: string;
  isVisible: boolean;
  sortOrder: number;
  photos: GalleryPhotoItem[];
}

export interface ReviewItem {
  id: string;
  siteScope: SiteScope;
  authorName: string;
  authorLocation: string;
  authorRole: string;
  service: string;
  rating: number;
  comment: string;
  adminReply: string;
  status: ReviewStatus;
  isManual: boolean;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  localUrl: string;
  driveFileId: string | null;
  driveWebLink: string | null;
  sourceType: 'upload' | 'google_photos' | 'seed';
  mimeType: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  altText: string;
  title: string;
  uploadedByEmail: string;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  userId: string | null;
  userEmail: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  hasSnapshot: boolean;
  previousSnapshot?: string | null;
  newSnapshot?: string | null;
  restoredAt: string | null;
  createdAt: string;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  twoFactorEnabled: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface EnquiryItem {
  id: string;
  siteScope: SiteScope;
  name: string;
  phone: string;
  email: string;
  service: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export interface SiteBundle {
  mode: 'published' | 'preview';
  hasUnpublishedChanges: boolean;
  branding: BrandingConfig;
  theme: ThemeConfig;
  businessInfo: BusinessInfo;
  seo: SeoConfig;
  ratingSummary: RatingSummaryConfig;
  overseasData: {
    destinations: OverseasDestinationItem[];
    processSteps: OverseasProcessStep[];
    partnersTitle: string;
    partnersDesc: string;
    scholarshipsTitle: string;
    scholarshipsDesc: string;
  };
  menus: CmsNavMenuItem[];
  sections: CmsPageSection[];
  services: CmsServiceItem[];
  albums: GalleryAlbum[];
  reviews: ReviewItem[];
  computedRating: {
    average: number;
    count: number;
    headline: string;
  };
}
