import React, { useState, useEffect } from 'react';
import { X, Search, MapPin, BookOpen, ExternalLink, GraduationCap, Stethoscope } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SAMPLE_COLLEGES, CollegeItem } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';

export const CollegeExplorerModal: React.FC = () => {
  const { collegeModalOpen, collegeModalType, closeCollegeModal, selectEnquiryService } = useApp();
  const [selectedType, setSelectedType] = useState<'engineering' | 'medical'>(collegeModalType);
  const [selectedState, setSelectedState] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFiltering, setIsFiltering] = useState(false);

  // Keep synced if modal opens with different type
  useEffect(() => {
    setSelectedType(collegeModalType);
  }, [collegeModalType]);

  // Close on Escape
  useEffect(() => {
    if (!collegeModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCollegeModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [collegeModalOpen, closeCollegeModal]);

  const triggerBriefFilterLoad = (action: () => void) => {
    setIsFiltering(true);
    action();
    setTimeout(() => {
      setIsFiltering(false);
    }, 180);
  };

  const states = ['All', 'Andhra Pradesh', 'Telangana', 'Karnataka', 'Tamil Nadu'];

  const filteredColleges = SAMPLE_COLLEGES.filter((col) => {
    if (col.type !== selectedType) return false;
    if (selectedState !== 'All' && col.state !== selectedState) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = col.name.toLowerCase().includes(q);
      const matchCity = col.city.toLowerCase().includes(q);
      const matchCourses = col.popularCourses.some((c) => c.toLowerCase().includes(q));
      if (!matchName && !matchCity && !matchCourses) return false;
    }
    return true;
  });

  const handleEnquireCollege = (college: CollegeItem) => {
    closeCollegeModal();
    selectEnquiryService(
      `${college.type === 'engineering' ? 'Engineering' : 'Medical'} Admission: ${college.name} (${college.city})`
    );
  };

  const handleTypeKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      triggerBriefFilterLoad(() =>
        setSelectedType((prev) => (prev === 'engineering' ? 'medical' : 'engineering'))
      );
    }
  };

  return (
    <AnimatePresence>
      {collegeModalOpen && (
          <motion.div
            key="college-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
            onClick={closeCollegeModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="college-modal-title"
          >
            {/* Ambient animated backdrop halo */}
            <div className="fixed w-[520px] h-[520px] rounded-full bg-[#0a2463]/35 blur-3xl animate-halo-pulse pointer-events-none" />

            <motion.div
              key="college-modal-dialog"
              initial={{ opacity: 0, scale: 0.93, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ type: 'spring', stiffness: 340, damping: 26 }}
              className="relative max-w-4xl w-full bg-white dark:bg-[#091124] rounded-2xl border border-[#e5e7eb] dark:border-white/15 shadow-2xl overflow-hidden my-8"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-1 w-full bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-[#047857]"
              />
              {/* Header */}
              <div className="p-6 sm:p-8 bg-[#f8fafc] dark:bg-black/60 border-b border-[#e5e7eb] dark:border-white/10 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5 text-xs">
                  <span className="font-semibold uppercase tracking-[0.14em] text-[#0a2463] dark:text-[#d4af37]">
                    Triveni College Directory
                  </span>
                  <span className="text-[#475569] dark:text-white/40" aria-hidden="true">·</span>
                  <span className="text-[#475569] dark:text-white/70">Andhra Pradesh & Pan-India</span>
                </div>
                <h3
                  id="college-modal-title"
                  className="font-heading font-bold text-2xl text-[#0a2463] dark:text-white"
                >
                  {selectedType === 'engineering'
                    ? 'Top Engineering Colleges by State'
                    : 'Top Medical Colleges by State'}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-white/70 mt-1">
                  Explore premier government, autonomous, and private institutions with counseling and seat guidance.
                </p>
              </div>

              <motion.button
                type="button"
                whileHover={{ rotate: 90, scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                onClick={closeCollegeModal}
                className="w-10 h-10 rounded-full bg-white dark:bg-white/10 text-[#0a2463] dark:text-white hover:bg-[#e5e7eb] dark:hover:bg-white/20 border border-[#e5e7eb] dark:border-white/15 flex items-center justify-center transition-colors shrink-0"
                aria-label="Close college directory modal"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Filter Bar */}
            <div className="p-5 sm:p-6 bg-white dark:bg-[#091124] border-b border-[#e5e7eb] dark:border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              {/* Engineering vs Medical tablist */}
              <div
                role="tablist"
                aria-label="Institution stream"
                onKeyDown={handleTypeKeyDown}
                className="flex items-center p-1 bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/10 rounded-xl relative"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedType === 'engineering'}
                  onClick={() => triggerBriefFilterLoad(() => setSelectedType('engineering'))}
                  className={`relative z-10 flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                    selectedType === 'engineering'
                      ? 'text-white'
                      : 'text-[#475569] dark:text-white/75 hover:text-[#0a2463] dark:hover:text-white'
                  }`}
                >
                  {selectedType === 'engineering' && (
                    <motion.span
                      layoutId="college-type-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 bg-[#0a2463] rounded-lg shadow-xs -z-10"
                    />
                  )}
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                  <span>Engineering (B.Tech)</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedType === 'medical'}
                  onClick={() => triggerBriefFilterLoad(() => setSelectedType('medical'))}
                  className={`relative z-10 flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                    selectedType === 'medical'
                      ? 'text-white'
                      : 'text-[#475569] dark:text-white/75 hover:text-[#0a2463] dark:hover:text-white'
                  }`}
                >
                  {selectedType === 'medical' && (
                    <motion.span
                      layoutId="college-type-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 bg-[#047857] rounded-lg shadow-xs -z-10"
                    />
                  )}
                  <Stethoscope className="w-4 h-4" aria-hidden="true" />
                  <span>Medical (MBBS/MD)</span>
                </button>
              </div>

              {/* Search Box */}
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#475569] dark:text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search college, city, or branch"
                  placeholder="Search college, city, or branch..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/15 text-xs text-[#0a2463] dark:text-white placeholder:text-[#475569] dark:placeholder:text-white/45 transition-all"
                />
              </div>
            </div>

            {/* State Filter Controls */}
            <div className="px-6 py-3 bg-[#f8fafc] dark:bg-black/40 border-b border-[#e5e7eb] dark:border-white/10 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#475569] dark:text-white/65 mr-1">
                Filter by State:
              </span>
              {states.map((st) => {
                const active = selectedState === st;
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => triggerBriefFilterLoad(() => setSelectedState(st))}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 ${
                      active
                        ? 'text-white dark:text-[#0a2463]'
                        : 'bg-white dark:bg-[#091124] text-[#0a2463] dark:text-white/80 border border-[#e5e7eb] dark:border-white/15 hover:border-[#0a2463] dark:hover:border-[#d4af37]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="college-state-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#0a2463] dark:bg-[#d4af37] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{st}</span>
                  </button>
                );
              })}
            </div>

            {/* Colleges List */}
            <div className="p-6 max-h-[50vh] overflow-y-auto space-y-4">
              {isFiltering ? (
                <div className="space-y-4" aria-busy="true" aria-label="Loading matching institutions">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-xl border border-[#e5e7eb] dark:border-white/10 bg-white dark:bg-black/40 space-y-3"
                    >
                      <div className="flex gap-2">
                        <div className="h-4 w-24 rounded skeleton-shimmer" />
                        <div className="h-4 w-16 rounded skeleton-shimmer" />
                      </div>
                      <div className="h-5 w-2/3 rounded-lg skeleton-shimmer" />
                      <div className="h-3.5 w-1/2 rounded-lg skeleton-shimmer" />
                    </div>
                  ))}
                </div>
              ) : filteredColleges.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12 text-[#475569] dark:text-white/70"
                >
                  <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-60 text-[#0a2463] dark:text-[#d4af37]" aria-hidden="true" />
                  <p className="text-sm font-medium">No institutions match your search criteria.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedState('All');
                      setSearchQuery('');
                    }}
                    className="mt-3 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0a2463] dark:bg-[#d4af37] text-white dark:text-[#0a2463] hover:opacity-90 transition-opacity"
                  >
                    Reset filters
                  </button>
                </motion.div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {filteredColleges.map((college, idx) => (
                    <motion.div
                      key={college.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                      whileHover={{ y: -2 }}
                      className="p-5 rounded-xl bg-white dark:bg-black/40 border border-[#e5e7eb] dark:border-white/15 hover:border-[#0a2463]/50 dark:hover:border-[#d4af37]/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1.5 text-xs">
                          <span className="font-bold uppercase tracking-wider text-[#0a2463] dark:text-[#d4af37]">
                            {college.state}
                          </span>
                          <span className="text-[#475569] dark:text-white/40" aria-hidden="true">·</span>
                          <span className="text-[#475569] dark:text-white/75 font-medium">
                            {college.rating}
                          </span>
                        </div>

                        <h4 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                          {college.name}
                        </h4>

                        <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-white/70 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-[#d4af37] shrink-0" aria-hidden="true" />
                          <span>{college.city}</span>
                          <span aria-hidden="true">·</span>
                          <span>{college.affiliation}</span>
                        </div>

                        {/* Branches */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {college.popularCourses.map((crs, i) => (
                            <span
                              key={i}
                              className="text-[11px] px-2 py-0.5 rounded bg-[#f8fafc] dark:bg-white/10 border border-[#e5e7eb] dark:border-white/10 text-[#0a2463] dark:text-white/85 font-medium"
                            >
                              {crs}
                            </span>
                          ))}
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleEnquireCollege(college)}
                        className="btn-shimmer inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-xs font-bold bg-[#0a2463] hover:bg-[#081d4f] dark:bg-[#d4af37] dark:hover:bg-[#e5c158] text-white dark:text-[#0a2463] transition-colors shadow-sm shrink-0 self-start sm:self-auto"
                      >
                        <span>Enquire Seat</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </motion.button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer info notice */}
            <div className="p-4 bg-[#f8fafc] dark:bg-black/60 border-t border-[#e5e7eb] dark:border-white/10 text-xs text-[#475569] dark:text-white/70 text-center">
              Triveni Groups assists with Convener & Management quota seats, NEET score counseling, and AP/TS counseling rounds.
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
