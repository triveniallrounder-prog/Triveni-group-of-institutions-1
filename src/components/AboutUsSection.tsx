import React from 'react';
import { ShieldCheck, Clock, Award, Lock, Quote, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { WHAT_SETS_US_APART, TRUST_BADGES } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';
import chairmanImg from '../assets/images/chairman_portrait_1794401558636.jpg';

export const AboutUsSection: React.FC = () => {
  const { siteData } = useApp();
  const aboutSec = siteData?.sections?.find((s) => s.sectionKey === 'main-about');
  const c = aboutSec?.content || {};

  const portraitUrl = siteData?.branding?.chairmanImageUrl || chairmanImg;
  const chairmanName = c.chairmanName || 'V. Satyanarayana';
  const chairmanNickname = c.chairmanNickname || '(Satayam Master)';
  const chairmanRole = c.chairmanRole || 'Founder & Chairman';
  const chairmanBio =
    c.chairmanBio ||
    'With a lifelong dedication to empowering communities through education and opportunity, Shri V. Satyanarayana — affectionately known as Satayam Master — founded Triveni Groups to make quality guidance accessible to every family. His vision of trust, transparency, and social responsibility continues to drive every service we offer.';
  const chairmanQuote =
    c.quote || 'Every dream deserves a doorway. Triveni Groups is that doorway.';

  const storyHeading = c.storyHeading || 'Bridging Aspiration & Opportunity Since 2009';
  const storyPara1 =
    c.storyPara1 ||
    "Triveni Groups was founded with a singular vision — to bridge the gap between aspiration and opportunity. What started as a small consultancy has grown into one of India's most trusted multi-service organizations, serving thousands of clients across 50+ countries.";
  const storyPara2 =
    c.storyPara2 ||
    "Our name 'Triveni' symbolizes the confluence of three sacred rivers, representing the coming together of knowledge, trust, and service. We believe that every individual deserves access to quality education, career opportunities, and the guidance needed to navigate life's important milestones.";
  const storyPara3 =
    c.storyPara3 ||
    'From engineering admissions, medical admissions, work visas, abroad studies, job placements, education loans, to social service — we stand by our clients at every step, ensuring no dream is too far to reach.';

  const trustBadgeIcons = [
    <ShieldCheck className="w-5 h-5 text-[#0a2463] dark:text-[#d4af37]" key="shield" aria-hidden="true" />,
    <Clock className="w-5 h-5 text-[#047857] dark:text-emerald-400" key="clock" aria-hidden="true" />,
    <Award className="w-5 h-5 text-[#0a2463] dark:text-[#d4af37]" key="award" aria-hidden="true" />,
    <Lock className="w-5 h-5 text-[#0a2463] dark:text-[#d4af37]" key="lock" aria-hidden="true" />,
  ];

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative py-20 bg-[#f8fafc] dark:bg-black overflow-hidden"
    >
      <div className="absolute top-20 right-0 w-96 h-96 bg-[#0a2463]/5 dark:bg-[#0a2463]/20 rounded-full blur-3xl animate-aurora pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mb-16"
        >
          <span className="text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
            {aboutSec?.subtitle || 'Who We Are'}
          </span>
          <h2
            id="about-heading"
            className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
          >
            {aboutSec?.title || 'About Triveni Groups'}
          </h2>
          <p className="text-slate-600 dark:text-white/80 mt-4 text-base sm:text-lg leading-relaxed">
            {c.description ||
              'A trusted multi-service consultancy built on integrity, expertise, and a deep commitment to helping individuals and families achieve their dreams — across India and around the world.'}
          </p>
        </motion.div>

        {/* Our Story & Chairman Card Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch mb-20">
          {/* Our Story Column (7 cols) */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white dark:bg-[#091124] rounded-2xl p-8 sm:p-10 border border-[#e5e7eb] dark:border-white/15 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 mb-6 text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
                <Sparkles className="w-4 h-4 text-[#d4af37]" aria-hidden="true" />
                <span>Our Heritage & Philosophy</span>
              </div>

              <h3 className="font-heading font-bold text-2xl text-[#0a2463] dark:text-white mb-6">
                {storyHeading}
              </h3>

              <div className="space-y-5 text-slate-700 dark:text-white/85 text-sm sm:text-base leading-relaxed">
                <p>{storyPara1}</p>
                {storyPara2 && <p>{storyPara2}</p>}
                {storyPara3 && <p>{storyPara3}</p>}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#e5e7eb] dark:border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-white/75">
              <span className="font-semibold text-[#0a2463] dark:text-[#d4af37]">Values:</span>
              <span>100% Transparency</span>
              <span aria-hidden="true">·</span>
              <span>Ethical Guidance</span>
              <span aria-hidden="true">·</span>
              <span>Student-First Focus</span>
            </div>
          </motion.div>

          {/* Chairman Card Column (5 cols) */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 bg-gradient-to-b from-[#0a2463] to-black text-white rounded-2xl p-8 sm:p-10 border border-[#d4af37]/40 shadow-xl flex flex-col justify-between relative overflow-hidden"
          >
            <div className="absolute -top-8 -right-8 w-56 h-56 bg-[#d4af37]/15 rounded-full blur-2xl animate-aurora pointer-events-none" />
            <div className="absolute -bottom-8 -left-8 w-56 h-56 bg-[#0a2463]/40 rounded-full blur-2xl animate-aurora-reverse pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center gap-5 mb-6">
                <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-[#d4af37] shadow-lg shrink-0">
                  <img
                    src={portraitUrl}
                    alt={`${chairmanName} - ${chairmanRole}`}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-xl text-white">
                    {chairmanName}
                  </h3>
                  <p className="text-[#d4af37] text-xs font-semibold">
                    {chairmanNickname}
                  </p>
                  <p className="text-white/80 text-xs font-medium mt-0.5">
                    {chairmanRole}
                  </p>
                </div>
              </div>

              <p className="text-white/90 text-xs sm:text-sm leading-relaxed mb-6">
                {chairmanBio}
              </p>
            </div>

            <div className="relative z-10 pt-6 border-t border-white/15">
              <div className="flex items-start gap-3">
                <Quote className="w-6 h-6 text-[#d4af37] shrink-0 opacity-90" aria-hidden="true" />
                <div>
                  <blockquote className="text-sm font-medium italic text-white leading-snug">
                    "{chairmanQuote}"
                  </blockquote>
                  <span className="block text-xs text-[#d4af37] mt-1.5 font-semibold">
                    — {chairmanName}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* What Sets Us Apart (4 cards) */}
        <div className="mb-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="text-center max-w-2xl mx-auto mb-10"
          >
            <h3 className="font-heading font-bold text-2xl sm:text-3xl text-[#0a2463] dark:text-white tracking-tight">
              What Sets Us Apart
            </h3>
            <p className="text-slate-600 dark:text-white/75 mt-2 text-sm">
              Our principles shape every interaction with students and parents.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHAT_SETS_US_APART.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                whileHover={{ y: -4 }}
                className="bg-white dark:bg-[#091124] rounded-2xl p-6 border border-[#e5e7eb] dark:border-white/15 shadow-sm hover:shadow-lg hover:border-[#d4af37]/50 transition-all"
              >
                <div className="w-10 h-10 rounded-lg bg-[#0a2463] text-[#d4af37] flex items-center justify-center font-heading font-bold text-sm mb-4 tabular-nums">
                  0{idx + 1}
                </div>
                <h4 className="font-heading font-bold text-lg text-[#0a2463] dark:text-white mb-2">
                  {item.title}
                </h4>
                <p className="text-slate-600 dark:text-white/75 text-xs sm:text-sm leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* 4 Trust Badges Strip */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="bg-white dark:bg-[#091124] rounded-2xl p-6 sm:p-8 border border-[#e5e7eb] dark:border-white/15 shadow-sm"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 divide-y sm:divide-y-0 sm:divide-x divide-[#e5e7eb] dark:divide-white/10">
            {TRUST_BADGES.map((badge, idx) => (
              <div
                key={badge.title}
                className={`flex items-center gap-4 group ${idx > 0 ? 'pt-4 sm:pt-0 sm:pl-6' : ''}`}
              >
                <div className="w-12 h-12 rounded-lg bg-[#0a2463]/5 dark:bg-white/10 border border-[#d4af37]/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200">
                  {trustBadgeIcons[idx]}
                </div>
                <div>
                  <h5 className="font-heading font-bold text-sm text-[#0a2463] dark:text-white">
                    {badge.title}
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-white/70 mt-0.5">
                    {badge.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
