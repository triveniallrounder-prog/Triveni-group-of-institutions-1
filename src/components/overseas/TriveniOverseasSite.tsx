import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Globe2,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Phone,
  Shield,
  Sun,
  Moon,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Building,
  GraduationCap,
  PlaneTakeoff,
  Star,
  Quote,
  Mail,
  MapPin,
  Clock,
  Send,
  MessageSquare,
  MessageSquarePlus,
  CheckCircle,
  AlertCircle,
  Loader2,
  Landmark,
  ShieldCheck,
  ArrowUp,
  Images,
  ZoomIn,
  Stamp,
  Compass,
  BookOpen,
} from 'lucide-react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import {
  OVERSEAS_DESTINATIONS,
  OVERSEAS_PROCESS_STEPS,
  TRIVENI_CONTACT,
  OVERSEAS_TESTIMONIALS,
} from '../../data/triveniData';
import { useApp, OverseasTab } from '../../context/ThemeContext';
import { SectionWave } from '../SectionWave';
import { CustomSectionsRenderer } from '../CustomSectionsRenderer';
import overseasCampusImg from '../../assets/images/overseas_campus_global_1794401560789.jpg';

interface FieldErrors {
  name?: string;
  phone?: string;
  email?: string;
  service?: string;
}

export const TriveniOverseasSite: React.FC = () => {
  const {
    theme,
    toggleTheme,
    navigateToSite,
    overseasTab,
    setOverseasTab,
    highlightedCountry,
    setHighlightedCountry,
    language,
    setLanguage,
    openAdminModal,
    selectedEnquiryService,
    selectEnquiryService,
    siteData,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const branding = siteData?.branding;
  const business = siteData?.businessInfo;
  const overseasData = siteData?.overseasData;
  const overseasHeroSec = siteData?.sections?.find((s) => s.sectionKey === 'overseas-hero');
  const overseasGallerySec = siteData?.sections?.find(
    (s) => s.siteScope === 'overseas' && s.sectionKey === 'overseas-gallery'
  );

  const overseasLogoUrl =
    branding?.overseasLogoUrl || '/assets/aistudio/TRIVENI_OVERSEAS_LOGO__5fd6ae04.jpeg';
  const siteName = branding?.siteName || 'Triveni Groups';
  const overseasName = branding?.overseasName || 'Triveni Overseas';
  const overseasTagline = branding?.overseasTagline || 'Study Abroad · A Triveni Groups Portal';
  const heroBgUrl = branding?.overseasHeroImageUrl || overseasCampusImg;

  const phones = business?.phones?.length ? business.phones : TRIVENI_CONTACT.phones;
  const email = business?.email || TRIVENI_CONTACT.email;
  const address = business?.address || TRIVENI_CONTACT.address;
  const hours = business?.hours || TRIVENI_CONTACT.hours;
  const whatsappNumber = business?.whatsappNumber || TRIVENI_CONTACT.whatsappNumber;
  const copyrightOverseas =
    business?.copyrightOverseas || '© 2026 Triveni Overseas · A Triveni Groups Enterprise.';

  const destinations = overseasData?.destinations?.length
    ? overseasData.destinations
    : OVERSEAS_DESTINATIONS;
  const processSteps = overseasData?.processSteps?.length
    ? overseasData.processSteps
    : OVERSEAS_PROCESS_STEPS;

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    service: 'Triveni Overseas - USA Admissions',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMsg, setErrorMsg] = useState('');

  // Overseas Gallery State
  const [galleryFilter, setGalleryFilter] = useState<string>('all');
  const [selectedGalleryImage, setSelectedGalleryImage] = useState<{
    id: string;
    url: string;
    title: string;
    alt: string;
    caption: string;
    category: string;
    albumTitle?: string;
  } | null>(null);

  // Overseas Write-a-Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    authorName: '',
    authorLocation: '',
    authorRole: 'MS / Undergraduate Applicant',
    service: 'Triveni Overseas - USA',
    rating: 5,
    comment: '',
  });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (selectedEnquiryService) {
      setFormData((prev) => ({ ...prev, service: selectedEnquiryService }));
      setFieldErrors((prev) => ({ ...prev, service: undefined }));
    }
  }, [selectedEnquiryService]);

  const tabs: { id: OverseasTab; label: string }[] = [
    { id: 'destinations', label: 'Destinations & Visas' },
    { id: 'timeline', label: '5-Step Process' },
    { id: 'partners', label: 'Partners & Loans' },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setOverseasTab(tabs[(idx + 1) % tabs.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setOverseasTab(tabs[(idx - 1 + tabs.length) % tabs.length].id);
    }
  };

  const navLinks = useMemo(() => {
    const cmsMenus = (siteData?.menus || []).filter(
      (m) => m.siteScope === 'overseas' && m.location === 'header' && m.isVisible
    );
    if (cmsMenus.length > 0) {
      return cmsMenus.map((m) => ({
        name: m.label,
        href: m.href,
        isExternalSite: Boolean(m.isExternalSite || m.href === '/'),
        tab:
          m.href.includes('timeline') || m.href.includes('process')
            ? ('timeline' as OverseasTab)
            : m.href.includes('partners')
            ? ('partners' as OverseasTab)
            : undefined,
      }));
    }
    return [
      { name: language === 'en' ? 'Destinations' : 'దేశాలు', href: '#overseas-destinations', isExternalSite: false },
      { name: language === 'en' ? 'Process' : 'ప్రక్రియ', href: '#overseas-destinations', isExternalSite: false, tab: 'timeline' as OverseasTab },
      { name: language === 'en' ? 'Partners' : 'భాగస్వాములు', href: '#overseas-destinations', isExternalSite: false, tab: 'partners' as OverseasTab },
      { name: language === 'en' ? 'Stories' : 'అనుభవాలు', href: '#overseas-stories', isExternalSite: false },
      { name: language === 'en' ? 'Gallery' : 'గ్యాలరీ', href: '#overseas-gallery', isExternalSite: false },
      { name: language === 'en' ? 'Apply Now' : 'దరఖాస్తు', href: '#overseas-contact', isExternalSite: false },
    ];
  }, [siteData?.menus, language]);

  const hasCmsGroupsLink = navLinks.some((l) => l.isExternalSite);

  const handleNavClick = (href: string, tab?: OverseasTab, isExternalSite?: boolean) => {
    setMobileMenuOpen(false);
    if (isExternalSite || href === '/') {
      navigateToSite('groups');
      return;
    }
    if (tab) {
      setOverseasTab(tab);
    }
    const cleanHref = href.split('?')[0];
    const targetSelector =
      cleanHref === '#overseas-process' || cleanHref === '#overseas-partners'
        ? '#overseas-destinations'
        : cleanHref;
    const element = document.querySelector(targetSelector);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const displayedDestinations = highlightedCountry
    ? destinations.filter((d) => d.code === highlightedCountry)
    : destinations;

  const overseasStories = useMemo(() => {
    const cmsOverseas = (siteData?.reviews || []).filter(
      (r) =>
        r.status === 'approved' &&
        (r.siteScope === 'overseas' ||
          r.service.toLowerCase().includes('overseas') ||
          r.service.toLowerCase().includes('visa'))
    );
    if (cmsOverseas.length > 0) {
      return cmsOverseas.map((r) => ({
        id: r.id,
        name: r.authorName,
        location: r.authorLocation || 'International Campus',
        role: r.authorRole || 'Overseas Scholar',
        quote: r.comment,
        service: r.service || 'Triveni Overseas',
        rating: r.rating || 5,
        adminReply: r.adminReply || '',
      }));
    }
    return OVERSEAS_TESTIMONIALS.map((t) => ({ ...t, adminReply: '' }));
  }, [siteData?.reviews]);

  const overseasRatingAverage = useMemo(() => {
    if (overseasStories.length === 0) return 4.9;
    return Number(
      (
        overseasStories.reduce((sum, r) => sum + (r.rating || 5), 0) / overseasStories.length
      ).toFixed(1)
    );
  }, [overseasStories]);

  const overseasServices = useMemo(() => {
    return (siteData?.services || []).filter((s) => s.siteScope === 'overseas' && s.isVisible);
  }, [siteData?.services]);

  const overseasAlbums = useMemo(
    () => (siteData?.albums || []).filter((a) => a.siteScope === 'overseas' && a.isVisible),
    [siteData?.albums]
  );

  const overseasGalleryPhotos = useMemo(() => {
    return overseasAlbums.flatMap((a) =>
      (a.photos || [])
        .filter((p) => p.isVisible)
        .map((p) => ({
          id: p.id,
          url: p.url,
          title: p.title || a.title,
          alt: p.altText || p.title || a.title,
          caption: p.caption || a.description,
          category: (p.category || a.category || 'campus').toLowerCase(),
          albumTitle: a.title,
        }))
    );
  }, [overseasAlbums]);

  const overseasPhotoFreeSlots = useMemo(
    () => [
      {
        id: 'ov-slot-1',
        title: 'F1, Tier-4 & Schengen Visa Approvals',
        category: 'visa',
        categoryLabel: 'Visa Milestones',
        location: 'Hyderabad & Chennai Consulates',
        description:
          'Showcase space for visa stamp milestones, mock interview graduations, and student success highlights.',
        icon: 'stamp' as const,
      },
      {
        id: 'ov-slot-2',
        title: 'Partner University Campus Visits',
        category: 'campus',
        categoryLabel: 'University Tours',
        location: 'USA · UK · Canada · Germany',
        description:
          'Dedicated frame for international university campus delegations, admissions fairs, and lab tours.',
        icon: 'building' as const,
      },
      {
        id: 'ov-slot-3',
        title: 'Pre-Departure Briefings & Send-Off',
        category: 'departure',
        categoryLabel: 'Pre-Departure',
        location: 'Guntur Overseas Desk',
        description:
          'Collection ready for seasonal Fall and Spring pre-departure orientations, forex tips, and travel prep.',
        icon: 'plane' as const,
      },
      {
        id: 'ov-slot-4',
        title: 'Global Alumni Student Chapters',
        category: 'alumni',
        categoryLabel: 'Alumni Life',
        location: '50+ Countries',
        description:
          'Future showcase space for student convocation moments and senior alumni mentor meetups abroad.',
        icon: 'book' as const,
      },
    ],
    []
  );

  const overseasGalleryFilters = useMemo(() => {
    if (overseasGalleryPhotos.length > 0) {
      const cats = Array.from(new Set(overseasGalleryPhotos.map((p) => p.category).filter(Boolean)));
      return [
        { id: 'all', label: 'All Photos' },
        ...cats.map((c) => ({ id: c, label: c.charAt(0).toUpperCase() + c.slice(1) })),
      ];
    }
    return [
      { id: 'all', label: 'All Collections' },
      { id: 'visa', label: 'Visa Milestones' },
      { id: 'campus', label: 'University Tours' },
      { id: 'departure', label: 'Pre-Departure' },
      { id: 'alumni', label: 'Alumni Life' },
    ];
  }, [overseasGalleryPhotos]);

  const filteredOverseasPhotos = useMemo(() => {
    if (galleryFilter === 'all') return overseasGalleryPhotos;
    return overseasGalleryPhotos.filter((p) => p.category === galleryFilter);
  }, [overseasGalleryPhotos, galleryFilter]);

  const filteredOverseasSlots = useMemo(() => {
    if (galleryFilter === 'all') return overseasPhotoFreeSlots;
    return overseasPhotoFreeSlots.filter((s) => s.category === galleryFilter);
  }, [overseasPhotoFreeSlots, galleryFilter]);

  const navigateOverseasLightbox = useCallback(
    (dir: -1 | 1) => {
      if (!selectedGalleryImage || filteredOverseasPhotos.length === 0) return;
      const idx = filteredOverseasPhotos.findIndex((p) => p.id === selectedGalleryImage.id);
      const nextIdx = (idx + dir + filteredOverseasPhotos.length) % filteredOverseasPhotos.length;
      setSelectedGalleryImage(filteredOverseasPhotos[nextIdx]);
    },
    [selectedGalleryImage, filteredOverseasPhotos]
  );

  useEffect(() => {
    if (!selectedGalleryImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedGalleryImage(null);
      if (e.key === 'ArrowLeft') navigateOverseasLightbox(-1);
      if (e.key === 'ArrowRight') navigateOverseasLightbox(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGalleryImage, navigateOverseasLightbox]);

  const handleOverseasReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!reviewForm.authorName.trim() || reviewForm.comment.trim().length < 8) {
      setReviewError('Please enter your name and a brief review (at least 8 characters).');
      return;
    }

    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/public/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteScope: 'overseas',
          authorName: reviewForm.authorName.trim(),
          authorLocation: reviewForm.authorLocation.trim(),
          authorRole: reviewForm.authorRole.trim(),
          service: reviewForm.service,
          rating: reviewForm.rating,
          comment: reviewForm.comment.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not submit review right now.');
      }
      setReviewSubmitted(true);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: FieldErrors = {};

    if (!formData.name.trim()) {
      errors.name = 'Full name is required.';
    }
    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!formData.service) {
      errors.service = 'Please select an overseas program or destination.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMsg('Please review the highlighted fields below.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/public/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteScope: 'overseas',
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          service: formData.service,
          message: formData.message.trim() || 'Overseas admissions & visa consultation request.',
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to register enquiry.');
      }
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error submitting enquiry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappDirectUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hello ${overseasName} (${siteName}),\n\nI would like study abroad guidance.\nName: ${
      formData.name || 'Student'
    }\nPhone: ${formData.phone || 'N/A'}\nProgram: ${
      formData.service || 'Higher Studies Abroad'
    }\nMessage: ${formData.message || 'Please contact me for free counselling.'}`
  )}`;

  const heroTitle = overseasHeroSec?.title || 'Your Global University & Visa Gateway';
  const heroSubtitle =
    overseasHeroSec?.subtitle || `Collaborating Study Abroad Portal of ${siteName}`;
  const heroDesc =
    overseasHeroSec?.content?.description ||
    `End-to-end international education consultancy across 50+ countries. From university shortlisting, SOP/LOR preparation, scholarships, and education loans with ${siteName} to F1/Tier-4 visa success.`;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black text-[#0a2463] dark:text-white transition-colors duration-300">
      {/* Overseas Header */}
      <header className="sticky top-0 z-40 w-full transition-colors duration-300">
        <a
          href="#overseas-main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[110] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0a2463] focus:text-white focus:font-semibold focus:text-sm focus:shadow-lg"
        >
          Skip to main content
        </a>

        {/* Collaborating Parent Micro-Bar (Desktop) */}
        <div className="hidden md:block bg-black text-white text-xs py-1.5 px-4 sm:px-8 border-b border-white/15">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigateToSite('groups')}
                className="inline-flex items-center gap-1.5 text-[#d4af37] hover:text-white font-semibold transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to {siteName} Main Site</span>
              </button>
              <span className="text-white/30" aria-hidden="true">|</span>
              <span className="text-white/80 tabular-nums whitespace-nowrap">
                Global Counselling Desk:{' '}
                <a href={`tel:${phones[0].raw}`} className="hover:text-[#d4af37] font-medium">
                  {phones[0].label}
                </a>
              </span>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <span className="text-emerald-400 font-medium whitespace-nowrap">
                Official Wing of {siteName}
              </span>

              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
                className="flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] rounded bg-white/10 text-[#d4af37] hover:bg-white/20 border border-white/15 transition-colors whitespace-nowrap"
                aria-label={language === 'en' ? 'Switch language to Telugu' : 'Switch language to English'}
              >
                <Globe2 className="w-3 h-3" aria-hidden="true" />
                <span>{language === 'en' ? 'తెలుగు' : 'English'}</span>
              </button>

              <button
                type="button"
                onClick={openAdminModal}
                className="flex items-center gap-1 text-[11px] text-white/85 hover:text-[#d4af37] transition-colors whitespace-nowrap"
                aria-label="Open Staff Admin Portal"
              >
                <Shield className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Overseas Navbar */}
        <nav
          aria-label="Triveni Overseas navigation"
          className={`relative w-full px-4 sm:px-8 py-3 transition-all duration-300 ${
            scrolled
              ? 'glass-nav bg-white/95 dark:bg-black/92 shadow-md border-b border-[#e5e7eb] dark:border-white/15'
              : 'bg-white dark:bg-[#050a18] border-b border-[#e5e7eb] dark:border-white/10'
          }`}
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
            <a
              href="#overseas-home"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center gap-3 group rounded-lg shrink-0"
            >
              <motion.div
                whileHover={{ scale: 1.06, rotate: -2 }}
                whileTap={{ scale: 0.96 }}
                className="w-11 h-11 rounded-xl bg-white p-1 border border-[#047857]/60 flex items-center justify-center shadow-sm shrink-0 overflow-hidden"
              >
                <img
                  src={overseasLogoUrl}
                  alt={`${overseasName} Official Logo`}
                  className="w-full h-full object-contain"
                />
              </motion.div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <span className="font-heading font-bold text-lg text-[#047857] dark:text-emerald-400 tracking-tight leading-tight">
                    {overseasName}
                  </span>
                </div>
                <span className="text-[11px] text-slate-600 dark:text-white/65 font-medium tracking-wide whitespace-nowrap">
                  {overseasTagline}
                </span>
              </div>
            </a>

            {/* Desktop Links */}
            <div className="hidden lg:flex items-center gap-6">
              {navLinks.map((link) =>
                link.isExternalSite ? (
                  <button
                    key={link.name}
                    type="button"
                    onClick={() => navigateToSite('groups')}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#0a2463] dark:text-[#d4af37] hover:text-[#047857] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 relative py-1 group"
                  >
                    <span>{link.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#0a2463] dark:bg-[#d4af37] transition-all duration-200 group-hover:w-full" />
                  </button>
                ) : (
                  <button
                    key={link.name}
                    type="button"
                    onClick={() => handleNavClick(link.href, link.tab, link.isExternalSite)}
                    className="text-sm font-medium text-[#0a2463] dark:text-white/90 hover:text-[#047857] dark:hover:text-[#d4af37] transition-colors whitespace-nowrap shrink-0 relative py-1 group"
                  >
                    {link.name}
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#047857] dark:bg-[#d4af37] transition-all duration-200 group-hover:w-full" />
                  </button>
                )
              )}
              {!hasCmsGroupsLink && (
                <button
                  type="button"
                  onClick={() => navigateToSite('groups')}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#0a2463] dark:text-[#d4af37] hover:text-[#047857] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 relative py-1 group"
                >
                  <span>{siteName}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#0a2463] dark:bg-[#d4af37] transition-all duration-200 group-hover:w-full" />
                </button>
              )}
            </div>

            {/* Right Action Cluster */}
            <div className="flex items-center gap-2.5 shrink-0">
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                onClick={toggleTheme}
                className="relative w-10 h-10 rounded-lg text-[#0a2463] dark:text-[#d4af37] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center overflow-hidden"
                aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? (
                  <Sun className="w-5 h-5 text-[#d4af37]" />
                ) : (
                  <Moon className="w-5 h-5 text-[#0a2463]" />
                )}
              </motion.button>

              <motion.a
                whileHover={{ y: -2, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                href="#overseas-contact"
                className="btn-shimmer hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] shadow-sm transition-colors whitespace-nowrap shrink-0"
              >
                {language === 'en' ? 'Book Counselling' : 'కౌన్సిలింగ్ బుక్ చేయండి'}
              </motion.a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden w-11 h-11 rounded-lg text-[#0a2463] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center"
                aria-label="Toggle overseas navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          <motion.div
            style={{ scaleX, transformOrigin: '0%' }}
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#047857] via-[#d4af37] to-[#0a2463] pointer-events-none"
          />
        </nav>

        {/* Mobile Drawer with Backdrop Scrim Overlay */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                key="ov-mobile-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden fixed inset-0 top-0 bg-black/55 backdrop-blur-xs z-[-1]"
                aria-hidden="true"
              />
              <motion.div
                key="ov-mobile-drawer"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="lg:hidden bg-white dark:bg-[#050a18] border-b border-[#e5e7eb] dark:border-white/15 px-6 py-5 shadow-2xl"
              >
                <div className="flex flex-col gap-2">
                  {navLinks.map((link, idx) => (
                    <motion.button
                      key={link.name}
                      type="button"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.03, duration: 0.18 }}
                      onClick={() => handleNavClick(link.href, link.tab, link.isExternalSite)}
                      className="flex items-center justify-between text-left text-base font-medium text-[#0a2463] dark:text-white hover:text-[#047857] py-2.5 border-b border-[#e5e7eb]/70 dark:border-white/10"
                    >
                      <span>{link.name}</span>
                      {link.isExternalSite ? (
                        <ArrowUpRight className="w-4 h-4 text-[#0a2463] dark:text-[#d4af37]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#d4af37]" />
                      )}
                    </motion.button>
                  ))}

                  <div className="pt-3 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        navigateToSite('groups');
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 font-semibold text-xs uppercase tracking-wider rounded-lg bg-[#0a2463] text-white"
                    >
                      <ArrowLeft className="w-4 h-4 text-[#d4af37]" />
                      <span>{siteName} Main Site</span>
                    </button>

                    <a
                      href="#overseas-contact"
                      onClick={() => setMobileMenuOpen(false)}
                      className="btn-shimmer w-full text-center py-3 px-4 font-bold text-xs uppercase tracking-wider rounded-lg bg-[#d4af37] text-[#0a2463]"
                    >
                      Book Free Counselling
                    </a>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>

      <main id="overseas-main" className="flex-grow">
        {/* 1. Dedicated Triveni Overseas Hero */}
        <section
          id="overseas-home"
          className="relative min-h-[82vh] flex items-center justify-center overflow-hidden bg-black pb-16 sm:pb-20 text-white"
        >
          <div className="absolute inset-0 z-0 overflow-hidden">
            <img
              src={heroBgUrl}
              alt={`${overseasName} Global University Study Hub`}
              className="w-full h-full object-cover object-center animate-ken-burns"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-[#0a2463]/90 to-[#047857]/70" />
            <div className="absolute -inset-x-32 top-1/4 h-56 bg-gradient-to-r from-transparent via-emerald-400/15 to-transparent blur-3xl animate-overlay-sweep pointer-events-none" />
          </div>

          <div className="absolute inset-0 flex items-center justify-end pr-10 pointer-events-none overflow-hidden opacity-25">
            <div className="w-[560px] h-[560px] rounded-full border border-dashed border-[#d4af37]/50 animate-orbit-slow flex items-center justify-center">
              <div className="w-[380px] h-[380px] rounded-full border border-emerald-400/40 animate-orbit-reverse flex items-center justify-center">
                <div className="w-[210px] h-[210px] rounded-full border border-dotted border-[#d4af37]/40" />
              </div>
            </div>
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24 w-full">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-3xl"
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#d4af37] mb-5 tracking-wide">
                <Globe2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{overseasName}</span>
                <span className="text-white/40" aria-hidden="true">·</span>
                <span className="text-white/90 font-medium">{heroSubtitle}</span>
              </div>

              <h1 className="font-heading font-extrabold text-[clamp(2.25rem,4vw,3.35rem)] text-white tracking-tight leading-[1.12] mb-6 text-balance">
                {heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-white/90 leading-relaxed mb-8 max-w-2xl">
                {heroDesc}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-10">
                <motion.a
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  href="#overseas-destinations"
                  className="btn-shimmer inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg font-bold text-sm bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] shadow-lg transition-colors whitespace-nowrap"
                >
                  <span>Explore {destinations.length} Flagship Destinations</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </motion.a>

                <motion.button
                  type="button"
                  whileHover={{ y: -2, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigateToSite('groups')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg font-semibold text-sm bg-white/10 hover:bg-white/20 text-white border border-white/30 hover:border-[#d4af37] backdrop-blur-md transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                  <span>Return to {siteName} Main Site</span>
                </motion.button>
              </div>

              <div className="pt-8 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-white/85">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>USA, UK, Canada, Australia, Germany & Ireland</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>100% Mock Visa & SOP Guidance</span>
                </div>
                <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
                  <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                  <span>Linked Education Loans via {siteName}</span>
                </div>
              </div>
            </motion.div>
          </div>

          <SectionWave
            overlay
            fillClass="fill-[#f8fafc] dark:fill-black"
            secondaryFillClass="fill-emerald-500/20"
            accentStrokeClass="stroke-[#d4af37]/45"
            variant="crest"
          />
        </section>

        {/* 2. Overseas Impact Counters */}
        <section
          aria-label="Triveni Overseas global reach"
          className="relative -mt-10 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="bg-white dark:bg-[#091124] rounded-2xl shadow-xl border border-[#e5e7eb] dark:border-white/15 p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {[
              { value: '50+', label: 'Countries Served', sub: 'Worldwide Admissions Reach' },
              { value: String(destinations.length), label: 'Flagship Hubs', sub: 'US, UK, CA, AU, DE, IE' },
              { value: `${processSteps.length}-Step`, label: 'Guided Roadmap', sub: 'Counselling to Arrival' },
              { value: '15+', label: 'Years Legacy', sub: `Backed by ${siteName}` },
            ].map((stat) => (
              <div key={stat.label} className="text-center sm:text-left">
                <div className="font-heading font-extrabold text-3xl sm:text-4xl text-[#0a2463] dark:text-[#d4af37] tabular-nums">
                  {stat.value}
                </div>
                <div className="font-semibold text-sm text-[#0a2463] dark:text-white mt-1">
                  {stat.label}
                </div>
                <div className="text-xs text-slate-600 dark:text-white/65 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </section>

        <SectionWave
          topBgClass="bg-[#f8fafc] dark:bg-black"
          fillClass="fill-[#0a2463]"
          secondaryFillClass="fill-[#0a2463]/25 dark:fill-[#d4af37]/15"
          accentStrokeClass="stroke-[#d4af37]/45"
          variant="gentle"
          className="mt-10"
        />

        {/* 3. Destinations, Process & Partners */}
        <section
          id="overseas-destinations"
          aria-labelledby="overseas-portal-heading"
          className="py-20 lg:py-24 relative overflow-hidden bg-gradient-to-b from-[#0a2463] via-[#051236] to-black text-white"
        >
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="text-center max-w-3xl mx-auto mb-12"
            >
              <div className="flex items-center justify-center gap-2 text-[#d4af37] text-xs font-semibold uppercase tracking-wider mb-3">
                <PlaneTakeoff className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Study Abroad Directory & Admissions Workflow</span>
              </div>
              <h2
                id="overseas-portal-heading"
                className="font-heading font-extrabold text-3xl sm:text-5xl tracking-tight text-white mb-4"
              >
                Global Study Programs
              </h2>
              <p className="text-white/85 text-base sm:text-lg leading-relaxed">
                Explore country-specific intakes, post-study work rights, our guided admission process, and institutional partners.
              </p>
            </motion.div>

            {/* Accessible Tablist */}
            <div className="flex justify-center mb-8">
              <div
                role="tablist"
                aria-label="Triveni Overseas sections"
                className="inline-flex p-1 bg-black/50 rounded-lg border border-white/15 backdrop-blur-md"
              >
                {tabs.map((tab, idx) => {
                  const active = overseasTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setOverseasTab(tab.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`relative px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        active ? 'text-[#0a2463]' : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="overseas-site-tab-pill"
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 rounded-md bg-[#d4af37] shadow-md"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {overseasTab === 'destinations' && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
                <button
                  type="button"
                  onClick={() => setHighlightedCountry(null)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    !highlightedCountry
                      ? 'bg-[#047857] text-white border border-emerald-400/50'
                      : 'bg-black/40 text-white/75 border border-white/15 hover:text-white'
                  }`}
                >
                  All Countries ({destinations.length})
                </button>
                {destinations.map((dest) => (
                  <button
                    key={dest.code}
                    type="button"
                    onClick={() =>
                      setHighlightedCountry(highlightedCountry === dest.code ? null : dest.code)
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      highlightedCountry === dest.code
                        ? 'bg-[#d4af37] text-[#0a2463]'
                        : 'bg-black/40 text-white/80 border border-white/15 hover:border-[#d4af37]/50'
                    }`}
                  >
                    {dest.flag} {dest.code}
                  </button>
                ))}
              </div>
            )}

            <AnimatePresence mode="wait">
              {overseasTab === 'destinations' && (
                <motion.div
                  key="site-tab-destinations"
                  role="tabpanel"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className={`grid grid-cols-1 ${
                    displayedDestinations.length === 1
                      ? 'max-w-xl mx-auto'
                      : 'md:grid-cols-2 lg:grid-cols-3'
                  } gap-6`}
                >
                  {displayedDestinations.map((dest, idx) => (
                    <motion.div
                      key={dest.code}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: idx * 0.04 }}
                      whileHover={{ y: -5 }}
                      className="bg-black/45 backdrop-blur-sm border border-white/15 hover:border-[#d4af37]/60 rounded-2xl p-6 hover:shadow-xl transition-all duration-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-3xl" role="img" aria-label={dest.name}>
                            {dest.flag}
                          </span>
                          <span className="text-xs text-[#d4af37] font-mono font-semibold tabular-nums">
                            {dest.code}
                          </span>
                        </div>

                        <h3 className="font-heading font-bold text-xl text-white mb-2">
                          {dest.name}
                        </h3>

                        <div className="space-y-3 mb-6 text-xs text-white/85">
                          <div>
                            <span className="text-white/60 block font-medium">Popular Programs:</span>
                            <p className="text-white font-medium">{dest.popularCourses}</p>
                          </div>

                          <div>
                            <span className="text-white/60 block font-medium">Intakes:</span>
                            <p className="text-white/90">{dest.intakes}</p>
                          </div>

                          <div>
                            <span className="text-white/60 block font-medium">
                              Post-Study Work Permit:
                            </span>
                            <p className="text-emerald-300 font-medium">{dest.postStudyWork}</p>
                          </div>

                          <div className="pt-2 border-t border-white/10">
                            <span className="text-white/60 block mb-1">University Categories:</span>
                            <ul className="space-y-1">
                              {dest.topUniversities.map((uni, uIdx) => (
                                <li key={uIdx} className="flex items-center gap-1.5 text-white/85">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full bg-[#d4af37] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{uni}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-white/10">
                        {dest.placeholderNotice && !dest.placeholderNotice.startsWith('[FILL:') && (
                          <div className="text-[11px] text-[#d4af37]/90 font-mono mb-3">
                            {dest.placeholderNotice}
                          </div>
                        )}
                        <motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() =>
                            selectEnquiryService(
                              dest.code === 'DE'
                                ? 'Triveni Overseas - Germany & Europe'
                                : `Triveni Overseas - ${dest.code === 'US' ? 'USA' : dest.code === 'UK' ? 'UK' : dest.name} Admissions`
                            )
                          }
                          className="btn-shimmer w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-semibold bg-white/10 hover:bg-[#d4af37] text-white hover:text-[#0a2463] border border-[#d4af37]/40 transition-colors group whitespace-nowrap"
                        >
                          <span>Apply for {dest.name}</span>
                          <ArrowRight
                            className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform"
                            aria-hidden="true"
                          />
                        </motion.button>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {overseasTab === 'timeline' && (
                <motion.div
                  key="site-tab-timeline"
                  role="tabpanel"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="max-w-4xl mx-auto space-y-6"
                >
                  {processSteps.map((step, idx) => (
                    <motion.div
                      key={step.step}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                      whileHover={{ x: 4 }}
                      className="bg-black/45 backdrop-blur-sm border border-white/15 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center gap-6 hover:border-[#d4af37]/60 transition-colors"
                    >
                      <div className="w-14 h-14 rounded-lg bg-[#d4af37] flex items-center justify-center font-heading font-extrabold text-2xl text-[#0a2463] shadow-lg shrink-0 tabular-nums">
                        {step.step}
                      </div>

                      <div className="flex-1">
                        <h3 className="font-heading font-bold text-lg text-white mb-1">
                          {step.title}
                        </h3>
                        <p className="text-white/85 text-sm leading-relaxed mb-2">{step.desc}</p>
                        {step.note && !step.note.startsWith('[FILL:') && (
                          <span className="text-[11px] text-[#d4af37] font-mono">{step.note}</span>
                        )}
                      </div>

                      <div className="shrink-0 self-end md:self-center">
                        <CheckCircle2 className="w-6 h-6 text-[#d4af37]" aria-hidden="true" />
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {overseasTab === 'partners' && (
                <motion.div
                  key="site-tab-partners"
                  role="tabpanel"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-black/45 backdrop-blur-sm border border-white/15 rounded-2xl p-8">
                      <div className="w-12 h-12 rounded-lg bg-[#d4af37]/15 border border-[#d4af37]/30 flex items-center justify-center mb-5">
                        <Building className="w-6 h-6 text-[#d4af37]" aria-hidden="true" />
                      </div>
                      <h3 className="font-heading font-bold text-2xl text-white mb-3">
                        {overseasData?.partnersTitle || 'Global Partner Universities'}
                      </h3>
                      <p className="text-white/85 text-sm leading-relaxed mb-6">
                        {overseasData?.partnersDesc ||
                          `${overseasName} works directly with admissions offices and verified representative channels across North America, Europe, the UK, and Australasia.`}
                      </p>

                      <div className="space-y-3 text-xs text-white/85">
                        <div className="p-3 bg-black/50 rounded-lg border border-white/10">
                          <span className="font-semibold text-white block mb-0.5">
                            Application Fee Waivers
                          </span>
                          <span>
                            Qualified students benefit from exclusive application fee waivers and priority processing.
                          </span>
                        </div>
                        <div className="p-3 bg-black/50 rounded-lg border border-white/10">
                          <span className="font-semibold text-white block mb-0.5">
                            Conditional Offer Letters
                          </span>
                          <span>
                            Fast-track offer letters for final-year students waiting for graduation marksheets.
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-black/45 backdrop-blur-sm border border-white/15 rounded-2xl p-8">
                      <div className="w-12 h-12 rounded-lg bg-[#d4af37]/15 border border-[#d4af37]/30 flex items-center justify-center mb-5">
                        <GraduationCap className="w-6 h-6 text-[#d4af37]" aria-hidden="true" />
                      </div>
                      <h3 className="font-heading font-bold text-2xl text-white mb-3">
                        {overseasData?.scholarshipsTitle || 'Scholarships & Financial Aid'}
                      </h3>
                      <p className="text-white/85 text-sm leading-relaxed mb-6">
                        {overseasData?.scholarshipsDesc ||
                          'Never let finances derail your ambition. We provide full guidance for international scholarships, state government overseas study schemes, and low-interest bank loans.'}
                      </p>

                      <div className="space-y-3 text-xs text-white/85">
                        <div className="p-3 bg-black/50 rounded-lg border border-white/10">
                          <span className="font-semibold text-white block mb-0.5">
                            Merit Scholarships (Up to $20,000)
                          </span>
                          <span>
                            Evaluation of academic and GRE/IELTS credentials for maximum tuition discounts.
                          </span>
                        </div>
                        <div className="p-3 bg-black/50 rounded-lg border border-white/10">
                          <span className="font-semibold text-white block mb-0.5">
                            Non-Collateral Bank Loans
                          </span>
                          <span>
                            Partnership with leading nationalized banks and NBFCs for rapid loan approvals.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cross-Site Collaboration Callout */}
                  <div className="bg-black/60 border border-emerald-400/35 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-lg bg-[#047857] text-white flex items-center justify-center shrink-0">
                        <Landmark className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                          Cross-Division Collaboration
                        </span>
                        <h4 className="font-heading font-bold text-lg text-white mt-0.5">
                          Need an Education Loan or Work Visa Desk Assistance?
                        </h4>
                        <p className="text-xs sm:text-sm text-white/80 mt-1">
                          {overseasName} collaborates directly with the {siteName} Guntur Education Loan & Work Visa desks for seamless sanctioning.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigateToSite('groups', {
                          service: 'Education Loans',
                          sectionId: 'contact',
                        })
                      }
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#047857] hover:bg-[#065f46] text-white text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Open Loans on Main Site</span>
                      <ArrowUpRight className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Additional CMS-created Overseas Services if any */}
            {overseasServices.length > 0 && (
              <div className="mt-12 pt-10 border-t border-white/15">
                <h3 className="font-heading font-bold text-xl text-white mb-6 text-center">
                  Specialized Study Abroad Packages
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {overseasServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="bg-black/45 border border-white/15 rounded-2xl p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#d4af37] mb-2">
                          <span className="font-semibold uppercase tracking-wider">{srv.subtitle}</span>
                          <span className="font-mono">{srv.number}</span>
                        </div>
                        <h4 className="font-heading font-bold text-lg text-white mb-2">{srv.title}</h4>
                        {(srv.price || srv.discountPrice) && (
                          <div className="text-sm font-bold text-emerald-400 mb-2 tabular-nums">
                            {srv.discountPrice || srv.price}
                          </div>
                        )}
                        <p className="text-xs sm:text-sm text-white/80 leading-relaxed mb-4">
                          {srv.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectEnquiryService(srv.title)}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] text-xs font-bold uppercase tracking-wider"
                      >
                        {srv.buttonText || 'Book Assessment'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Wave: Overseas Explorer -> Overseas Stories */}
        <SectionWave
          topBgClass="bg-black"
          fillClass="fill-white dark:fill-[#050a18]"
          secondaryFillClass="fill-[#d4af37]/20"
          accentStrokeClass="stroke-[#d4af37]/40"
          variant="reverse"
        />

        {/* 4. Overseas Student Ratings & Stories */}
        <section
          id="overseas-stories"
          aria-labelledby="overseas-stories-heading"
          className="py-20 bg-white dark:bg-[#050a18]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-xs font-semibold tracking-wider uppercase text-[#047857] dark:text-emerald-400">
                Global Student Outcomes
              </span>
              <h2
                id="overseas-stories-heading"
                className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
              >
                Overseas Student Ratings & Reviews
              </h2>
              <p className="text-slate-600 dark:text-white/75 mt-3 text-sm sm:text-base">
                Students mentored in Guntur, now studying and working across North America, Europe, and Asia-Pacific.
              </p>

              {/* Overseas Rating Summary + Write a Review CTA */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs">
                <div className="inline-flex items-center gap-2 text-[#0a2463] dark:text-white font-semibold tabular-nums">
                  <div className="flex items-center gap-0.5 text-[#d4af37]" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
                    ))}
                  </div>
                  <span>{overseasRatingAverage.toFixed(1)} / 5.0</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 dark:text-white/70 font-normal">
                    {overseasStories.length} Verified Overseas Reviews
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setReviewSubmitted(false);
                    setReviewError('');
                    setReviewModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#047857]/10 dark:bg-white/10 hover:bg-[#047857] hover:text-white dark:hover:bg-[#d4af37] dark:hover:text-[#0a2463] text-[#047857] dark:text-emerald-300 border border-[#047857]/25 dark:border-emerald-400/30 font-semibold transition-colors"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Write an Overseas Review</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {overseasStories.map((story) => (
                <div
                  key={story.id}
                  className="bg-[#f8fafc] dark:bg-[#091124] rounded-2xl p-6 sm:p-7 border border-[#e5e7eb] dark:border-white/15 flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-1 text-[#d4af37]" aria-label={`${story.rating} out of 5 stars`}>
                        {Array.from({ length: Math.max(1, Math.min(5, story.rating)) }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />
                        ))}
                      </div>
                      <Quote className="w-5 h-5 text-[#0a2463]/20 dark:text-[#d4af37]/25" aria-hidden="true" />
                    </div>
                    <p className="text-sm sm:text-base text-[#0a2463] dark:text-white/95 font-medium leading-relaxed mb-5">
                      "{story.quote}"
                    </p>
                    {story.adminReply && (
                      <div className="mb-4 p-3 rounded-xl bg-white dark:bg-black/40 border border-[#e5e7eb] dark:border-white/10 text-xs text-slate-600 dark:text-white/80">
                        <span className="font-semibold text-[#047857] dark:text-emerald-400 block text-[11px] uppercase tracking-wider mb-0.5">
                          Response from {overseasName}
                        </span>
                        <p>{story.adminReply}</p>
                      </div>
                    )}
                  </div>
                  <div className="pt-4 border-t border-[#e5e7eb] dark:border-white/10 flex flex-col gap-1 text-xs">
                    <div className="font-bold text-[#0a2463] dark:text-white">{story.name}</div>
                    <div className="text-slate-600 dark:text-white/70">
                      {story.role} · {story.location}
                    </div>
                    <span className="font-semibold text-[#047857] dark:text-emerald-400 mt-0.5">
                      {story.service}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Wave: Overseas Ratings -> Overseas Gallery */}
        <SectionWave
          topBgClass="bg-white dark:bg-[#050a18]"
          fillClass="fill-[#f8fafc] dark:fill-black"
          secondaryFillClass="fill-[#047857]/15 dark:fill-[#d4af37]/15"
          accentStrokeClass="stroke-[#d4af37]/35"
          variant="gentle"
        />

        {/* 5. Dedicated Triveni Overseas Gallery Section (Photo-free until Admin uploads) */}
        <section
          id="overseas-gallery"
          aria-labelledby="overseas-gallery-heading"
          className="py-20 bg-[#f8fafc] dark:bg-black"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <span className="text-xs font-semibold tracking-wider uppercase text-[#047857] dark:text-emerald-400">
                  {overseasGallerySec?.subtitle || 'International Student Showcase'}
                </span>
                <h2
                  id="overseas-gallery-heading"
                  className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
                >
                  {overseasGallerySec?.title || 'Global University & Visa Gallery'}
                </h2>
                <p className="text-slate-600 dark:text-white/75 mt-2 text-sm sm:text-base">
                  {overseasGallerySec?.content?.description ||
                    'Curated showcase collections for partner university visits, visa success stories, and pre-departure briefings.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter overseas gallery collections"
                className="flex flex-wrap items-center gap-1 p-1 bg-white dark:bg-[#091124] rounded-lg border border-[#e5e7eb] dark:border-white/15 self-start md:self-auto text-xs font-medium"
              >
                {overseasGalleryFilters.map((f) => {
                  const active = galleryFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGalleryFilter(f.id)}
                      className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#047857] text-white font-semibold'
                          : 'text-slate-700 dark:text-white/75 hover:text-[#047857] dark:hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {overseasGalleryPhotos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredOverseasPhotos.map((p) => (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedGalleryImage(p)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedGalleryImage(p);
                      }
                    }}
                    className="group relative cursor-pointer rounded-2xl overflow-hidden border border-[#e5e7eb] dark:border-white/15 aspect-[4/3] bg-slate-100 dark:bg-[#091124] shadow-sm hover:shadow-xl transition-shadow"
                  >
                    <img
                      src={p.url}
                      alt={p.alt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-5">
                      <div className="text-white">
                        <span className="text-[11px] font-semibold text-[#d4af37] uppercase tracking-wider">
                          {p.albumTitle || overseasName}
                        </span>
                        <h3 className="font-heading font-bold text-sm mt-0.5">{p.title}</h3>
                      </div>
                    </div>
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 text-[#d4af37] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {filteredOverseasSlots.map((slot, idx) => (
                    <motion.article
                      key={slot.id}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.25, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                      whileHover={{ y: -4 }}
                      className="overlay-card-sheen group rounded-2xl bg-white dark:bg-[#091124] border border-[#e5e7eb] dark:border-white/15 hover:border-[#047857]/45 dark:hover:border-emerald-400/40 p-6 flex flex-col justify-between min-h-[240px] shadow-xs hover:shadow-lg transition-all duration-200"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3 mb-5">
                          <div className="w-11 h-11 rounded-xl bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/15 flex items-center justify-center shrink-0">
                            {slot.icon === 'stamp' && (
                              <Stamp className="w-5 h-5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                            )}
                            {slot.icon === 'building' && (
                              <Building className="w-5 h-5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                            )}
                            {slot.icon === 'plane' && (
                              <PlaneTakeoff className="w-5 h-5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                            )}
                            {slot.icon === 'book' && (
                              <BookOpen className="w-5 h-5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                            )}
                          </div>
                          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-white/55">
                            0{idx + 1}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-white/60 mb-2">
                          <span>{slot.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{slot.location}</span>
                        </div>

                        <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white leading-snug mb-2">
                          {slot.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-white/75 leading-relaxed">
                          {slot.description}
                        </p>
                      </div>

                      <div className="pt-4 mt-5 border-t border-[#e5e7eb] dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-white/60">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Images className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                          <span>Overseas Gallery Ready</span>
                        </span>
                        <span className="tabular-nums">0 Photos</span>
                      </div>
                    </motion.article>
                  ))}
                </div>

                <div className="rounded-xl bg-white dark:bg-[#091124] border border-[#e5e7eb] dark:border-white/15 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-white/75">
                  <span>
                    <strong className="text-[#0a2463] dark:text-white font-semibold">
                      {overseasAlbums[0]?.title || overseasGallerySec?.title || 'Global University & Visa Gallery'}:
                    </strong>{' '}
                    No photos uploaded yet. Photos added to the Triveni Overseas album from the Admin Panel will appear here automatically.
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums font-medium text-slate-500 dark:text-white/60 whitespace-nowrap">
                    <Compass className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                    <span>{overseasAlbums.length || 1} Overseas Collection Configured</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        <CustomSectionsRenderer scope="overseas" />

        {/* Wave: Overseas Gallery -> Overseas Contact */}
        <SectionWave
          topBgClass="bg-[#f8fafc] dark:bg-black"
          fillClass="fill-white dark:fill-[#050a18]"
          secondaryFillClass="fill-[#047857]/15 dark:fill-[#d4af37]/15"
          accentStrokeClass="stroke-[#d4af37]/35"
          variant="reverse"
        />

        {/* 6. Overseas Counselling & Application Form */}
        <section
          id="overseas-contact"
          aria-labelledby="overseas-contact-heading"
          className="py-20 lg:py-24 bg-white dark:bg-[#050a18]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-14">
              <span className="text-xs font-semibold tracking-wider uppercase text-[#047857] dark:text-emerald-400">
                Free Overseas Assessment
              </span>
              <h2
                id="overseas-contact-heading"
                className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
              >
                Book Study Abroad Counselling
              </h2>
              <p className="text-slate-600 dark:text-white/75 mt-3 text-base">
                Submit your target intake and destination. Your enquiry syncs directly with our unified {siteName} & {overseasName} Guntur advisory team.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Info Card */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-gradient-to-br from-[#0a2463] to-black rounded-2xl p-8 text-white shadow-xl border border-[#d4af37]/30">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#d4af37]">
                    Unified Guntur & Global Desk
                  </span>
                  <h3 className="font-heading font-bold text-2xl mt-2 mb-3">
                    Speak With an Abroad Counselor
                  </h3>
                  <p className="text-sm text-white/80 leading-relaxed mb-6">
                    Visit Indhrabhavanam, Gunturuvarithota or connect via video call for free profile shortlisting and scholarship assessment.
                  </p>
                  <div className="space-y-3 text-xs text-white/90">
                    <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                      <Phone className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                      {phones.map((p, i) => (
                        <React.Fragment key={`${p.raw}-${i}`}>
                          {i > 0 && <span>/</span>}
                          <a href={`tel:${p.raw}`} className="hover:text-[#d4af37]">
                            {p.label}
                          </a>
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                      <a href={`mailto:${email}`} className="hover:text-[#d4af37]">
                        {email}
                      </a>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{address}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                      <span>{hours}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Form */}
              <div className="lg:col-span-7 bg-white dark:bg-[#091124] rounded-2xl p-8 sm:p-10 border border-[#e5e7eb] dark:border-white/15 shadow-lg">
                <AnimatePresence mode="wait">
                  {submitted ? (
                    <motion.div
                      key="overseas-submitted"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-10"
                    >
                      <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400 flex items-center justify-center mx-auto mb-5">
                        <CheckCircle className="w-8 h-8" aria-hidden="true" />
                      </div>
                      <h3 className="font-heading font-bold text-2xl text-[#0a2463] dark:text-white mb-2">
                        Overseas Enquiry Registered
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-white/75 max-w-md mx-auto mb-6">
                        Thank you, <strong>{formData.name}</strong>. Your study abroad request for{' '}
                        <strong>{formData.service}</strong> has been logged in our shared advisory portal.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <a
                          href={whatsappDirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] hover:bg-[#065f46] text-white text-xs font-semibold"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Send Profile on WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmitted(false);
                            setFormData({
                              name: '',
                              phone: '',
                              email: '',
                              service: 'Triveni Overseas - USA Admissions',
                              message: '',
                            });
                          }}
                          className="px-5 py-2.5 rounded-lg bg-slate-100 dark:bg-white/10 text-[#0a2463] dark:text-white text-xs font-semibold"
                        >
                          Submit Another Request
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <form onSubmit={handleSubmit} noValidate className="space-y-5">
                      {errorMsg && (
                        <div
                          role="alert"
                          className="flex items-center gap-2 p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-medium"
                        >
                          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{errorMsg}</span>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="ov-name"
                          className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                        >
                          Student Full Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="ov-name"
                          name="name"
                          type="text"
                          value={formData.name}
                          onChange={handleChange}
                          disabled={isSubmitting}
                          placeholder="Enter your full name"
                          aria-invalid={Boolean(fieldErrors.name)}
                          className="w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                          required
                        />
                        {fieldErrors.name && (
                          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.name}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="ov-phone"
                            className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                          >
                            Mobile Number <span className="text-rose-600">*</span>
                          </label>
                          <input
                            id="ov-phone"
                            name="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={handleChange}
                            disabled={isSubmitting}
                            placeholder="e.g. 9876543210"
                            aria-invalid={Boolean(fieldErrors.phone)}
                            className="w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm tabular-nums text-[#0a2463] dark:text-white"
                            required
                          />
                          {fieldErrors.phone && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.phone}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="ov-email"
                            className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                          >
                            Email Address
                          </label>
                          <input
                            id="ov-email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            disabled={isSubmitting}
                            placeholder="student@gmail.com"
                            aria-invalid={Boolean(fieldErrors.email)}
                            className="w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                          />
                          {fieldErrors.email && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="ov-service"
                          className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                        >
                          Destination / Program <span className="text-rose-600">*</span>
                        </label>
                        <select
                          id="ov-service"
                          name="service"
                          value={formData.service}
                          onChange={handleChange}
                          disabled={isSubmitting}
                          className="w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-[#050a18] border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                          required
                        >
                          <option value="Triveni Overseas - USA Admissions">Triveni Overseas - USA Admissions</option>
                          <option value="Triveni Overseas - UK Admissions">Triveni Overseas - UK Admissions</option>
                          <option value="Triveni Overseas - Canada Admissions">Triveni Overseas - Canada Admissions</option>
                          <option value="Triveni Overseas - Australia Admissions">Triveni Overseas - Australia Admissions</option>
                          <option value="Triveni Overseas - Germany & Europe">Triveni Overseas - Germany & Europe</option>
                          <option value="Triveni Overseas - Ireland Admissions">Triveni Overseas - Ireland Admissions</option>
                          <option value="Triveni Overseas - Visa Guidance Only">Triveni Overseas - Visa Guidance Only</option>
                          {overseasServices.map((s) => (
                            <option key={s.id} value={s.title}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="ov-message"
                          className="block text-xs font-semibold uppercase tracking-wider text-[#0a2463] dark:text-white/90 mb-1.5"
                        >
                          Academic Profile & Target Intake
                        </label>
                        <textarea
                          id="ov-message"
                          name="message"
                          rows={3}
                          value={formData.message}
                          onChange={handleChange}
                          disabled={isSubmitting}
                          placeholder="Share your GPA, IELTS/GRE scores, preferred intake (Fall/Spring), or scholarship questions..."
                          className="w-full px-4 py-3 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="btn-shimmer flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-lg font-bold text-xs uppercase tracking-wider bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] shadow-md transition-colors disabled:opacity-60"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Submitting...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4" />
                              <span>Book Free Overseas Session</span>
                            </>
                          )}
                        </button>

                        <a
                          href={whatsappDirectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-lg font-semibold text-xs uppercase tracking-wider bg-[#047857] hover:bg-[#065f46] text-white shadow-md transition-colors"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>WhatsApp Counselor</span>
                        </a>
                      </div>
                    </form>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* Wave: Overseas Contact -> Footer */}
        <SectionWave
          topBgClass="bg-white dark:bg-[#050a18]"
          fillClass="fill-black"
          secondaryFillClass="fill-[#047857]/25 dark:fill-[#d4af37]/20"
          accentStrokeClass="stroke-[#d4af37]/45"
          variant="crest"
        />
      </main>

      {/* Collaborating Overseas Footer */}
      <footer className="bg-black text-white/80 relative z-10">
        <div className="border-b border-white/10 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-14 h-14 rounded-xl bg-white p-1 border border-[#d4af37]/60 flex items-center justify-center shadow-lg shrink-0 overflow-hidden">
              <img
                src={overseasLogoUrl}
                alt={`${overseasName} Official Logo`}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <span className="font-heading font-bold text-xl text-emerald-400">
                  {overseasName}
                </span>
                <span className="text-[#d4af37] font-bold" aria-hidden="true">×</span>
                <span className="font-heading font-semibold text-white">{siteName}</span>
              </div>
              <p className="text-xs text-white/70 mt-0.5">
                Dedicated International Admissions & Student Visa Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigateToSite('groups')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white border border-[#d4af37]/40 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Visit {siteName} Main Site</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="w-10 h-10 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] flex items-center justify-center transition-colors shadow-md"
              aria-label="Back to top"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <h4 className="font-heading font-bold text-xs text-[#d4af37] mb-4 uppercase tracking-wider">
              Study Destinations
            </h4>
            <ul className="space-y-2 text-xs text-white/80">
              {destinations.map((d) => (
                <li key={d.code}>
                  <button
                    type="button"
                    onClick={() => {
                      setOverseasTab('destinations');
                      setHighlightedCountry(d.code);
                      document.getElementById('overseas-destinations')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="hover:text-emerald-400 transition-colors flex items-center gap-1.5"
                  >
                    <ChevronRight className="w-3 h-3 text-emerald-400" />
                    <span>
                      {d.flag} Study in {d.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-xs text-[#d4af37] mb-4 uppercase tracking-wider">
              Collaborating Main Site ({siteName})
            </h4>
            <ul className="space-y-2 text-xs text-white/80">
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSite('groups')}
                  className="hover:text-[#d4af37] transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-3 h-3 text-[#d4af37]" />
                  <span>{siteName} Home</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSite('groups', { sectionId: 'services' })}
                  className="hover:text-[#d4af37] transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-3 h-3 text-[#d4af37]" />
                  <span>Engineering & Medical Admissions</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    navigateToSite('groups', { service: 'Education Loans', sectionId: 'contact' })
                  }
                  className="hover:text-[#d4af37] transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-3 h-3 text-[#d4af37]" />
                  <span>Education Loans Desk</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() =>
                    navigateToSite('groups', {
                      service: 'ITC & MNC Job Placements',
                      sectionId: 'contact',
                    })
                  }
                  className="hover:text-[#d4af37] transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-3 h-3 text-[#d4af37]" />
                  <span>ITC & MNC Placements</span>
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading font-bold text-xs text-[#d4af37] mb-4 uppercase tracking-wider">
              Guntur Head Office & Portal
            </h4>
            <p className="text-xs text-white/75 leading-relaxed mb-4">{address}</p>
            <button
              type="button"
              onClick={openAdminModal}
              className="text-[#d4af37] hover:text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Shared Staff Admin Login</span>
            </button>
          </div>
        </div>

        <div className="border-t border-white/10 py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/65">
          <p>{copyrightOverseas}</p>
          <p>Serving students from Guntur, Andhra Pradesh across 50+ countries worldwide.</p>
        </div>
      </footer>

      {/* Overseas Write a Review Modal */}
      <AnimatePresence>
        {reviewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="overseas-write-review-title"
            onClick={() => setReviewModalOpen(false)}
          >
            <div className="fixed w-96 h-96 rounded-full bg-[#047857]/30 blur-3xl animate-halo-pulse pointer-events-none" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 340, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full bg-white dark:bg-[#091124] border border-[#e5e7eb] dark:border-white/15 rounded-2xl overflow-hidden shadow-2xl relative"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-1 w-full bg-gradient-to-r from-[#047857] via-[#d4af37] to-[#0a2463]"
              />
              <div className="p-6 relative">
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90, scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setReviewModalOpen(false)}
                  className="absolute top-4 right-4 p-2 rounded-lg border border-slate-200 dark:border-white/15 text-slate-600 dark:text-white/75"
                  aria-label="Close overseas review modal"
                >
                  <X className="w-4 h-4" />
                </motion.button>

              <h3
                id="overseas-write-review-title"
                className="font-heading font-bold text-xl text-[#0a2463] dark:text-white pr-8"
              >
                Rate {overseasName}
              </h3>
              <p className="text-xs text-slate-600 dark:text-white/70 mt-1 mb-5">
                Share your university admissions or visa experience to guide future study abroad applicants.
              </p>

              {reviewSubmitted ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h4 className="font-heading font-bold text-lg text-[#0a2463] dark:text-white">
                    Thank you for your review!
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-white/75">
                    Your overseas rating has been logged for verification and will appear once approved.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(false)}
                    className="px-5 py-2.5 rounded-lg bg-[#047857] text-white text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleOverseasReviewSubmit} className="space-y-4">
                  {reviewError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-medium"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{reviewError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ov-rv-name" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        Your Name *
                      </label>
                      <input
                        id="ov-rv-name"
                        type="text"
                        required
                        value={reviewForm.authorName}
                        onChange={(e) => setReviewForm((f) => ({ ...f, authorName: e.target.value }))}
                        placeholder="Full name"
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="ov-rv-location" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        University City / Country
                      </label>
                      <input
                        id="ov-rv-location"
                        type="text"
                        value={reviewForm.authorLocation}
                        onChange={(e) => setReviewForm((f) => ({ ...f, authorLocation: e.target.value }))}
                        placeholder="e.g. Dallas, USA"
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="ov-rv-role" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        Program / Degree
                      </label>
                      <input
                        id="ov-rv-role"
                        type="text"
                        value={reviewForm.authorRole}
                        onChange={(e) => setReviewForm((f) => ({ ...f, authorRole: e.target.value }))}
                        placeholder="e.g. MS Computer Science"
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="ov-rv-service" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        Destination
                      </label>
                      <select
                        id="ov-rv-service"
                        value={reviewForm.service}
                        onChange={(e) => setReviewForm((f) => ({ ...f, service: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-[#050a18] border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      >
                        <option value="Triveni Overseas - USA">Triveni Overseas - USA</option>
                        <option value="Triveni Overseas - UK">Triveni Overseas - UK</option>
                        <option value="Triveni Overseas - Canada">Triveni Overseas - Canada</option>
                        <option value="Triveni Overseas - Australia">Triveni Overseas - Australia</option>
                        <option value="Triveni Overseas - Germany">Triveni Overseas - Germany</option>
                        <option value="Triveni Overseas - Ireland">Triveni Overseas - Ireland</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1.5">
                      Rating
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setReviewForm((f) => ({ ...f, rating: starVal }))}
                          aria-label={`Rate ${starVal} stars`}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              starVal <= reviewForm.rating
                                ? 'fill-[#d4af37] text-[#d4af37]'
                                : 'text-slate-300 dark:text-white/25'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ov-rv-comment" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                      Your Review *
                    </label>
                    <textarea
                      id="ov-rv-comment"
                      rows={3}
                      required
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                      placeholder="How did Triveni Overseas help with university shortlisting or visa prep?"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full py-3 rounded-lg bg-[#047857] hover:bg-[#065f46] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    {reviewSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Overseas Review</span>
                    )}
                  </button>
                </form>
              )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overseas Lightbox Modal (when Admin uploads photos to Overseas Gallery) */}
      <AnimatePresence>
        {selectedGalleryImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setSelectedGalleryImage(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ov-lightbox-title"
          >
            <div className="fixed w-[480px] h-[480px] rounded-full bg-emerald-500/15 blur-3xl animate-halo-pulse pointer-events-none" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 330, damping: 27 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#050a18] border border-white/20 rounded-2xl overflow-hidden shadow-2xl"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-1 w-full bg-gradient-to-r from-[#047857] via-[#d4af37] to-[#0a2463]"
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.08, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSelectedGalleryImage(null)}
                className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-[#047857] text-white border border-white/20 flex items-center justify-center transition-colors"
                aria-label="Close Lightbox"
              >
                <X className="w-5 h-5" />
              </motion.button>

              {filteredOverseasPhotos.length > 1 && (
                <>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.1, x: -2 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => navigateOverseasLightbox(-1)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-[#047857] text-white border border-white/20 flex items-center justify-center"
                    aria-label="Previous Image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.1, x: 2 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => navigateOverseasLightbox(1)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-[#047857] text-white border border-white/20 flex items-center justify-center"
                    aria-label="Next Image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </motion.button>
                </>
              )}

              <div className="max-h-[68vh] overflow-hidden bg-black flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={selectedGalleryImage.id}
                    src={selectedGalleryImage.url}
                    alt={selectedGalleryImage.alt}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="max-h-[68vh] w-auto object-contain mx-auto"
                    referrerPolicy="no-referrer"
                  />
                </AnimatePresence>
              </div>

              <div className="p-6 bg-[#050a18] border-t border-white/15 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                    {selectedGalleryImage.albumTitle || overseasName}
                  </span>
                  <h3 id="ov-lightbox-title" className="font-heading font-bold text-lg text-white mt-0.5">
                    {selectedGalleryImage.title}
                  </h3>
                  {selectedGalleryImage.caption && (
                    <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-xl">
                      {selectedGalleryImage.caption}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedGalleryImage(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-[#d4af37] text-white hover:text-[#0a2463] border border-white/20 transition-colors whitespace-nowrap"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
