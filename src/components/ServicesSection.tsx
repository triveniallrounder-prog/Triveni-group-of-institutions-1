import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Stethoscope,
  Briefcase,
  Laptop,
  Globe2,
  Landmark,
  HeartHandshake,
  Users2,
  ExternalLink,
  ChevronRight,
  ArrowUpRight,
  Star,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SERVICES_LIST } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';
import type { CmsServiceItem } from '../types/cms';

type ServiceFilter = 'all' | 'admissions' | 'careers';

export const ServicesSection: React.FC = () => {
  const { navigateToSite, openCollegeModal, selectEnquiryService, siteData } = useApp();
  const [filter, setFilter] = useState<ServiceFilter>('all');

  const getIcon = (id: string) => {
    switch (id) {
      case 'engineering-admissions':
        return <GraduationCap className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'medical-admissions':
        return <Stethoscope className="w-6 h-6 text-[#047857] dark:text-emerald-400" aria-hidden="true" />;
      case 'work-visa':
        return <Briefcase className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'itc-mnc-jobs':
        return <Laptop className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'higher-studies-abroad':
        return <Globe2 className="w-6 h-6 text-[#047857] dark:text-emerald-400" aria-hidden="true" />;
      case 'education-loans':
        return <Landmark className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'social-service':
        return <HeartHandshake className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'marriage-bureau':
        return <Users2 className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      default:
        return <GraduationCap className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
    }
  };

  const groupsServices: CmsServiceItem[] = useMemo(() => {
    const cms = siteData?.services?.filter((s) => s.siteScope === 'main' && s.isVisible);
    if (cms && cms.length > 0) {
      return cms;
    }
    return SERVICES_LIST.filter((s) => s.category === 'groups').map((s, idx) => ({
      id: s.id,
      siteScope: 'main',
      number: s.number,
      title: s.title,
      subtitle: s.subtitle,
      description: s.description,
      price: '',
      discountPrice: '',
      category:
        s.id === 'engineering-admissions' || s.id === 'medical-admissions' || s.id === 'education-loans'
          ? 'Admissions & Loans'
          : 'Careers, Visas & Care',
      tags: [],
      availabilityStatus: 'Available',
      isFeatured: false,
      images: [],
      buttonText: s.buttonText || 'Learn More',
      actionType: s.actionType || 'enquiry',
      collegeType: s.collegeType,
      highlights: s.highlights,
      sortOrder: idx,
      isVisible: true,
    }));
  }, [siteData?.services]);

  const filteredServices = groupsServices.filter((s) => {
    if (filter === 'all') return true;
    const catLower = (s.category || '').toLowerCase();
    const isAdmission =
      catLower.includes('admission') ||
      catLower.includes('loan') ||
      s.id === 'engineering-admissions' ||
      s.id === 'medical-admissions' ||
      s.id === 'education-loans';
    if (filter === 'admissions') return isAdmission;
    return !isAdmission;
  });

  const handleServiceAction = (service: CmsServiceItem) => {
    if (service.actionType === 'college-modal') {
      openCollegeModal(service.collegeType || 'engineering');
    } else if (service.actionType === 'overseas-scroll') {
      navigateToSite('overseas');
    } else {
      selectEnquiryService(service.title);
    }
  };

  const tabs: { id: ServiceFilter; label: string }[] = [
    { id: 'all', label: `All Services (${groupsServices.length})` },
    { id: 'admissions', label: 'Admissions & Loans' },
    { id: 'careers', label: 'Careers, Visas & Care' },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setFilter(tabs[(idx + 1) % tabs.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setFilter(tabs[(idx - 1 + tabs.length) % tabs.length].id);
    }
  };

  const overseasHandoff = siteData?.sections?.find((s) => s.sectionKey === 'main-overseas-handoff');

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="relative py-20 bg-white dark:bg-[#050a18] overflow-hidden"
    >
      {/* Subtle ambient background glow */}
      <div className="absolute top-12 left-1/4 w-96 h-96 bg-[#0a2463]/5 dark:bg-[#0a2463]/20 rounded-full blur-3xl animate-aurora pointer-events-none" />
      <div className="absolute bottom-12 right-1/4 w-80 h-80 bg-[#d4af37]/5 dark:bg-[#d4af37]/10 rounded-full blur-3xl animate-aurora-reverse pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div className="max-w-2xl">
            <span className="text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
              What We Offer
            </span>
            <h2
              id="services-heading"
              className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
            >
              Our Services
            </h2>
            <p className="text-slate-600 dark:text-white/75 mt-3 text-base leading-relaxed">
              From admissions to abroad studies, visas to career placements — we provide comprehensive consultancy services tailored to your needs and aspirations.
            </p>
          </div>

          {/* Accessible Category Filter Tablist with Sliding layoutId */}
          <div
            role="tablist"
            aria-label="Filter Triveni Groups services"
            className="flex items-center gap-1 p-1 bg-white dark:bg-[#091124] rounded-lg border border-[#e5e7eb] dark:border-white/15 self-start md:self-auto shadow-xs"
          >
            {tabs.map((tab, idx) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`relative px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : 'text-slate-700 dark:text-white/75 hover:text-[#0a2463] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="services-tab-indicator"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md shadow-xs bg-[#0a2463]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Services Grid */}
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredServices.map((service, idx) => (
              <motion.div
                layout
                key={service.id}
                initial={{ opacity: 0, y: 18, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.3, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -5 }}
                className={`group bg-white dark:bg-[#091124] rounded-2xl p-6 border shadow-sm hover:shadow-xl hover:border-[#d4af37]/60 transition-all duration-200 flex flex-col justify-between ${
                  service.isFeatured
                    ? 'border-[#d4af37]/70 dark:border-[#d4af37]/60'
                    : 'border-[#e5e7eb] dark:border-white/15'
                }`}
              >
                <div>
                  {/* Optional Service Thumbnail from CMS */}
                  {service.images && service.images.length > 0 && service.images[0] && (
                    <div className="mb-4 rounded-xl overflow-hidden aspect-[16/9] border border-[#e5e7eb] dark:border-white/10">
                      <img
                        src={service.images[0]}
                        alt={service.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}

                  {/* Header with Icon and Editorial Number */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-12 h-12 rounded-lg bg-[#0a2463]/5 dark:bg-white/10 border border-[#d4af37]/30 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                      {getIcon(service.id)}
                    </div>
                    <div className="flex items-center gap-2">
                      {service.isFeatured && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#d4af37]">
                          <Star className="w-3 h-3 fill-[#d4af37]" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}
                      <span className="font-mono text-xs font-semibold text-slate-500 dark:text-[#d4af37]/80 tabular-nums">
                        {service.number}
                      </span>
                    </div>
                  </div>

                  {/* Subtitle + Optional Availability Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wide uppercase text-slate-600 dark:text-[#d4af37]">
                      {service.subtitle}
                    </span>
                    {service.availabilityStatus && service.availabilityStatus !== 'Available' && (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        {service.availabilityStatus}
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="font-heading font-bold text-lg text-[#0a2463] dark:text-white mt-1 mb-2">
                    {service.title}
                  </h3>

                  {/* Pricing (if configured in CMS) */}
                  {(service.price || service.discountPrice) && (
                    <div className="flex items-baseline gap-2 mb-3 tabular-nums">
                      {service.discountPrice ? (
                        <>
                          <span className="text-sm font-bold text-[#047857] dark:text-emerald-400">
                            {service.discountPrice}
                          </span>
                          {service.price && (
                            <span className="text-xs text-slate-400 line-through">{service.price}</span>
                          )}
                        </>
                      ) : (
                        <span className="text-sm font-bold text-[#0a2463] dark:text-[#d4af37]">
                          {service.price}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Description */}
                  <p className="text-slate-600 dark:text-white/75 text-xs sm:text-sm leading-relaxed mb-5">
                    {service.description}
                  </p>

                  {/* Highlights */}
                  {service.highlights && service.highlights.length > 0 && (
                    <div className="space-y-1.5 mb-6 pt-3 border-t border-[#e5e7eb] dark:border-white/10">
                      {service.highlights.map((h, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-slate-600 dark:text-white/75">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] shrink-0" aria-hidden="true" />
                          <span className="truncate">{h}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => handleServiceAction(service)}
                  className={`btn-shimmer w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                    service.actionType === 'college-modal'
                      ? 'bg-[#0a2463] hover:bg-[#081d4f] text-white shadow-sm'
                      : service.actionType === 'overseas-scroll'
                      ? 'bg-[#047857] hover:bg-[#065f46] text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-white/10 hover:bg-[#0a2463] dark:hover:bg-[#d4af37] text-[#0a2463] dark:text-white hover:text-white dark:hover:text-[#0a2463]'
                  }`}
                >
                  <span>{service.buttonText || 'Learn More'}</span>
                  {service.actionType === 'college-modal' ? (
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  )}
                </motion.button>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Partner Website Handoff Card for Triveni Overseas */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mt-12 rounded-2xl bg-gradient-to-r from-[#0a2463] via-[#051236] to-black p-6 sm:p-8 border border-[#d4af37]/35 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-[#047857] text-white flex items-center justify-center shrink-0">
              <Globe2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {overseasHandoff?.subtitle || 'Dedicated Study Abroad Portal'}
              </span>
              <h3 className="font-heading font-bold text-xl text-white mt-0.5">
                {overseasHandoff?.title || 'Higher Studies Abroad? Visit Triveni Overseas'}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-2xl">
                {overseasHandoff?.content?.body ||
                  'All international university admissions, 6 country guides (USA, UK, Canada, Australia, Germany, Ireland), 5-step process, scholarships, and visa assistance live on our collaborating Triveni Overseas site.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateToSite('overseas')}
            className="btn-shimmer inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] text-xs font-bold uppercase tracking-wider shadow-md transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Triveni Overseas Site</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};
