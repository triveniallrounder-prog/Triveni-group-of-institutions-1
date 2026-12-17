import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { SiteBundle } from '../types/cms';
import { getAdminToken } from '../lib/adminApi';

export type ThemeMode = 'light' | 'dark';
export type ActiveDivision = 'all' | 'groups' | 'overseas';
export type ActiveSite = 'groups' | 'overseas' | 'admin';
export type OverseasTab = 'destinations' | 'timeline' | 'partners';
export type Language = 'en' | 'te';

export interface SiteNavigationOptions {
  sectionId?: string;
  overseasTab?: OverseasTab;
  overseasCountry?: string | null;
  service?: string;
}

interface AppContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  activeSite: ActiveSite;
  navigateToSite: (site: ActiveSite, options?: SiteNavigationOptions) => void;
  overseasTab: OverseasTab;
  setOverseasTab: (tab: OverseasTab) => void;
  highlightedCountry: string | null;
  setHighlightedCountry: (code: string | null) => void;
  division: ActiveDivision;
  setDivision: (div: ActiveDivision) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  openCollegeModal: (type?: 'engineering' | 'medical') => void;
  collegeModalOpen: boolean;
  collegeModalType: 'engineering' | 'medical';
  closeCollegeModal: () => void;
  openAdminModal: () => void;
  selectedEnquiryService: string;
  selectEnquiryService: (service: string, targetSite?: ActiveSite) => void;
  siteData: SiteBundle | null;
  siteLoading: boolean;
  previewMode: boolean;
  setPreviewMode: (enabled: boolean) => void;
  refreshSiteData: (forcePreview?: boolean) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const detectInitialSite = (): ActiveSite => {
  if (typeof window === 'undefined') return 'groups';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/') || hash.startsWith('#/admin')) {
    return 'admin';
  }
  if (path === '/overseas' || path.startsWith('/overseas/') || hash.startsWith('#/overseas')) {
    return 'overseas';
  }
  return 'groups';
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('triveni_theme') as ThemeMode;
      if (saved === 'light' || saved === 'dark') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  const [activeSite, setActiveSite] = useState<ActiveSite>(detectInitialSite);
  const [overseasTab, setOverseasTab] = useState<OverseasTab>('destinations');
  const [highlightedCountry, setHighlightedCountry] = useState<string | null>(null);
  const [division, setDivision] = useState<ActiveDivision>('all');
  const [language, setLanguage] = useState<Language>('en');
  const [collegeModalOpen, setCollegeModalOpen] = useState(false);
  const [collegeModalType, setCollegeModalType] = useState<'engineering' | 'medical'>('engineering');
  const [selectedEnquiryService, setSelectedEnquiryService] = useState('');

  const [siteData, setSiteData] = useState<SiteBundle | null>(null);
  const [siteLoading, setSiteLoading] = useState(true);
  const [previewMode, setPreviewModeState] = useState(false);

  const refreshSiteData = useCallback(
    async (forcePreview?: boolean) => {
      const usePreview = forcePreview !== undefined ? forcePreview : previewMode;
      const token = getAdminToken();
      const url = usePreview && token ? '/api/public/site?preview=1' : '/api/public/site';
      try {
        const res = await fetch(url, {
          headers: usePreview && token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (res.ok) {
          const bundle = (await res.json()) as SiteBundle;
          setSiteData(bundle);
        }
      } catch (err) {
        console.error('Failed loading site CMS data:', err);
      } finally {
        setSiteLoading(false);
      }
    },
    [previewMode]
  );

  useEffect(() => {
    refreshSiteData();
  }, [refreshSiteData]);

  const setPreviewMode = useCallback(
    (enabled: boolean) => {
      setPreviewModeState(enabled);
      refreshSiteData(enabled);
    },
    [refreshSiteData]
  );

  // Sync light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('triveni_theme', theme);
  }, [theme]);

  // Apply CMS Theme Tokens, Favicon & SEO metadata dynamically
  useEffect(() => {
    if (!siteData) return;
    const root = document.documentElement;
    if (siteData.theme?.primaryColor) {
      root.style.setProperty('--tg-brand-navy', siteData.theme.primaryColor);
      root.style.setProperty('--color-primary', siteData.theme.primaryColor);
    }
    if (siteData.theme?.accentColor) {
      root.style.setProperty('--tg-brand-gold', siteData.theme.accentColor);
      root.style.setProperty('--color-secondary', siteData.theme.accentColor);
    }
    if (siteData.theme?.headingFont) {
      root.style.setProperty(
        '--tg-font-primary',
        `'${siteData.theme.headingFont}', ui-sans-serif, system-ui, sans-serif`
      );
    }
    if (siteData.theme?.bodyFont) {
      root.style.setProperty(
        '--tg-font-body',
        `'${siteData.theme.bodyFont}', ui-sans-serif, system-ui, sans-serif`
      );
    }

    // Load dynamic Google Fonts if changed away from defaults
    const fontsToLoad = [siteData.theme?.headingFont, siteData.theme?.bodyFont]
      .filter((f): f is string => Boolean(f && f !== 'Poppins' && f !== 'Inter'));
    if (fontsToLoad.length > 0) {
      const families = Array.from(new Set(fontsToLoad))
        .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700;800`)
        .join('&');
      const linkId = 'triveni-dynamic-fonts';
      let fontLink = document.getElementById(linkId) as HTMLLinkElement | null;
      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = linkId;
        fontLink.rel = 'stylesheet';
        document.head.appendChild(fontLink);
      }
      fontLink.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    }

    // Dynamic Favicon
    if (siteData.branding?.faviconUrl) {
      let linkEl = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!linkEl) {
        linkEl = document.createElement('link');
        linkEl.rel = 'icon';
        document.head.appendChild(linkEl);
      }
      linkEl.href = siteData.branding.faviconUrl;
    }

    // Dynamic SEO Title & Description
    if (activeSite === 'admin') {
      document.title = `Admin Console | ${siteData.branding?.siteName || 'Triveni Groups'}`;
    } else if (activeSite === 'overseas') {
      document.title =
        siteData.seo?.overseasTitle ||
        'Triveni Overseas – Study Abroad & Global Visa Portal | Triveni Groups';
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && siteData.seo?.overseasDescription) {
        metaDesc.setAttribute('content', siteData.seo.overseasDescription);
      }
    } else {
      document.title =
        siteData.seo?.mainTitle || 'Triveni Groups – Admissions, Careers & Advisory';
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc && siteData.seo?.mainDescription) {
        metaDesc.setAttribute('content', siteData.seo.mainDescription);
      }
    }
  }, [siteData, activeSite]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveSite(detectInitialSite());
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const navigateToSite = useCallback((site: ActiveSite, options?: SiteNavigationOptions) => {
    setActiveSite(site);

    if (options?.overseasTab) {
      setOverseasTab(options.overseasTab);
    }
    if (options?.overseasCountry !== undefined) {
      setHighlightedCountry(options.overseasCountry);
    }
    if (options?.service) {
      setSelectedEnquiryService(options.service);
    }

    try {
      const targetUrl = site === 'overseas' ? '/overseas' : site === 'admin' ? '/admin' : '/';
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ site }, '', targetUrl);
      }
    } catch {
      // Safe fallback
    }

    setTimeout(() => {
      if (options?.sectionId) {
        const el = document.getElementById(options.sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  }, []);

  const openCollegeModal = (type: 'engineering' | 'medical' = 'engineering') => {
    setCollegeModalType(type);
    setCollegeModalOpen(true);
  };

  const closeCollegeModal = () => setCollegeModalOpen(false);

  const openAdminModal = useCallback(() => {
    navigateToSite('admin');
  }, [navigateToSite]);

  const selectEnquiryService = useCallback(
    (service: string, targetSite?: ActiveSite) => {
      setSelectedEnquiryService(service);
      const destinationSite = targetSite ?? (activeSite === 'admin' ? 'groups' : activeSite);

      if (destinationSite !== activeSite) {
        navigateToSite(destinationSite, {
          service,
          sectionId: destinationSite === 'overseas' ? 'overseas-contact' : 'contact',
        });
        return;
      }

      const contactId = destinationSite === 'overseas' ? 'overseas-contact' : 'contact';
      const enquiryEl = document.getElementById(contactId);
      if (enquiryEl) {
        enquiryEl.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [activeSite, navigateToSite]
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        activeSite,
        navigateToSite,
        overseasTab,
        setOverseasTab,
        highlightedCountry,
        setHighlightedCountry,
        division,
        setDivision,
        language,
        setLanguage,
        openCollegeModal,
        collegeModalOpen,
        collegeModalType,
        closeCollegeModal,
        openAdminModal,
        selectedEnquiryService,
        selectEnquiryService,
        siteData,
        siteLoading,
        previewMode,
        setPreviewMode,
        refreshSiteData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
