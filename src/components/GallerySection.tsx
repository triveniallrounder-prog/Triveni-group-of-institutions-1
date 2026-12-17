import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  X,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  Images,
  GraduationCap,
  Users,
  Building2,
  Award,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/ThemeContext';

interface GalleryItem {
  id: string;
  src: string;
  title: string;
  altText: string;
  category: string;
  description: string;
  albumTitle?: string;
}

interface PhotoFreeSlot {
  id: string;
  title: string;
  category: string;
  categoryLabel: string;
  description: string;
  location: string;
  icon: 'users' | 'graduation' | 'building' | 'award';
}

const DEFAULT_CATEGORY_LABELS: Record<string, string> = {
  counselling: 'Counseling Sessions',
  success: 'Success Stories',
  campus: 'Partner Campuses',
  outreach: 'Community & Seminars',
};

const PHOTO_FREE_SLOTS: PhotoFreeSlot[] = [
  {
    id: 'slot-main-1',
    title: 'Guntur Head Office Counseling Desk',
    category: 'counselling',
    categoryLabel: 'Counseling Sessions',
    description:
      'One-on-one EAPCET, JEE, and NEET guidance sessions with parents and students at Indhrabhavanam.',
    location: 'Guntur, AP',
    icon: 'users',
  },
  {
    id: 'slot-main-2',
    title: 'Engineering & Medical Seat Milestones',
    category: 'success',
    categoryLabel: 'Success Stories',
    description:
      'Celebrating top-ranked admissions across Andhra Pradesh, Telangana, Karnataka, and Tamil Nadu.',
    location: 'South India Campuses',
    icon: 'graduation',
  },
  {
    id: 'slot-main-3',
    title: 'Partner Universities & Institutional Visits',
    category: 'campus',
    categoryLabel: 'Partner Campuses',
    description:
      'Inspections and direct collaboration meetings with accredited engineering and medical institutions.',
    location: 'Partner Institutions',
    icon: 'building',
  },
  {
    id: 'slot-main-4',
    title: 'Career Orientation & Social Outreach',
    category: 'outreach',
    categoryLabel: 'Community & Seminars',
    description:
      'Student scholarship drives, rural career guidance camps, and MNC interview readiness workshops.',
    location: 'Andhra Pradesh',
    icon: 'award',
  },
];

