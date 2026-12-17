import React from 'react';
import { ArrowRight, ArrowUpRight, PhoneCall, Award, CheckCircle2, Globe2, Compass } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/ThemeContext';
import { SectionWave } from './SectionWave';
import heroImg from '../assets/images/hero_educational_consultancy_1794401559206.jpg';

export const Hero: React.FC = () => {
  const { language, setDivision, navigateToSite, siteData } = useApp();

  const heroSection = siteData?.sections?.find((s) => s.siteScope === 'main' && s.sectionKey === 'main-hero');
  const heroBg = siteData?.branding?.mainHeroImageUrl || heroImg;
  const badgeText = heroSection?.content?.badge || 'Trusted Consultancy Since 2009';
  const heroTitle = heroSection?.title || 'Your Gateway to a Brighter Future';
  const accentText = heroSection?.content?.headlineAccent || 'Brighter Future';
  const heroDesc =
    heroSection?.content?.description ||
    "India's trusted multi-service consultancy for admissions, visas, abroad studies, career placements, and more — serving clients across 50+ countries worldwide.";
  const primaryCta = heroSection?.content?.primaryCta || 'Explore Our Services';
  const secondaryCta = heroSection?.content?.secondaryCta || 'Contact Us';

  const titlePrefix = accentText && heroTitle.includes(accentText)
    ? heroTitle.slice(0, heroTitle.indexOf(accentText))
    : `${heroTitle} `;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as const }
    }
  };

  return (
    <section id="home" className="relative min-h-[88vh] flex items-center justify-center overflow-hidden bg-black pb-12 sm:pb-16">
      {/* Background Hero Image with Ken Burns Drift & Royal Navy / Obsidian Scrim */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={heroBg}
          alt="Triveni Groups Educational Advisory and Global Admissions Hub"
          className="w-full h-full object-cover object-center animate-ken-burns"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-[#0a2463]/88 to-black/75" />

        {/* Architectural Grid & Subtle Ambient Overlays */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(212,175,55,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.12) 1px, transparent 1px)',
            backgroundSize: '64px 64px'
          }}
        />
        <div className="absolute -inset-x-32 top-1/4 h-56 bg-gradient-to-r from-transparent via-[#d4af37]/15 to-transparent blur-3xl animate-overlay-sweep pointer-events-none" />
        <div className="hidden lg:flex absolute right-14 top-1/2 -translate-y-1/2 items-center justify-center pointer-events-none opacity-25">
          <div className="w-[460px] h-[460px] rounded-full border border-dashed border-[#d4af37]/45 animate-orbit-slow flex items-center justify-center">
            <div className="w-[320px] h-[320px] rounded-full border border-[#d4af37]/30 animate-orbit-reverse" />
          </div>
        </div>
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#0a2463]/50 blur-3xl animate-aurora pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-80 h-80 rounded-full bg-[#d4af37]/15 blur-3xl animate-aurora-reverse pointer-events-none" />
      </div>

      {/* Hero Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 text-white">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-3xl"
        >
          {/* Unboxed Metadata Kicker */}
          <motion.div
            variants={itemVariants}
            className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#d4af37] mb-5 tracking-wide"
          >
            <Award className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
            <span>{badgeText}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            <span className="text-white/90 font-medium">Guntur, Andhra Pradesh</span>
          </motion.div>

          {/* H1 */}
          <motion.h1
            variants={itemVariants}
            className="font-heading font-extrabold text-[clamp(2.25rem,4vw,3rem)] text-white tracking-tight leading-[1.12] mb-6 text-balance"
          >
            {titlePrefix}
            {accentText && heroTitle.includes(accentText) && (
              <span className="text-[#d4af37]">{accentText}</span>
            )}
          </motion.h1>

          {/* Hero Description */}
          <motion.p
            variants={itemVariants}
            className="text-base sm:text-lg text-white/90 leading-relaxed font-normal mb-8 max-w-2xl"
          >
            {heroDesc}
          </motion.p>

          {/* Dual Division Quick Selectors */}
          <motion.div
            variants={itemVariants}
            className="flex flex-wrap items-center gap-3 mb-10 text-xs sm:text-sm"
          >
            <span className="text-white/75 font-medium">Explore Division:</span>
            <motion.button
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setDivision('groups');
                document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn-shimmer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0a2463]/80 hover:bg-[#0a2463] border border-[#d4af37]/40 text-white font-medium transition-colors whitespace-nowrap"
            >
              <Compass className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
              <span>{siteData?.branding?.siteName || 'Triveni Groups'} (India & Careers)</span>
            </motion.button>
            <motion.button
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigateToSite('overseas')}
              className="btn-shimmer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900/75 hover:bg-emerald-800 border border-emerald-400/40 text-white font-medium transition-colors whitespace-nowrap"
            >
              <Globe2 className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              <span>{siteData?.branding?.overseasName || 'Triveni Overseas'} (Partner Website)</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
            </motion.button>
          </motion.div>

          {/* Two Buttons */}
          <motion.div
            variants={itemVariants}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4"
          >
            <motion.a
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href="#services"
              className="btn-shimmer inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg font-bold text-sm bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] shadow-lg transition-colors duration-150 group whitespace-nowrap"
            >
              <span>{language === 'en' ? primaryCta : 'మా సేవలను చూడండి'}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </motion.a>

            <motion.a
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              href="#contact"
              className="btn-shimmer inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg font-semibold text-sm bg-white/10 hover:bg-white/20 text-white border border-white/30 hover:border-[#d4af37] backdrop-blur-md transition-colors duration-150 group whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4 text-[#d4af37] group-hover:rotate-12 transition-transform" aria-hidden="true" />
              <span>{language === 'en' ? secondaryCta : 'మమ్మల్ని సంప్రదించండి'}</span>
            </motion.a>
          </motion.div>

          {/* Quick Credibility Footprint */}
          <motion.div
            variants={itemVariants}
            className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-white/85"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
              <span>Top Engineering & Medical</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
              <span>Global Visa & Job Support</span>
            </div>
            <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
              <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0" aria-hidden="true" />
              <span>100% Transparent Counseling</span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Subtle Animated Wave Transition into Counters / Page Canvas */}
      <SectionWave
        overlay
        fillClass="fill-[#f8fafc] dark:fill-black"
        secondaryFillClass="fill-[#d4af37]/20"
        accentStrokeClass="stroke-[#d4af37]/45"
        variant="crest"
      />
    </section>
  );
};


