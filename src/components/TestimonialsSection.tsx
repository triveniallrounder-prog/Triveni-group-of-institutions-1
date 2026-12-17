import React, { useMemo, useState } from 'react';
import {
  Star,
  ChevronLeft,
  ChevronRight,
  Quote,
  MessageSquarePlus,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TESTIMONIALS, SERVICES_LIST } from '../data/triveniData';
import { useApp } from '../context/ThemeContext';

interface DisplayReview {
  id: string;
  name: string;
  location: string;
  role: string;
  quote: string;
  service: string;
  rating: number;
  adminReply?: string;
}

export const TestimonialsSection: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const { language, siteData } = useApp();

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    authorName: '',
    authorLocation: '',
    authorRole: 'Student / Parent',
    service: 'Engineering Admissions',
    rating: 5,
    comment: '',
  });
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const reviews: DisplayReview[] = useMemo(() => {
    const cmsReviews = (siteData?.reviews || []).filter(
      (r) => r.siteScope === 'main' && r.status === 'approved'
    );
    if (cmsReviews.length > 0) {
      return cmsReviews.map((r) => ({
        id: r.id,
        name: r.authorName,
        location: r.authorLocation || 'India',
        role: r.authorRole || 'Client',
        quote: r.comment,
        service: r.service || 'Triveni Groups',
        rating: r.rating || 5,
        adminReply: r.adminReply,
      }));
    }
    return TESTIMONIALS;
  }, [siteData?.reviews]);

  const safeIndex = currentIndex >= reviews.length ? 0 : currentIndex;
  const current = reviews[safeIndex] || TESTIMONIALS[0];

  const mainAverage =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1))
      : 4.9;
  const overrideEnabled = Boolean(siteData?.ratingSummary?.overrideEnabled);
  const ratingAverage = overrideEnabled
    ? (siteData?.computedRating?.average ?? mainAverage)
    : mainAverage;
  const ratingCount = overrideEnabled
    ? (siteData?.computedRating?.count ?? reviews.length)
    : reviews.length;
  const ratingHeadline =
    siteData?.computedRating?.headline || 'Trusted by 5,000+ students & families';

  const prev = () => {
    setDirection(-1);
    setCurrentIndex((prevIdx) => (prevIdx === 0 ? reviews.length - 1 : prevIdx - 1));
  };

  const next = () => {
    setDirection(1);
    setCurrentIndex((prevIdx) => (prevIdx === reviews.length - 1 ? 0 : prevIdx + 1));
  };

  const goTo = (index: number) => {
    setDirection(index > safeIndex ? 1 : -1);
    setCurrentIndex(index);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!reviewForm.authorName.trim() || reviewForm.comment.trim().length < 8) {
      setReviewError('Please provide your name and a brief review (at least 8 characters).');
      return;
    }

    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/public/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteScope: 'main',
          authorName: reviewForm.authorName.trim(),
          authorLocation: reviewForm.authorLocation.trim(),
          authorRole: reviewForm.authorRole.trim(),
          service: reviewForm.service,
          rating: reviewForm.rating,
          comment: reviewForm.comment.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not submit review right now.');
      }
      setReviewSubmitted(true);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const slideVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      x: dir > 0 ? 32 : -32,
    }),
    center: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const },
    },
    exit: (dir: number) => ({
      opacity: 0,
      x: dir > 0 ? -32 : 32,
      transition: { duration: 0.2 },
    }),
  };

  const serviceOptions =
    siteData?.services && siteData.services.length > 0
      ? siteData.services.map((s) => s.title)
      : SERVICES_LIST.map((s) => s.title);

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="py-20 bg-white dark:bg-[#050a18] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-2xl mx-auto mb-10"
        >
          <span className="text-xs font-semibold tracking-wider uppercase text-[#0a2463] dark:text-[#d4af37]">
            {language === 'en' ? 'Verified Experiences' : 'విశ్వసనీయ సమీక్షలు'}
          </span>
          <h2
            id="testimonials-heading"
            className="font-heading font-bold text-3xl sm:text-4xl text-[#0a2463] dark:text-white mt-1.5 tracking-tight"
          >
            What Families & Students Say
          </h2>
          <p className="text-slate-600 dark:text-white/75 mt-2 text-sm sm:text-base">
            {ratingHeadline}
          </p>

          {/* Summary Rating Strip + Write a Review CTA */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs">
            <div className="inline-flex items-center gap-2 text-[#0a2463] dark:text-white font-semibold tabular-nums">
              <div className="flex items-center gap-0.5 text-[#d4af37]" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-4 h-4 fill-[#d4af37] text-[#d4af37]" />
                ))}
              </div>
              <span>{ratingAverage.toFixed(1)} / 5.0</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 dark:text-white/70 font-normal">
                {ratingCount} Verified Reviews
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setReviewSubmitted(false);
                setReviewError('');
                setReviewModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2463]/5 dark:bg-white/10 hover:bg-[#0a2463] hover:text-white dark:hover:bg-[#d4af37] dark:hover:text-[#0a2463] text-[#0a2463] dark:text-[#d4af37] border border-[#0a2463]/20 dark:border-[#d4af37]/30 font-semibold transition-colors"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Write a Review</span>
            </button>
          </div>
        </motion.div>

        {/* Featured Testimonial Carousel */}
        <div
          className="max-w-4xl mx-auto"
          role="region"
          aria-roledescription="carousel"
          aria-label="Client testimonials"
        >
          <div
            className="relative bg-[#f8fafc] dark:bg-[#091124] rounded-2xl p-8 sm:p-12 border border-[#e5e7eb] dark:border-white/15 shadow-md overflow-hidden"
            aria-live="polite"
          >
            <Quote
              className="w-12 h-12 text-[#0a2463]/10 dark:text-[#d4af37]/20 absolute top-8 right-8 pointer-events-none"
              aria-hidden="true"
            />

            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={current.id}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                {/* Stars */}
                <div
                  className="flex items-center gap-1 mb-6 text-[#d4af37]"
                  aria-label={`${current.rating} out of 5 stars`}
                >
                  {[...Array(Math.max(1, Math.min(5, current.rating)))].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-[#d4af37] text-[#d4af37]" aria-hidden="true" />
                  ))}
                </div>

                {/* Quote Body */}
                <blockquote className="font-serif italic text-lg sm:text-xl text-[#0a2463] dark:text-white leading-relaxed mb-6">
                  "{current.quote}"
                </blockquote>

                {/* Official Admin Reply if present */}
                {current.adminReply && (
                  <div className="mb-6 p-3.5 rounded-xl bg-white dark:bg-black/40 border border-[#e5e7eb] dark:border-white/10 text-xs sm:text-sm text-slate-600 dark:text-white/80">
                    <span className="font-semibold text-[#0a2463] dark:text-[#d4af37] block text-[11px] uppercase tracking-wider mb-0.5">
                      Response from Triveni Groups
                    </span>
                    <p>{current.adminReply}</p>
                  </div>
                )}

                {/* Author Footer */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-[#e5e7eb] dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#0a2463] text-[#d4af37] border border-[#d4af37]/40 flex items-center justify-center font-bold text-base shrink-0">
                      {current.name[0] || 'T'}
                    </div>
                    <div>
                      <h4 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                        {current.name}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-white/75">
                        {current.role} · {current.location} ·{' '}
                        <span className="text-[#0a2463] dark:text-[#d4af37] font-semibold">
                          {current.service}
                        </span>
                      </p>
                    </div>
                  </div>

                  {reviews.length > 1 && (
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <motion.button
                        whileHover={{ scale: 1.06, x: -2 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={prev}
                        className="w-10 h-10 rounded-full bg-white dark:bg-black text-[#0a2463] dark:text-white hover:bg-[#0a2463] hover:text-white dark:hover:bg-[#d4af37] dark:hover:text-[#0a2463] border border-[#e5e7eb] dark:border-white/20 flex items-center justify-center transition-colors"
                        aria-label="Previous Testimonial"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.06, x: 2 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={next}
                        className="w-10 h-10 rounded-full bg-white dark:bg-black text-[#0a2463] dark:text-white hover:bg-[#0a2463] hover:text-white dark:hover:bg-[#d4af37] dark:hover:text-[#0a2463] border border-[#e5e7eb] dark:border-white/20 flex items-center justify-center transition-colors"
                        aria-label="Next Testimonial"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </motion.button>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Dots Indicator */}
          {reviews.length > 1 && (
            <div className="flex justify-center items-center gap-2 mt-6">
              {reviews.map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    safeIndex === i
                      ? 'w-7 bg-[#0a2463] dark:bg-[#d4af37]'
                      : 'w-2.5 bg-slate-300 dark:bg-white/25 hover:bg-slate-400'
                  }`}
                  aria-label={`Go to testimonial ${i + 1}`}
                  aria-current={safeIndex === i ? 'true' : undefined}
                />
              ))}
            </div>
          )}
        </div>

        {/* All Ratings Quick-Select Grid */}
        {reviews.length > 1 && (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
            {reviews.map((rev, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  className={`text-left p-5 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-[#f8fafc] dark:bg-[#091124] border-[#0a2463] dark:border-[#d4af37]'
                      : 'bg-white dark:bg-[#091124]/60 border-[#e5e7eb] dark:border-white/10 hover:border-[#0a2463]/40 dark:hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-0.5 text-[#d4af37]" aria-label={`${rev.rating} out of 5 stars`}>
                      {[...Array(Math.max(1, Math.min(5, rev.rating)))].map((_, starIdx) => (
                        <Star key={starIdx} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-white/60 truncate">
                      {rev.service}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-white/80 line-clamp-2 leading-relaxed mb-3">
                    "{rev.quote}"
                  </p>
                  <div className="text-xs text-slate-600 dark:text-white/70 flex items-center gap-1.5">
                    <span className="font-semibold text-[#0a2463] dark:text-white">{rev.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{rev.location}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Write a Review Modal */}
      <AnimatePresence>
        {reviewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="write-review-title"
            onClick={() => setReviewModalOpen(false)}
          >
            <div className="fixed w-96 h-96 rounded-full bg-[#0a2463]/35 blur-3xl animate-halo-pulse pointer-events-none" />
            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: 'spring', stiffness: 340, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-lg w-full bg-white dark:bg-[#091124] border border-[#e5e7eb] dark:border-white/15 rounded-2xl overflow-hidden shadow-2xl relative"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: 'left' }}
                className="h-1 w-full bg-gradient-to-r from-[#0a2463] via-[#d4af37] to-[#0a2463]"
              />
              <div className="p-6 relative">
                <motion.button
                  type="button"
                  whileHover={{ rotate: 90, scale: 1.08 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setReviewModalOpen(false)}
                  className="absolute top-4 right-4 p-2 rounded-lg border border-slate-200 dark:border-white/15 text-slate-600 dark:text-white/75"
                  aria-label="Close review modal"
                >
                  <X className="w-4 h-4" />
                </motion.button>

              <h3
                id="write-review-title"
                className="font-heading font-bold text-xl text-[#0a2463] dark:text-white pr-8"
              >
                Share Your Experience
              </h3>
              <p className="text-xs text-slate-600 dark:text-white/70 mt-1 mb-5">
                Reviews help future students and families choose with confidence.
              </p>

              {reviewSubmitted ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h4 className="font-heading font-bold text-lg text-[#0a2463] dark:text-white">
                    Thank you for your review!
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-white/75">
                    Your testimonial has been submitted for moderation and will appear once approved.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(false)}
                    className="px-5 py-2.5 rounded-lg bg-[#0a2463] text-white text-xs font-semibold"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  {reviewError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-medium"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{reviewError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="rv-name" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        Your Name *
                      </label>
                      <input
                        id="rv-name"
                        type="text"
                        required
                        value={reviewForm.authorName}
                        onChange={(e) => setReviewForm((f) => ({ ...f, authorName: e.target.value }))}
                        placeholder="Full name"
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="rv-location" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        City / Country
                      </label>
                      <input
                        id="rv-location"
                        type="text"
                        value={reviewForm.authorLocation}
                        onChange={(e) => setReviewForm((f) => ({ ...f, authorLocation: e.target.value }))}
                        placeholder="e.g. Guntur, AP"
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="rv-role" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        Role
                      </label>
                      <input
                        id="rv-role"
                        type="text"
                        value={reviewForm.authorRole}
                        onChange={(e) => setReviewForm((f) => ({ ...f, authorRole: e.target.value }))}
                        placeholder="e.g. Parent / B.Tech Student"
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="rv-service" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                        Service Taken
                      </label>
                      <select
                        id="rv-service"
                        value={reviewForm.service}
                        onChange={(e) => setReviewForm((f) => ({ ...f, service: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-[#050a18] border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                      >
                        {serviceOptions.map((title) => (
                          <option key={title} value={title}>
                            {title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1.5">
                      Rating
                    </span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setReviewForm((f) => ({ ...f, rating: starVal }))}
                          aria-label={`Rate ${starVal} stars`}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              starVal <= reviewForm.rating
                                ? 'fill-[#d4af37] text-[#d4af37]'
                                : 'text-slate-300 dark:text-white/25'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rv-comment" className="block text-xs font-semibold text-[#0a2463] dark:text-white mb-1">
                      Your Review *
                    </label>
                    <textarea
                      id="rv-comment"
                      rows={3}
                      required
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                      placeholder="How did Triveni Groups assist you or your family?"
                      className="w-full px-3 py-2.5 rounded-lg bg-[#f8fafc] dark:bg-black/60 border border-[#e5e7eb] dark:border-white/20 text-sm text-[#0a2463] dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full py-3 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    {reviewSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Review</span>
                    )}
                  </button>
                </form>
              )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