export const GallerySection: React.FC = () => {
  const { language, siteData } = useApp();
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [selectedImage, setSelectedImage] = useState<GalleryItem | null>(null);

  const gallerySec = useMemo(
    () => siteData?.sections?.find((s) => s.siteScope === 'main' && s.sectionKey === 'main-gallery'),
    [siteData?.sections]
  );

  const headingKicker =
    gallerySec?.subtitle || (language === 'en' ? 'Curated Visual Archive' : 'మా సేవల దృశ్యమాలిక');
  const headingTitle = gallerySec?.title || 'Campus & Career Chronicle';
  const headingDescription =
    gallerySec?.content?.description ||
    'Dedicated showcase spaces for student counseling milestones, convocation events, and career workshops in Guntur.';

  const cmsAlbums = useMemo(
    () => (siteData?.albums || []).filter((a) => a.siteScope === 'main' && a.isVisible),
    [siteData?.albums]
  );

  const galleryItems: GalleryItem[] = useMemo(() => {
    const cmsPhotos: GalleryItem[] = [];
    for (const album of cmsAlbums) {
      const photos = (album.photos || []).filter((p) => p.isVisible);
      for (const p of photos) {
        cmsPhotos.push({
          id: p.id,
          src: p.url,
          title: p.title || album.title,
          altText: p.altText || p.title || album.title,
          category: (p.category || album.category || 'counselling').toLowerCase(),
          description: p.caption || album.description || '',
          albumTitle: album.title,
        });
      }
    }
    return cmsPhotos;
  }, [cmsAlbums]);

  const hasPhotos = galleryItems.length > 0;

  const filters = useMemo(() => {
    if (hasPhotos) {
      const uniqueCats = Array.from(new Set(galleryItems.map((g) => g.category).filter(Boolean)));
      const list = [{ id: 'all', label: 'All Photos' }];
      for (const cat of uniqueCats) {
        list.push({
          id: cat,
          label: DEFAULT_CATEGORY_LABELS[cat] || cat.charAt(0).toUpperCase() + cat.slice(1),
        });
      }
      return list;
    }

    return [
      { id: 'all', label: 'All Collections' },
      { id: 'counselling', label: 'Counseling Sessions' },
      { id: 'success', label: 'Success Stories' },
      { id: 'campus', label: 'Partner Campuses' },
      { id: 'outreach', label: 'Community & Seminars' },
    ];
  }, [hasPhotos, galleryItems]);

  const filteredPhotos = useMemo(() => {
    if (activeFilter === 'all') return galleryItems;
    return galleryItems.filter((item) => item.category === activeFilter);
  }, [galleryItems, activeFilter]);

  const filteredSlots = useMemo(() => {
    if (activeFilter === 'all') return PHOTO_FREE_SLOTS;
    return PHOTO_FREE_SLOTS.filter((slot) => slot.category === activeFilter);
  }, [activeFilter]);

  const navigateLightbox = useCallback(
    (dir: -1 | 1) => {
      if (!selectedImage || filteredPhotos.length === 0) return;
      const idx = filteredPhotos.findIndex((item) => item.id === selectedImage.id);
      const nextIdx = (idx + dir + filteredPhotos.length) % filteredPhotos.length;
      setSelectedImage(filteredPhotos[nextIdx]);
    },
    [selectedImage, filteredPhotos]
  );

  useEffect(() => {
    if (!selectedImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedImage(null);
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      if (e.key === 'ArrowRight') navigateLightbox(1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, navigateLightbox]);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveFilter(filters[(idx + 1) % filters.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveFilter(filters[(idx - 1 + filters.length) % filters.length].id);
    }
  };

  const renderSlotIcon = (icon: PhotoFreeSlot['icon']) => {
    switch (icon) {
      case 'graduation':
        return <GraduationCap className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'building':
        return <Building2 className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      case 'award':
        return <Award className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
      default:
        return <Users className="w-6 h-6 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />;
    }
  };

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className="py-20 bg-white dark:bg-[#050a18]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12"
        >
          <div className="max-w-2xl">
            <span className="text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
              {headingKicker}
            </span>
            <h2
              id="gallery-heading"
              className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
            >
              {headingTitle}
            </h2>
            <p className="text-slate-600 dark:text-white/75 mt-2 text-sm sm:text-base">
              {headingDescription}
            </p>
          </div>

          {/* Filter Tablist */}
          <div
            role="tablist"
            aria-label="Filter gallery collections"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#f8fafc] dark:bg-black/60 rounded-lg border border-[#e5e7eb] dark:border-white/15 self-start md:self-auto text-xs font-medium"
          >
            {filters.map((f, idx) => {
              const active = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(f.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`relative px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white font-semibold'
                      : 'text-slate-700 dark:text-white/75 hover:text-[#0a2463] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="gallery-filter-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-[#0a2463] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Gallery Content: Render real Admin-uploaded photos when present, or clean photo-free showcase cards */}
        {hasPhotos ? (
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredPhotos.map((item, idx) => (
                <motion.div
                  layout
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.3, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -4 }}
                  onClick={() => setSelectedImage(item)}
                  className="group relative cursor-pointer overflow-hidden rounded-2xl bg-slate-100 dark:bg-black border border-[#e5e7eb] dark:border-white/15 shadow-sm hover:shadow-xl transition-shadow duration-200 aspect-[4/3]"
                  role="button"
                  tabIndex={0}
                  aria-label={`View photo: ${item.title}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedImage(item);
                    }
                  }}
                >
                  <img
                    src={item.src}
                    alt={item.altText}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                    referrerPolicy="no-referrer"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-[#0a2463]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5 text-white">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#d4af37] mb-1 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                      {item.albumTitle || 'Tap to view'}
                    </span>
                    <h4 className="font-heading font-semibold text-sm leading-snug translate-y-2 group-hover:translate-y-0 transition-transform duration-300 delay-75">
                      {item.title}
                    </h4>
                  </div>

                  <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/70 backdrop-blur-md text-[#d4af37] flex items-center justify-center opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300">
                    <ZoomIn className="w-4 h-4" aria-hidden="true" />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <div className="space-y-6">
            <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredSlots.map((slot, idx) => (
                  <motion.article
                    layout
                    key={slot.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.25, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    whileHover={{ y: -4 }}
                    className="overlay-card-sheen group rounded-2xl bg-[#f8fafc] dark:bg-[#091124] border border-[#e5e7eb] dark:border-white/15 hover:border-[#0a2463]/40 dark:hover:border-[#d4af37]/40 p-6 flex flex-col justify-between min-h-[240px] shadow-xs hover:shadow-lg transition-all duration-200"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-5">
                        <div className="w-11 h-11 rounded-xl bg-white dark:bg-black/60 border border-[#e5e7eb] dark:border-white/15 flex items-center justify-center shrink-0">
                          {renderSlotIcon(slot.icon)}
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-white/55">
                          0{idx + 1}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-white/60 mb-2">
                        <span>{slot.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{slot.location}</span>
                      </div>

                      <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white leading-snug mb-2">
                        {slot.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-white/75 leading-relaxed">
                        {slot.description}
                      </p>
                    </div>

                    <div className="pt-4 mt-5 border-t border-[#e5e7eb] dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-white/60">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Images className="w-3.5 h-3.5 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />
                        <span>Gallery Slot Ready</span>
                      </span>
                      <span className="tabular-nums">0 Photos</span>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </motion.div>

            <div className="rounded-xl bg-[#f8fafc] dark:bg-[#091124] border border-[#e5e7eb] dark:border-white/15 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-white/75">
              <span>
                <strong className="text-[#0a2463] dark:text-white font-semibold">
                  {cmsAlbums[0]?.title || headingTitle}:
                </strong>{' '}
                No photos uploaded yet. New photographs added from the Admin Gallery Manager will publish here automatically.
              </span>
              <span className="tabular-nums font-medium text-slate-500 dark:text-white/60 whitespace-nowrap">
                {cmsAlbums.length || 1} Collection{(cmsAlbums.length || 1) > 1 ? 's' : ''} Configured
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Overlay Modal (shown when admin-uploaded photos are clicked) */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            key="gallery-lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setSelectedImage(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-title"
          >
            <div className="fixed w-[480px] h-[480px] rounded-full bg-[#d4af37]/15 blur-3xl animate-halo-pulse pointer-events-none" />
            <motion.div
              key="gallery-lightbox-card"
              initial={{ opacity: 0, scale: 0.92, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="relative max-w-4xl w-full bg-[#050a18] border border-white/20 rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-1 w-full bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-[#0a2463]"
              />
              <motion.button
                whileHover={{ scale: 1.08, rotate: 90 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedImage(null)}
                className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-[#0a2463] text-white border border-white/20 flex items-center justify-center transition-colors"
                aria-label="Close Lightbox"
              >
                <X className="w-5 h-5" />
              </motion.button>

              {filteredPhotos.length > 1 && (
                <>
                  <motion.button
                    whileHover={{ scale: 1.1, x: -2 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => navigateLightbox(-1)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-[#0a2463] text-white border border-white/20 flex items-center justify-center backdrop-blur-md"
                    aria-label="Previous Image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.1, x: 2 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => navigateLightbox(1)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/80 hover:bg-[#0a2463] text-white border border-white/20 flex items-center justify-center backdrop-blur-md"
                    aria-label="Next Image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </motion.button>
                </>
              )}

              <div className="max-h-[68vh] overflow-hidden bg-black flex items-center justify-center relative">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={selectedImage.id}
                    src={selectedImage.src}
                    alt={selectedImage.altText}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="max-h-[68vh] w-auto object-contain mx-auto"
                    referrerPolicy="no-referrer"
                  />
                </AnimatePresence>
              </div>

              <div className="p-6 bg-[#050a18] border-t border-white/15 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#d4af37] font-semibold">
                    {selectedImage.albumTitle || 'Triveni Photo Archive'}
                  </span>
                  <h3 id="lightbox-title" className="font-heading font-bold text-lg text-white mt-0.5">
                    {selectedImage.title}
                  </h3>
                  {selectedImage.description && (
                    <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-xl">
                      {selectedImage.description}
                    </p>
                  )}
                </div>

                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setSelectedImage(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-[#d4af37] text-white hover:text-[#0a2463] border border-white/20 transition-colors whitespace-nowrap"
                >
                  Close Preview
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
