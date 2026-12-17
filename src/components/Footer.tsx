import React from 'react';
import {
  Phone,
  ArrowUp,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import { TRIVENI_CONTACT } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';

export const Footer: React.FC = () => {
  const { openAdminModal, selectEnquiryService, openCollegeModal, navigateToSite, siteData } = useApp();

  const branding = siteData?.branding;
  const business = siteData?.businessInfo;
  const logoUrl = branding?.logoUrl || '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png';
  const siteName = branding?.siteName || 'Triveni Groups';
  const overseasName = branding?.overseasName || 'Triveni Overseas';
  const tagline = branding?.tagline || 'Empowering dreams, building futures.';

  const primaryPhone = business?.phones?.[0] || TRIVENI_CONTACT.phones[0];
  const address = business?.address || TRIVENI_CONTACT.address;
  const footerAbout =
    business?.footerAbout ||
    'Your trusted partner for admissions, visas, career guidance, and comprehensive consultancy services across India and the world.';
  const footerSubAbout =
    business?.footerSubAbout ||
    'Founded by Shri V. Satyanarayana (Satayam Master) in Guntur, Andhra Pradesh. Built on complete transparency, zero hidden charges, and student-first commitment.';
  const copyrightMain =
    business?.copyrightMain || '© 2026 Triveni Groups. All rights reserved.';

  const social = business?.socialLinks;
  const socialEntries = [
    { label: 'Facebook', href: social?.facebook },
    { label: 'Instagram', href: social?.instagram },
    { label: 'LinkedIn', href: social?.linkedin },
    { label: 'YouTube', href: social?.youtube },
  ].filter((s) => Boolean(s.href && /^https?:\/\//i.test(s.href)));

  const customFooterMenus = (siteData?.menus || []).filter(
    (m) => m.siteScope === 'main' && m.location === 'footer' && m.isVisible
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-black text-white/80 relative z-10">
      {/* Top Footer Banner */}
      <div className="border-b border-white/10 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-14 h-14 rounded-xl bg-white p-1 border border-[#d4af37]/60 flex items-center justify-center shadow-lg shrink-0 overflow-hidden">
              <img
                src={logoUrl}
                alt={`${siteName} Official Logo`}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center md:justify-start">
                <span className="font-heading font-bold text-xl text-white">{siteName}</span>
                <span className="text-[#d4af37] font-bold" aria-hidden="true">×</span>
                <span className="font-heading font-semibold text-emerald-400">{overseasName}</span>
              </div>
              <p className="text-xs text-white/70 mt-0.5">{tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={`tel:${primaryPhone.raw}`}
              className="px-5 py-2.5 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white border border-[#d4af37]/40 text-xs font-semibold transition-colors flex items-center gap-2 tabular-nums whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
              <span>{primaryPhone.label}</span>
            </a>

            <button
              onClick={scrollToTop}
              className="w-10 h-10 rounded-lg bg-[#d4af37] hover:bg-[#c5a028] text-[#0a2463] flex items-center justify-center transition-colors shadow-md"
              aria-label="Back to top"
              title="Back to top"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
        {/* Col 1: About & Summary (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <h4 className="font-heading font-bold text-base text-white">
            About Our Organization
          </h4>
          <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-sm">
            {footerAbout}
          </p>
          <p className="text-xs text-white/70 leading-relaxed max-w-sm">
            {footerSubAbout}
          </p>

          <div className="pt-2 text-xs text-white/75 space-y-1">
            <p className="text-[#d4af37] font-semibold">Head Office:</p>
            <p className="text-white/75 leading-normal">{address}</p>
          </div>

          {socialEntries.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
              {socialEntries.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#d4af37] hover:text-white transition-colors font-medium"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Col 2: Services List */}
        <div>
          <h4 className="font-heading font-bold text-xs text-[#d4af37] mb-4 uppercase tracking-wider">
            Services List
          </h4>
          <ul className="space-y-2 text-xs text-white/80">
            <li>
              <button
                onClick={() => openCollegeModal('engineering')}
                className="hover:text-[#d4af37] transition-colors text-left flex items-center gap-1.5"
              >
                <ChevronRight className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>Engineering Admissions</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => openCollegeModal('medical')}
                className="hover:text-[#d4af37] transition-colors text-left flex items-center gap-1.5"
              >
                <ChevronRight className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>Medical Admissions</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => selectEnquiryService('Work Visa')}
                className="hover:text-[#d4af37] transition-colors text-left flex items-center gap-1.5"
              >
                <ChevronRight className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>Work Visa Solutions</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => selectEnquiryService('ITC & MNC Job Placements')}
                className="hover:text-[#d4af37] transition-colors text-left flex items-center gap-1.5"
              >
                <ChevronRight className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>ITC & MNC Jobs</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => selectEnquiryService('Education Loans')}
                className="hover:text-[#d4af37] transition-colors text-left flex items-center gap-1.5"
              >
                <ChevronRight className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>Education Loans</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => selectEnquiryService('Social Service')}
                className="hover:text-[#d4af37] transition-colors text-left flex items-center gap-1.5"
              >
                <ChevronRight className="w-3 h-3 text-[#d4af37]" aria-hidden="true" />
                <span>Social Service Outreach</span>
              </button>
            </li>
          </ul>
        </div>

        {/* Col 3: Triveni Overseas Partner Website */}
        <div>
          <h4 className="font-heading font-bold text-xs text-[#d4af37] mb-4 uppercase tracking-wider">
            {overseasName} Site
          </h4>
          <ul className="space-y-2 text-xs text-white/80">
            <li>
              <button
                onClick={() => navigateToSite('overseas', { overseasTab: 'destinations', overseasCountry: 'US' })}
                className="hover:text-emerald-400 transition-colors text-left flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Study in USA</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => navigateToSite('overseas', { overseasTab: 'destinations', overseasCountry: 'UK' })}
                className="hover:text-emerald-400 transition-colors text-left flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Study in UK</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => navigateToSite('overseas', { overseasTab: 'destinations', overseasCountry: 'CA' })}
                className="hover:text-emerald-400 transition-colors text-left flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Study in Canada</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => navigateToSite('overseas', { overseasTab: 'destinations', overseasCountry: 'AU' })}
                className="hover:text-emerald-400 transition-colors text-left flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Study in Australia</span>
              </button>
            </li>
            <li>
              <button
                onClick={() => navigateToSite('overseas', { overseasTab: 'destinations', overseasCountry: 'DE' })}
                className="hover:text-emerald-400 transition-colors text-left flex items-center gap-1.5"
              >
                <ArrowUpRight className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>Study in Germany</span>
              </button>
            </li>
          </ul>
        </div>

        {/* Col 4: Quick Navigation & Admin */}
        <div>
          <h4 className="font-heading font-bold text-xs text-[#d4af37] mb-4 uppercase tracking-wider">
            Quick Links
          </h4>
          <ul className="space-y-2 text-xs text-white/80">
            <li>
              <a href="#home" className="hover:text-[#d4af37] transition-colors">Home</a>
            </li>
            <li>
              <a href="#services" className="hover:text-[#d4af37] transition-colors">Our Services</a>
            </li>
            <li>
              <button
                onClick={() => navigateToSite('overseas')}
                className="hover:text-emerald-400 transition-colors inline-flex items-center gap-1 font-medium text-emerald-300"
              >
                <span>{overseasName}</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </button>
            </li>
            <li>
              <a href="#about" className="hover:text-[#d4af37] transition-colors">About Us</a>
            </li>
            <li>
              <a href="#gallery" className="hover:text-[#d4af37] transition-colors">Photo Gallery</a>
            </li>
            <li>
              <a href="#contact" className="hover:text-[#d4af37] transition-colors">Contact Us</a>
            </li>
            {customFooterMenus.map((m) => (
              <li key={m.id}>
                <a href={m.href} className="hover:text-[#d4af37] transition-colors">
                  {m.label}
                </a>
              </li>
            ))}
            <li className="pt-2">
              <button
                onClick={openAdminModal}
                className="text-[#d4af37] hover:text-white font-semibold transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin Login</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10 py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/65">
        <p>{copyrightMain}</p>
        <p>Crafted for Guntur, Andhra Pradesh & global students worldwide.</p>
      </div>
    </footer>
  );
};
