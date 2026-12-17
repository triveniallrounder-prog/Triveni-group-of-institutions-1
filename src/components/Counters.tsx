import React, { useEffect, useRef, useState } from 'react';
import { Users, Globe2, Clock, Layers } from 'lucide-react';
import { motion, useInView } from 'motion/react';
import { COUNTERS } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';

const AnimatedCounterValue: React.FC<{ rawValue: string }> = ({ rawValue }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const match = rawValue.match(/^(\d+)(.*)$/);
  const target = match ? parseInt(match[1], 10) : 0;
  const suffix = match ? match[2] : '';

  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || !match) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(target);
      return;
    }

    const duration = 1200;
    const startTime = performance.now();
    let frameId: number;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, target, match]);

  return (
    <div
      ref={ref}
      className="font-heading font-extrabold text-3xl sm:text-4xl text-[#0a2463] dark:text-white tabular-nums tracking-tight mb-1"
    >
      {match ? `${display}${suffix}` : rawValue}
    </div>
  );
};

export const Counters: React.FC = () => {
  const { language, siteData } = useApp();

  const cmsCountersSection = siteData?.sections?.find(
    (s) => s.siteScope === 'main' && s.sectionKey === 'main-counters'
  );
  const items =
    Array.isArray(cmsCountersSection?.content?.items) && cmsCountersSection.content.items.length > 0
      ? cmsCountersSection.content.items.map((it: any, idx: number) => ({
          value: `${it.value}${it.suffix || ''}`,
          label: it.label,
          teluguLabel: COUNTERS[idx]?.teluguLabel || it.label,
          sub: it.sub || '',
        }))
      : COUNTERS;

  const icons = [
    <Users className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" key="users" />,
    <Globe2 className="w-6 h-6 text-[#047857] dark:text-emerald-400" key="globe" />,
    <Clock className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" key="clock" />,
    <Layers className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" key="layers" />,
  ];

  return (
    <section aria-label="Consultancy impact metrics" className="relative -mt-10 z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white dark:bg-[#091124] rounded-2xl shadow-xl border border-[#e5e7eb] dark:border-white/15 p-6 sm:p-8"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 divide-y sm:divide-y-0 sm:divide-x divide-[#e5e7eb] dark:divide-white/10">
          {items.map((item: any, idx: number) => (
            <motion.div
              key={`${item.label}-${idx}`}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className={`flex flex-col items-center text-center group ${
                idx > 0 ? 'pt-4 sm:pt-0 sm:pl-6' : ''
              }`}
            >
              <div className="w-12 h-12 rounded-lg bg-[#0a2463]/5 dark:bg-white/10 border border-[#d4af37]/30 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-200">
                {icons[idx % icons.length]}
              </div>

              <AnimatedCounterValue rawValue={item.value} />

              <div className="font-heading font-semibold text-sm text-[#0a2463] dark:text-white mb-0.5">
                {language === 'en' ? item.label : item.teluguLabel}
              </div>

              <div className="text-xs text-slate-600 dark:text-white/70">
                {item.sub}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </section>
  );
};


