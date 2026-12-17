import React, { useEffect, useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Eye, X, ArrowRight } from 'lucide-react';
import { AppProvider, useApp } from './context/ThemeContext';
import { Preloader } from './components/Preloader';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Counters } from './components/Counters';
import { DivisionShowcase } from './components/DivisionShowcase';
import { ServicesSection } from './components/ServicesSection';
import { GallerySection } from './components/GallerySection';
import { AboutUsSection } from './components/AboutUsSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { CollegeExplorerModal } from './components/CollegeExplorerModal';
import { FloatingControls } from './components/FloatingControls';
import { SectionWave } from './components/SectionWave';
import { TriveniOverseasSite } from './components/overseas/TriveniOverseasSite';
import { AdminApp } from './components/admin/AdminApp';
import { CustomSectionsRenderer } from './components/CustomSectionsRenderer';

const AdminPreviewBar: React.FC = () => {
  const { previewMode, setPreviewMode, navigateToSite, activeSite } = useApp();
  if (!previewMode || activeSite === 'admin') return null;

  return (
    <div className="bg-amber-500 text-black px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 z-50 relative">
      <div className="flex items-center gap-2">
        <Eye className="w-4 h-4 shrink-0" />
        <span>Admin Draft Preview Mode — viewing unpublished changes before going live.</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigateToSite('admin')}
          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#0a2463] text-white font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Admin Panel</span>
        </button>
        <button
          type="button"
          onClick={() => setPreviewMode(false)}
          className="px-2.5 py-1 rounded bg-black/15 hover:bg-black/25 font-semibold"
        >
          Exit Preview
        </button>
      </div>
    </div>
  );
};

const PromoAndPopupOverlay: React.FC = () => {
  const { siteData, activeSite, navigateToSite, selectEnquiryService } = useApp();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupDismissed, setPopupDismissed] = useState(false);

  const branding = siteData?.branding;

  useEffect(() => {
    if (activeSite === 'admin' || !branding?.popupEnabled || popupDismissed) {
      setPopupOpen(false);
      return;
    }
    const timer = setTimeout(() => {
      setPopupOpen(true);
    }, 11000);
    return () => clearTimeout(timer);
  }, [activeSite, branding?.popupEnabled, popupDismissed]);

  if (activeSite === 'admin' || !branding) return null;

  const handleActionHref = (href: string, label: string) => {
    if (!href || href === '#contact') {
      selectEnquiryService(label || 'General Advisory', activeSite);
      return;
    }
    if (href === '/overseas') {
      navigateToSite('overseas');
      return;
    }
    if (href.startsWith('#')) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {branding.promoBannerEnabled && !bannerDismissed && branding.promoBannerText && (
        <div className="bg-[#d4af37] text-[#0a2463] px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-3 relative z-50">
          <span className="truncate">{branding.promoBannerText}</span>
          {branding.promoBannerCtaLabel && (
            <button
              type="button"
              onClick={() => handleActionHref(branding.promoBannerCtaHref, branding.promoBannerCtaLabel)}
              className="underline font-bold whitespace-nowrap shrink-0"
            >
              {branding.promoBannerCtaLabel}
            </button>
          )}
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            className="p-0.5 rounded hover:bg-black/10 shrink-0"
            aria-label="Dismiss announcement banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <AnimatePresence>
        {popupOpen && branding.popupEnabled && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => {
              setPopupOpen(false);
              setPopupDismissed(true);
            }}
          >
            <div className="fixed w-80 h-80 rounded-full bg-[#d4af37]/20 blur-3xl animate-halo-pulse pointer-events-none" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 340, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-md w-full bg-white dark:bg-[#091124] border border-[#d4af37]/50 rounded-2xl overflow-hidden shadow-2xl relative"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-1 w-full bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-[#047857]"
              />
              <div className="p-6 space-y-4 relative">
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90, scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    setPopupOpen(false);
                    setPopupDismissed(true);
                  }}
                  className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
                  aria-label="Close popup"
                >
                  <X className="w-4 h-4" />
                </motion.button>
                <h3 className="font-heading font-bold text-xl text-[#0a2463] dark:text-white pr-8">
                  {branding.popupTitle}
                </h3>
                <p className="text-sm text-slate-600 dark:text-white/80 leading-relaxed">
                  {branding.popupBody}
                </p>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPopupOpen(false);
                      setPopupDismissed(true);
                      handleActionHref(branding.popupCtaHref, branding.popupTitle);
                    }}
                    className="btn-shimmer inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0a2463] text-white text-xs font-bold uppercase tracking-wider"
                  >
                    <span>{branding.popupCtaLabel || 'Book Free Session'}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#d4af37]" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

