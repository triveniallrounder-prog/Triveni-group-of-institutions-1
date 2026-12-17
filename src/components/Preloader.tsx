import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/ThemeContext';

export const Preloader: React.FC = () => {
  const { siteData, activeSite } = useApp();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return false;
    }
    return true;
  });

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      setVisible(false);
    }, 650);
    return () => clearTimeout(timer);
  }, [visible]);

  const logoUrl =
    activeSite === 'overseas'
      ? siteData?.branding?.overseasLogoUrl || '/assets/aistudio/TRIVENI_OVERSEAS_LOGO__5fd6ae04.jpeg'
      : siteData?.branding?.logoUrl || '/assets/aistudio/TRIVENI_GROUPS_LOGO_56f634e6.png';
  const brandName = siteData?.branding?.siteName || 'Triveni Groups';
  const overseasName = siteData?.branding?.overseasName || 'Triveni Overseas';
  const tagline = siteData?.branding?.tagline || 'Your Gateway to a Brighter Future';

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* Secondary Trailing Accent Veil Overlay */}
          <motion.div
            key="triveni-preloader-veil"
            initial={{ opacity: 0.9, y: 0 }}
            exit={{
              opacity: 0,
              y: '-100%',
              transition: { duration: 0.62, delay: 0.06, ease: [0.16, 1, 0.3, 1] },
            }}
            className="fixed inset-0 z-[99] bg-gradient-to-b from-[#0a2463] via-[#d4af37]/80 to-[#047857] pointer-events-none"
            aria-hidden="true"
          />

          {/* Primary Obsidian Curtain Overlay */}
          <motion.div
            key="triveni-preloader"
            initial={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              y: '-100%',
              transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
            }}
            className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden select-none"
            aria-hidden="true"
          >
            {/* Ambient glow orbs & diagonal light sweep overlay */}
            <div className="absolute w-80 h-80 rounded-full bg-[#0a2463]/45 blur-3xl animate-aurora pointer-events-none" />
            <div className="absolute w-72 h-72 rounded-full bg-[#d4af37]/18 blur-3xl animate-aurora-reverse pointer-events-none" />
            <div className="absolute -inset-x-24 top-1/4 h-44 bg-gradient-to-r from-transparent via-[#d4af37]/12 to-transparent blur-2xl animate-overlay-sweep pointer-events-none" />

            {/* Dual rotating loader rings + pulsing halo + emblem */}
            <div className="relative flex items-center justify-center mb-6">
              <div className="absolute w-32 h-32 rounded-full bg-[#d4af37]/15 blur-xl animate-halo-pulse pointer-events-none" />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                className="w-24 h-24 rounded-full border-2 border-transparent border-t-[#d4af37] border-r-[#0a2463]"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
                className="absolute w-18 h-18 rounded-full border-2 border-transparent border-b-[#d4af37]/80 border-l-white/40"
              />
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="absolute w-14 h-14 rounded-xl bg-white p-1 flex items-center justify-center shadow-lg border border-[#d4af37]/60 overflow-hidden"
              >
                <img
                  src={logoUrl}
                  alt={`${brandName} Logo`}
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </motion.div>
            </div>

            {/* Brand Lockup */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.08 }}
              className="text-center px-4"
            >
              <div className="flex items-center justify-center gap-2 font-heading font-bold text-lg text-white tracking-tight">
                <span>{brandName}</span>
                <span className="text-[#d4af37]">×</span>
                <span className="text-[#d4af37]">{overseasName}</span>
              </div>
              <p className="text-xs text-white/70 mt-1 tracking-wide">
                {tagline}
              </p>
            </motion.div>

            {/* Smooth progress bar */}
            <div className="w-44 h-1 rounded-full bg-white/15 mt-6 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-full w-full bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-white"
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

