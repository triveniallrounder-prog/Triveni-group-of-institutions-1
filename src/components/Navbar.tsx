import React, { useState, useEffect } from 'react';
import { Sun, Moon, Phone, Menu, X, Globe, Shield, ChevronRight, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import { useApp } from '../context/ThemeContext';
import { TRIVENI_CONTACT } from '../data/triveniData';

export const Navbar: React.FC = () => {
  const { theme, toggleTheme, division, setDivision, navigateToSite, language, setLanguage, openAdminModal, siteData } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const phones = siteData?.businessInfo?.phones?.length ? siteData.businessInfo.phones : TRIVENI_CONTACT.phones;
  const brandName = siteData?.branding?.siteName || 'Triveni Groups';
  const overseasName = siteData?.branding?.overseasName || 'Triveni Overseas';
  const logoUrl = siteData?.branding?.logoUrl || '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png';
  const estYear = siteData?.businessInfo?.establishedYear || '2009';

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const cmsHeaderMenus = (siteData?.menus || []).filter(
    (m) => m.siteScope === 'main' && m.location === 'header' && m.isVisible
  );

  const navLinks =
    cmsHeaderMenus.length > 0
      ? cmsHeaderMenus.map((m) => ({
          name:
            language === 'te' && m.href === '#home'
              ? 'హోమ్'
              : language === 'te' && m.href === '#services'
                ? 'సేవలు'
                : language === 'te' && m.isExternalSite
                  ? 'త్రివేణి ఓవర్సీస్'
                  : language === 'te' && m.href === '#about'
                    ? 'మా గురించి'
                    : language === 'te' && m.href === '#gallery'
                      ? 'గ్యాలరీ'
                      : language === 'te' && m.href === '#contact'
                        ? 'సంప్రదించండి'
                        : m.label,
          href: m.href,
          isExternalSite: m.isExternalSite,
        }))
      : [
          { name: language === 'en' ? 'Home' : 'హోమ్', href: '#home', isExternalSite: false },
          { name: language === 'en' ? 'Our Services' : 'సేవలు', href: '#services', isExternalSite: false },
          { name: language === 'en' ? 'Triveni Overseas' : 'త్రివేణి ఓవర్సీస్', href: '/overseas', isExternalSite: true },
          { name: language === 'en' ? 'About Us' : 'మా గురించి', href: '#about', isExternalSite: false },
          { name: language === 'en' ? 'Gallery' : 'గ్యాలరీ', href: '#gallery', isExternalSite: false },
          { name: language === 'en' ? 'Contact' : 'సంప్రదించండి', href: '#contact', isExternalSite: false },
        ];

  const handleNavClick = (href: string, isExternalSite?: boolean) => {
    setMobileMenuOpen(false);
    if (isExternalSite) {
      navigateToSite('overseas');
      return;
    }
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full transition-colors duration-300">
      {/* Keyboard-first Skip to Main Content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[110] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0a2463] focus:text-white focus:font-semibold focus:text-sm focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Utility Micro-bar (hidden on mobile to keep sticky header compact <= 15% VH) */}
      <div className="hidden md:block bg-[#0a2463] dark:bg-black text-white text-xs py-1.5 px-4 sm:px-8 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 tabular-nums">
            <span className="flex items-center gap-1.5 text-white/90">
              <Phone className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
              <span>Guntur Office:</span>
              {phones[0] && (
                <a
                  href={`tel:${phones[0].raw}`}
                  className="hover:text-[#d4af37] transition-colors font-medium whitespace-nowrap"
                >
                  {phones[0].label}
                </a>
              )}
              {phones[1] && (
                <>
                  <span className="text-white/40" aria-hidden="true">|</span>
                  <a
                    href={`tel:${phones[1].raw}`}
                    className="hover:text-[#d4af37] transition-colors whitespace-nowrap"
                  >
                    {phones[1].label}
                  </a>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {/* Division Switcher */}
            <div
              className="flex items-center gap-1 bg-black/35 dark:bg-white/10 p-0.5 rounded-lg border border-white/15 text-[11px]"
              role="group"
              aria-label="Filter by division"
            >
              <button
                onClick={() => setDivision('all')}
                aria-pressed={division === 'all'}
                className={`px-2.5 py-0.5 rounded transition-colors whitespace-nowrap ${
                  division === 'all'
                    ? 'bg-[#d4af37] text-[#0a2463] font-semibold'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                All
              </button>
              <button
                onClick={() => navigateToSite('overseas')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded transition-colors whitespace-nowrap text-emerald-300 hover:text-white font-semibold"
              >
                <span>{overseasName} Site</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>

            {/* Language Toggle */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
              className="flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] rounded bg-white/10 text-[#d4af37] hover:bg-white/20 border border-white/15 transition-colors whitespace-nowrap"
              aria-label={language === 'en' ? 'Switch language to Telugu' : 'Switch language to English'}
            >
              <Globe className="w-3 h-3" aria-hidden="true" />
              <span>{language === 'en' ? 'తెలుగు' : 'English'}</span>
            </button>

            {/* Admin Login Shortcut */}
            <button
              onClick={openAdminModal}
              className="flex items-center gap-1 text-[11px] text-white/85 hover:text-[#d4af37] transition-colors ml-1 whitespace-nowrap"
              aria-label="Open Staff Admin Portal"
            >
              <Shield className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <nav
        aria-label="Primary navigation"
        className={`relative w-full px-4 sm:px-8 py-3 transition-all duration-300 ${
          scrolled
            ? 'glass-nav bg-white/95 dark:bg-black/92 shadow-md border-b border-[#e5e7eb] dark:border-white/15'
            : 'bg-white dark:bg-[#050a18] border-b border-[#e5e7eb] dark:border-white/10'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
          {/* Logo & Brand Wordmark */}
          <a
            href="#home"
            className="flex items-center gap-3 group rounded-lg shrink-0"
          >
            <motion.div
              whileHover={{ scale: 1.06, rotate: -2 }}
              whileTap={{ scale: 0.96 }}
              className="w-11 h-11 rounded-xl bg-white p-1 border border-[#d4af37]/60 flex items-center justify-center shadow-sm shrink-0 overflow-hidden"
            >
              <img
                src={logoUrl}
                alt={`${brandName} Official Logo`}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </motion.div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-heading font-bold text-lg text-[#0a2463] dark:text-white tracking-tight leading-tight">
                  {brandName}
                </span>
                <span className="text-[#d4af37] font-bold text-xs" aria-hidden="true">×</span>
                <span className="font-heading font-semibold text-sm text-[#047857] dark:text-emerald-400 tracking-tight leading-tight">
                  Overseas
                </span>
              </div>
              <span className="text-[11px] text-slate-600 dark:text-white/65 font-medium tracking-wide whitespace-nowrap">
                Guntur, AP · Since {estYear}
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) =>
              link.isExternalSite ? (
                <button
                  key={link.href}
                  type="button"
                  onClick={() => navigateToSite('overseas')}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#047857] dark:text-emerald-400 hover:text-[#0a2463] dark:hover:text-[#d4af37] transition-colors whitespace-nowrap shrink-0 relative py-1 group"
                >
                  <span>{link.name}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#047857] dark:bg-[#d4af37] transition-all duration-200 group-hover:w-full" />
                </button>
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm font-medium text-[#0a2463] dark:text-white/90 hover:text-[#0a2463]/75 dark:hover:text-[#d4af37] transition-colors whitespace-nowrap shrink-0 relative py-1 group"
                >
                  {link.name}
                  <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#d4af37] transition-all duration-200 group-hover:w-full" />
                </a>
              )
            )}
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Dark / Light Toggle */}
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={toggleTheme}
              className="relative w-10 h-10 rounded-lg text-[#0a2463] dark:text-[#d4af37] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center overflow-hidden"
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                  <motion.div
                    key="sun"
                    initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Sun className="w-5 h-5 text-[#d4af37]" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="moon"
                    initial={{ rotate: 90, opacity: 0, scale: 0.6 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -90, opacity: 0, scale: 0.6 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Moon className="w-5 h-5 text-[#0a2463]" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>

            {/* Primary CTA button */}
            <motion.a
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href="#contact"
              className="btn-shimmer hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              {language === 'en' ? 'Get Consultation' : 'ఉచిత కన్సల్టేషన్'}
            </motion.a>

            {/* Mobile Hamburger Button (>= 44px touch target) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-11 h-11 rounded-lg text-[#0a2463] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Smooth Scroll Progress Hairline */}
        <motion.div
          style={{ scaleX, transformOrigin: '0%' }}
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-[#0a2463] dark:from-[#d4af37] dark:via-white dark:to-[#d4af37] pointer-events-none"
        />
      </nav>

      {/* Mobile Slide-down Drawer with Backdrop Scrim Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              key="main-mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-0 top-0 bg-black/55 backdrop-blur-xs z-[-1]"
              aria-hidden="true"
            />
            <motion.div
              key="main-mobile-drawer"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="lg:hidden bg-white dark:bg-[#050a18] border-b border-[#e5e7eb] dark:border-white/15 px-6 py-5 shadow-2xl"
            >
            <div className="flex flex-col gap-2">
              {navLinks.map((link, idx) => (
                <motion.button
                  key={link.href}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.18 }}
                  onClick={() => handleNavClick(link.href, link.isExternalSite)}
                  className="flex items-center justify-between text-left text-base font-medium text-[#0a2463] dark:text-white hover:text-[#d4af37] py-2.5 border-b border-[#e5e7eb]/70 dark:border-white/10"
                >
                  <span>{link.name}</span>
                  {link.isExternalSite ? (
                    <ArrowUpRight className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-[#d4af37]" />
                  )}
                </motion.button>
              ))}

              <div className="pt-3 flex flex-col gap-2.5">
                <a
                  href="#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-shimmer w-full text-center py-3 px-4 font-bold text-xs uppercase tracking-wider rounded-lg bg-[#d4af37] text-[#0a2463] shadow-sm"
                >
                  {language === 'en' ? 'Get Free Consultation' : 'ఉచిత కన్సల్టేషన్ తీసుకోండి'}
                </a>

                <div className="flex items-center justify-between pt-2 text-xs text-slate-600 dark:text-white/75">
                  <button
                    onClick={() => {
                      setLanguage(language === 'en' ? 'te' : 'en');
                    }}
                    className="underline hover:text-[#0a2463] dark:hover:text-[#d4af37] py-1"
                  >
                    {language === 'en' ? 'భాష మార్చు (తెలుగు)' : 'Switch to English'}
                  </button>

                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAdminModal();
                    }}
                    className="underline hover:text-[#0a2463] dark:hover:text-[#d4af37] py-1"
                  >
                    Admin Portal
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};