const SiteRouter: React.FC = () => {
  const { activeSite, siteData } = useApp();

  const isSectionVisible = (key: string) => {
    const found = siteData?.sections?.find((s) => s.siteScope === 'main' && s.sectionKey === key);
    return found ? found.isVisible : true;
  };

  if (activeSite === 'admin') {
    return <AdminApp />;
  }

  return (
    <>
      <Preloader />
      <AdminPreviewBar />
      <PromoAndPopupOverlay />
      <AnimatePresence mode="wait">
        {activeSite === 'overseas' ? (
          <motion.div
            key="site-overseas"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <TriveniOverseasSite />
          </motion.div>
        ) : (
          <motion.div
            key="site-groups"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black text-[#0a2463] dark:text-white transition-colors duration-300"
          >
            <Navbar />

            <main id="main-content" className="flex-grow">
              {isSectionVisible('main-hero') && <Hero />}
              {isSectionVisible('main-counters') && <Counters />}
              {isSectionVisible('main-divisions') && <DivisionShowcase />}

              <SectionWave
                topBgClass="bg-[#f8fafc] dark:bg-black"
                fillClass="fill-white dark:fill-[#050a18]"
                secondaryFillClass="fill-[#0a2463]/10 dark:fill-[#d4af37]/15"
                accentStrokeClass="stroke-[#d4af37]/35"
                variant="gentle"
              />

              <ServicesSection />

              <SectionWave
                topBgClass="bg-white dark:bg-[#050a18]"
                fillClass="fill-white dark:fill-[#050a18]"
                secondaryFillClass="fill-[#0a2463]/10 dark:fill-[#d4af37]/15"
                accentStrokeClass="stroke-[#d4af37]/35"
                variant="crest"
              />

              {isSectionVisible('main-gallery') && <GallerySection />}

              <SectionWave
                topBgClass="bg-white dark:bg-[#050a18]"
                fillClass="fill-[#f8fafc] dark:fill-black"
                secondaryFillClass="fill-[#0a2463]/10 dark:fill-[#d4af37]/15"
                accentStrokeClass="stroke-[#d4af37]/30"
                variant="gentle"
              />

              {isSectionVisible('main-about') && <AboutUsSection />}

              <SectionWave
                topBgClass="bg-[#f8fafc] dark:bg-black"
                fillClass="fill-white dark:fill-[#050a18]"
                secondaryFillClass="fill-[#0a2463]/10 dark:fill-[#d4af37]/15"
                accentStrokeClass="stroke-[#d4af37]/35"
                variant="crest"
              />

              <TestimonialsSection />

              <CustomSectionsRenderer scope="main" />

              <SectionWave
                topBgClass="bg-white dark:bg-[#050a18]"
                fillClass="fill-[#f8fafc] dark:fill-black"
                secondaryFillClass="fill-[#0a2463]/10 dark:fill-[#d4af37]/15"
                accentStrokeClass="stroke-[#d4af37]/30"
                variant="reverse"
              />

              {isSectionVisible('main-contact') && <ContactSection />}

              <SectionWave
                topBgClass="bg-[#f8fafc] dark:bg-black"
                fillClass="fill-black"
                secondaryFillClass="fill-[#0a2463]/35 dark:fill-[#d4af37]/20"
                accentStrokeClass="stroke-[#d4af37]/45"
                variant="crest"
              />
            </main>

            <Footer />
          </motion.div>
        )}
      </AnimatePresence>
      <CollegeExplorerModal />
      <FloatingControls />
    </>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <SiteRouter />
      </AppProvider>
    </MotionConfig>
  );
}
