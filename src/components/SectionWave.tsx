import React from 'react';
import { motion } from 'motion/react';

export interface SectionWaveProps {
  /** Background class of the section above the wave */
  topBgClass?: string;
  /** Tailwind fill-* class matching the section below the wave */
  fillClass: string;
  /** Optional Tailwind fill-* class for the ambient rear wave layers */
  secondaryFillClass?: string;
  /** Optional Tailwind stroke-* class for the subtle crest highlight line */
  accentStrokeClass?: string;
  /** Visual flow variation across sections */
  variant?: 'crest' | 'gentle' | 'reverse';
  /** Overlay mode for bottom of Hero section (transparent top background) */
  overlay?: boolean;
  /** Additional wrapper classes */
  className?: string;
}

const FRONT_PATH =
  'M 0 56 C 240 28, 480 28, 720 56 C 960 84, 1200 84, 1440 56 C 1680 28, 1920 28, 2160 56 C 2400 84, 2640 84, 2880 56 L 2880 98 L 0 98 Z';

const FRONT_CREST =
  'M 0 56 C 240 28, 480 28, 720 56 C 960 84, 1200 84, 1440 56 C 1680 28, 1920 28, 2160 56 C 2400 84, 2640 84, 2880 56';

const MID_PATH =
  'M 0 50 C 240 78, 480 78, 720 50 C 960 22, 1200 22, 1440 50 C 1680 78, 1920 78, 2160 50 C 2400 22, 2640 22, 2880 50 L 2880 98 L 0 98 Z';

const BACK_PATH =
  'M 0 32 C 240 32, 480 74, 720 74 C 960 74, 1200 32, 1440 32 C 1680 32, 1920 74, 2160 74 C 2400 74, 2640 32, 2880 32 L 2880 98 L 0 98 Z';

export const SectionWave: React.FC<SectionWaveProps> = ({
  topBgClass = 'bg-transparent',
  fillClass,
  secondaryFillClass = 'fill-[#0a2463]/15 dark:fill-[#d4af37]/15',
  accentStrokeClass = 'stroke-[#d4af37]/30',
  variant = 'crest',
  overlay = false,
  className = '',
}) => {
  const isReverse = variant === 'reverse';
  const frontDuration = variant === 'gentle' ? 22 : 17;
  const midDuration = variant === 'gentle' ? 28 : 22;
  const backDuration = variant === 'gentle' ? 34 : 27;

  return (
    <div
      aria-hidden="true"
      className={`${overlay ? 'absolute bottom-0 left-0 right-0 z-10' : 'relative -my-px z-10'} w-full h-11 sm:h-14 md:h-16 overflow-hidden pointer-events-none select-none ${topBgClass} ${className}`}
    >
      <motion.div
        initial={{ opacity: 0.72, scaleY: 0.78 }}
        whileInView={{ opacity: 1, scaleY: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className={`relative w-full h-full origin-bottom ${isReverse ? '-scale-x-100' : ''}`}
      >
        {/* Rear Phase-Shifted Ambient Wave */}
        <motion.svg
          viewBox="0 0 2880 96"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-[200%] h-full will-change-transform"
          animate={{ x: ['-50%', '0%'] }}
          transition={{ duration: backDuration, repeat: Infinity, ease: 'linear' }}
        >
          <path d={BACK_PATH} className={secondaryFillClass} />
        </motion.svg>

        {/* Middle Translucent Depth Wave */}
        <motion.svg
          viewBox="0 0 2880 96"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-[200%] h-full opacity-45 will-change-transform"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: midDuration, repeat: Infinity, ease: 'linear' }}
        >
          <path d={MID_PATH} className={fillClass} />
        </motion.svg>

        {/* Foreground Seamless Section Transition Wave + Gold Hairline Crest */}
        <motion.svg
          viewBox="0 0 2880 96"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-[200%] h-full will-change-transform"
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: frontDuration, repeat: Infinity, ease: 'linear' }}
        >
          <path d={FRONT_PATH} className={fillClass} />
          <path
            d={FRONT_CREST}
            fill="none"
            strokeWidth="1.5"
            className={accentStrokeClass}
          />
        </motion.svg>
      </motion.div>
    </div>
  );
};
