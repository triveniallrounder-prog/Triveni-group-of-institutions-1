import React from 'react';
import { ArrowUpRight, GraduationCap, Briefcase, FileCheck, PlaneTakeoff } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/ThemeContext';

export const DivisionShowcase: React.FC = () => {
  const { setDivision, navigateToSite, language, siteData } = useApp();

  const divSection = siteData?.sections?.find((s) => s.siteScope === 'main' && s.sectionKey === 'main-divisions');
  const badge = divSection?.content?.badge || 'Two Specialized Divisions · One Trusted Legacy';
  const heading = divSection?.title || 'Our Unified Structure';
  const lead =
    divSection?.content?.description ||
    'Whether you are aiming for premier admissions in India, international corporate placements, or studying abroad, our two divisions work seamlessly to support your aspirations.';
  const overseasLogoUrl =
    siteData?.branding?.overseasLogoUrl || '/assets/aistudio/TRIVENI_OVERSEAS_LOGO__5fd6ae04.jpeg';
  const mainLogoUrl =
    siteData?.branding?.logoUrl || '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png';

  const handleSelectGroups = () => {
    setDivision('all');
    const el = document.getElementById('services');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section aria-labelledby="divisions-heading" className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="text-center max-w-3xl mx-auto mb-12"
      >
        <span className="text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
          {language === 'en' ? badge : 'రెండు ప్రత్యేక విభాగాలు · ఒకే విశ్వసనీయ బ్రాండ్'}
        </span>
        <h2
          id="divisions-heading"
          className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-2 tracking-tight text-balance"
        >
          {language === 'en' ? heading : 'మా సమగ్ర సేవా విభాగాలు'}
        </h2>
        <p className="text-slate-600 dark:text-white/75 mt-3 text-base">
          {lead}
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
        {/* Card 1: Triveni Groups */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ y: -5 }}
          className="relative group bg-white dark:bg-[#091124] rounded-2xl p-8 sm:p-10 border border-[#e5e7eb] dark:border-white/15 shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col justify-between overflow-hidden"
        >
          <div className="absolute -top-10 -right-10 w-72 h-72 bg-gradient-to-bl from-[#0a2463]/10 via-[#d4af37]/10 to-transparent rounded-full blur-3xl pointer-events-none animate-aurora" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="w-14 h-14 rounded-lg bg-white p-1 border border-[#d4af37]/50 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200 overflow-hidden">
                <img
                  src={mainLogoUrl}
                  alt="Triveni Groups Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-xs font-semibold text-[#0a2463] dark:text-[#d4af37] tracking-wide uppercase">
                Mainland · Multi-Service
              </span>
            </div>

            <h3 className="font-heading font-bold text-2xl text-[#0a2463] dark:text-white mb-2">
              Triveni Groups
            </h3>

            <p className="text-slate-600 dark:text-white/80 text-sm sm:text-base leading-relaxed mb-6">
              India's premier consultancy for Engineering & Medical admissions, professional job placements, education loans, and social services.
            </p>

            <div className="space-y-2.5 mb-8">
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-white/80">
                <GraduationCap className="w-4 h-4 text-[#0a2463] dark:text-[#d4af37] shrink-0" aria-hidden="true" />
                <span>Top Engineering & Medical Colleges Across India</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-white/80">
                <Briefcase className="w-4 h-4 text-[#0a2463] dark:text-[#d4af37] shrink-0" aria-hidden="true" />
                <span>ITC & MNC Professional Job Placements</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-white/80">
                <FileCheck className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                <span>Education Loans & Community Outreach</span>
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleSelectGroups}
            className="relative z-10 btn-shimmer w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold text-sm bg-[#0a2463] hover:bg-[#081d4f] text-white border border-[#d4af37]/30 shadow-sm transition-colors whitespace-nowrap"
          >
            <span>{language === 'en' ? 'Explore Triveni Groups Services' : 'త్రివేణి గ్రూప్స్ సేవలు'}</span>
            <ArrowUpRight className="w-4 h-4 text-[#d4af37] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
          </motion.button>
        </motion.div>

        {/* Card 2: Triveni Overseas */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ y: -5 }}
          className="relative group bg-white dark:bg-[#091124] rounded-2xl p-8 sm:p-10 border border-[#e5e7eb] dark:border-white/15 shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col justify-between overflow-hidden"
        >
          <div className="absolute -top-10 -right-10 w-72 h-72 bg-gradient-to-bl from-emerald-600/10 via-[#d4af37]/10 to-transparent rounded-full blur-3xl pointer-events-none animate-aurora-reverse" />

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="w-14 h-14 rounded-lg bg-white p-1 border border-[#047857]/50 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200 overflow-hidden">
                <img
                  src={overseasLogoUrl}
                  alt="Triveni Overseas Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-xs font-semibold text-[#047857] dark:text-emerald-400 tracking-wide uppercase">
                Collaborating Website · Study Abroad
              </span>
            </div>

            <h3 className="font-heading font-bold text-2xl text-[#0a2463] dark:text-white mb-2">
              Triveni Overseas
            </h3>

            <p className="text-slate-600 dark:text-white/80 text-sm sm:text-base leading-relaxed mb-6">
              Our dedicated global education website facilitating admissions, scholarships, student visas, and pre-departure care across 50+ countries.
            </p>

            <div className="space-y-2.5 mb-8">
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-white/80">
                <PlaneTakeoff className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>USA, UK, Canada, Australia, Germany & Ireland</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-white/80">
                <FileCheck className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>100% Visa Filing & Embassy Mock Interviews</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-white/80">
                <GraduationCap className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                <span>Scholarship Assistance & Global University Tie-ups</span>
              </div>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigateToSite('overseas')}
            className="relative z-10 btn-shimmer w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold text-sm bg-[#047857] hover:bg-[#065f46] text-white border border-[#d4af37]/30 shadow-sm transition-colors whitespace-nowrap"
          >
            <span>{language === 'en' ? 'Visit Triveni Overseas Website' : 'త్రివేణి ఓవర్సీస్ వెబ్‌సైట్‌ను చూడండి'}</span>
            <ArrowUpRight className="w-4 h-4 text-[#d4af37] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
};


