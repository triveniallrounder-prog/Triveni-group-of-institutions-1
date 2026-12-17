import React, { useState, useEffect } from 'react';
import { ArrowUp, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TRIVENI_CONTACT } from '../data/triveniData';

import { useApp } from '../context/ThemeContext';

export const FloatingControls: React.FC = () => {
  const { siteData, activeSite } = useApp();
  const [showTopBtn, setShowTopBtn] = useState(false);

  useEffect(() => {
    const checkScroll = () => {
      setShowTopBtn(window.scrollY > 400);
    };
    window.addEventListener('scroll', checkScroll, { passive: true });
    return () => window.removeEventListener('scroll', checkScroll);
  }, []);

  if (activeSite === 'admin') return null;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const whatsappNum = siteData?.businessInfo?.whatsappNumber || TRIVENI_CONTACT.whatsappNumber;
  const phoneLabel = siteData?.businessInfo?.phones?.[0]?.label || TRIVENI_CONTACT.phones[0].label;

  const whatsappHref = `https://wa.me/${whatsappNum}?text=${encodeURIComponent(
    'Hello Triveni Groups & Triveni Overseas, I would like to inquire about your educational consultancy services.'
  )}`;

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-center gap-3">
      {/* Floating WhatsApp Link with Radar Pulse Ring */}
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#047857]/45 animate-ripple pointer-events-none"
        />
        <motion.a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className="group relative w-14 h-14 rounded-full bg-[#047857] hover:bg-[#065f46] text-white shadow-xl shadow-black/25 border border-[#d4af37]/30 flex items-center justify-center"
          aria-label={`Chat with Triveni on WhatsApp (${phoneLabel})`}
        >
          <MessageSquare className="w-6 h-6 fill-white text-white" aria-hidden="true" />
          {/* Tooltip */}
          <span className="absolute right-16 px-3.5 py-2 rounded-lg bg-black text-white border border-[#d4af37]/40 text-xs font-semibold tabular-nums whitespace-nowrap shadow-lg opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150">
            Chat on WhatsApp ({phoneLabel})
          </span>
        </motion.a>
      </div>

      {/* Floating Back to Top Button */}
      <AnimatePresence>
        {showTopBtn && (
          <motion.button
            key="back-to-top"
            type="button"
            initial={{ opacity: 0, scale: 0.7, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: 12 }}
            whileHover={{ scale: 1.08, y: -2 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            onClick={scrollToTop}
            className="w-11 h-11 rounded-full bg-white dark:bg-[#091124] text-[#0a2463] dark:text-[#d4af37] hover:bg-[#f8fafc] dark:hover:bg-[#0a2463] border border-[#e5e7eb] dark:border-white/20 shadow-lg flex items-center justify-center transition-colors duration-150"
            aria-label="Scroll back to top"
          >
            <ArrowUp className="w-5 h-5" aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
