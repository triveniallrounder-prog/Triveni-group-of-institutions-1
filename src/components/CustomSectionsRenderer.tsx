import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/ThemeContext';
import type { SiteScope } from '../types/cms';

export const CustomSectionsRenderer: React.FC<{ scope: SiteScope }> = ({ scope }) => {
  const { siteData, selectEnquiryService, navigateToSite } = useApp();

  const customSections = (siteData?.sections || []).filter(
    (s) =>
      s.siteScope === scope &&
      s.isVisible &&
      (s.sectionType === 'custom_banner' || s.sectionType === 'custom_page')
  );

  if (customSections.length === 0) return null;

  const isExternalUrl = (href: string) => /^https?:\/\//i.test(href);

  const handleCta = (href: string, label: string) => {
    if (!href || href === '#contact') {
      selectEnquiryService(label || 'General Advisory', scope === 'overseas' ? 'overseas' : 'groups');
      return;
    }
    if (href === '/overseas') {
      navigateToSite('overseas');
      return;
    }
    if (href === '/') {
      navigateToSite('groups');
      return;
    }
    if (href.startsWith('#')) {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-8 py-12 bg-[#f8fafc] dark:bg-black">
      {customSections.map((sec) => {
        const isBanner = sec.sectionType === 'custom_banner';
        return (
          <section
            key={sec.id}
            id={sec.pageSlug || sec.sectionKey}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
          >
            <div
              className={`rounded-2xl border overflow-hidden p-6 sm:p-10 ${
                isBanner
                  ? 'bg-gradient-to-r from-[#0a2463] via-[#051236] to-black border-[#d4af37]/35 text-white'
                  : 'bg-white dark:bg-[#091124] border-[#e5e7eb] dark:border-white/15 text-[#0a2463] dark:text-white'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className={sec.content?.imageUrl ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'}>
                  {sec.subtitle && (
                    <div
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        isBanner ? 'text-[#d4af37]' : 'text-[#0a2463] dark:text-[#d4af37]'
                      }`}
                    >
                      {sec.subtitle}
                    </div>
                  )}
                  <h2 className="font-heading font-bold text-2xl sm:text-3xl tracking-tight text-balance">
                    {sec.title}
                  </h2>
                  {sec.content?.body && (
                    <p
                      className={`text-sm sm:text-base leading-relaxed whitespace-pre-line ${
                        isBanner ? 'text-white/85' : 'text-slate-600 dark:text-white/80'
                      }`}
                    >
                      {sec.content.body}
                    </p>
                  )}
                  {sec.content?.ctaLabel && (
                    <div className="pt-2">
                      {isExternalUrl(sec.content?.ctaHref || '') ? (
                        <a
                          href={sec.content.ctaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          <span>{sec.content.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCta(sec.content?.ctaHref || '#contact', sec.title)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] text-xs font-bold uppercase tracking-wider transition-colors"
                        >
                          <span>{sec.content.ctaLabel}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {sec.content?.imageUrl && (
                  <div className="lg:col-span-5">
                    <div className="aspect-[16/10] rounded-xl overflow-hidden border border-white/15 bg-black/20">
                      <img
                        src={sec.content.imageUrl}
                        alt={sec.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
};
