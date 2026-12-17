import React, { useEffect, useState } from 'react';
import {
  Star,
  MessageSquare,
  Check,
  EyeOff,
  Trash2,
  Plus,
  Save,
  Loader2,
  Download,
  PhoneCall,
} from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import type { EnquiryItem, EnquiryStatus, RatingSummaryConfig, ReviewItem, ReviewStatus, SiteScope } from '../../types/cms';

interface Props {
  onSaved: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const ReviewsEnquiriesTab: React.FC<Props> = ({ onSaved, onNotify }) => {
  const [subTab, setSubTab] = useState<'reviews' | 'enquiries'>('reviews');
  const [loading, setLoading] = useState(true);

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [ratingSummary, setRatingSummary] = useState<RatingSummaryConfig>({
    overrideEnabled: false,
    averageRating: 4.9,
    totalReviewsCount: 1250,
    summaryHeadline: 'Trusted by 12,000+ Students & Families across India & Abroad',
  });
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [showAddManual, setShowAddManual] = useState(false);
  const [manualReview, setManualReview] = useState({
    siteScope: 'main' as SiteScope,
    authorName: '',
    authorLocation: '',
    authorRole: 'B.Tech Parent',
    service: 'Engineering Admissions',
    rating: 5,
    comment: '',
  });
  const [confirmDeleteReviewId, setConfirmDeleteReviewId] = useState<string | null>(null);

  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [enquiryFilter, setEnquiryFilter] = useState<'all' | EnquiryStatus>('all');
  const [confirmDeleteEnqId, setConfirmDeleteEnqId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [revRes, enqRes] = await Promise.all([
        adminFetch<{ reviews: ReviewItem[]; ratingSummary: RatingSummaryConfig }>('/api/admin/reviews'),
        adminFetch<{ enquiries: EnquiryItem[] }>('/api/admin/enquiries'),
      ]);
      setReviews(revRes.reviews);
      setRatingSummary(revRes.ratingSummary);
      const initialReplies: Record<string, string> = {};
      revRes.reviews.forEach((r) => {
        initialReplies[r.id] = r.adminReply || '';
      });
      setReplyDrafts(initialReplies);
      setEnquiries(enqRes.enquiries);
    } catch (err: any) {
      onNotify(err?.message || 'Failed loading reviews and enquiries.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveRatingSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch('/api/admin/config/rating_summary', {
        method: 'PUT',
        body: JSON.stringify(ratingSummary),
      });
      onNotify('Displayed rating summary saved to Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving rating summary.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateManualReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualReview.authorName.trim() || !manualReview.comment.trim()) {
      onNotify('Name and review comment are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminFetch('/api/admin/reviews', {
        method: 'POST',
        body: JSON.stringify({ ...manualReview, status: 'approved' }),
      });
      setShowAddManual(false);
      setManualReview({
        siteScope: 'main',
        authorName: '',
        authorLocation: '',
        authorRole: 'B.Tech Parent',
        service: 'Engineering Admissions',
        rating: 5,
        comment: '',
      });
      onNotify('Testimonial added and approved.', 'success');
      await loadAll();
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed adding testimonial.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleModerateReview = async (id: string, patch: Partial<ReviewItem>) => {
    try {
      await adminFetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      onNotify('Review updated.', 'success');
      await loadAll();
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed updating review.', 'error');
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await adminFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
      setConfirmDeleteReviewId(null);
      onNotify('Review deleted.', 'success');
      await loadAll();
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Delete failed.', 'error');
    }
  };

  const handleEnquiryStatus = async (id: string, status: EnquiryStatus) => {
    try {
      await adminFetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      onNotify(`Enquiry marked as ${status}.`, 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Status update failed.', 'error');
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    try {
      await adminFetch(`/api/admin/enquiries/${id}`, { method: 'DELETE' });
      setConfirmDeleteEnqId(null);
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      onNotify('Enquiry deleted.', 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Delete failed.', 'error');
    }
  };

  const exportEnquiriesCsv = () => {
    const esc = (v: string) => `"${String(v || '').replace(/"/g, '""')}"`;
    const headers = ['Date', 'Site', 'Name', 'Phone', 'Email', 'Service', 'Status', 'Message'];
    const rows = enquiries.map((e) => [
      esc(e.createdAt),
      esc(e.siteScope),
      esc(e.name),
      esc(e.phone),
      esc(e.email),
      esc(e.service),
      esc(e.status),
      esc(e.message),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `triveni-enquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredReviews = reviews.filter((r) => statusFilter === 'all' || r.status === statusFilter);
  const filteredEnquiries = enquiries.filter((e) => enquiryFilter === 'all' || e.status === enquiryFilter);

  return (
    <div className="space-y-6">
      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setSubTab('reviews')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
            subTab === 'reviews'
              ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Ratings & Reviews ({reviews.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('enquiries')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold ${
            subTab === 'enquiries'
              ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Client Enquiries ({enquiries.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 dark:border-slate-800 skeleton-shimmer bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      ) : subTab === 'reviews' ? (
        <div className="space-y-6">
          {/* Rating Summary Override */}
          <form
            onSubmit={handleSaveRatingSummary}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-heading font-bold text-sm text-[#0a2463] dark:text-white">
                  Displayed Rating Summary Controls
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Optionally override the displayed average score and verified review count across your sites.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={ratingSummary.overrideEnabled}
                  onChange={(e) => setRatingSummary({ ...ratingSummary, overrideEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0a2463]"
                />
                <span>Use Custom Rating Summary</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold mb-1">Average Rating (1–5)</label>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={ratingSummary.averageRating}
                  onChange={(e) => setRatingSummary({ ...ratingSummary, averageRating: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Total Reviews Count</label>
                <input
                  type="number"
                  min="0"
                  value={ratingSummary.totalReviewsCount}
                  onChange={(e) => setRatingSummary({ ...ratingSummary, totalReviewsCount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                />
              </div>
              <div className="sm:col-span-2 flex gap-2">
                <input
                  type="text"
                  value={ratingSummary.summaryHeadline}
                  onChange={(e) => setRatingSummary({ ...ratingSummary, summaryHeadline: e.target.value })}
                  placeholder="Summary headline"
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] text-white text-xs font-semibold shrink-0"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#d4af37]" />}
                  <span>Save Summary</span>
                </button>
              </div>
            </div>
          </form>

          {/* Filter & Add Manual Testimonial */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['all', 'pending', 'approved', 'hidden'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                    statusFilter === st
                      ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddManual((s) => !s)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4 text-[#d4af37]" />
              <span>Add Manual Testimonial</span>
            </button>
          </div>

          {showAddManual && (
            <form
              onSubmit={handleCreateManualReview}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <input
                type="text"
                required
                value={manualReview.authorName}
                onChange={(e) => setManualReview({ ...manualReview, authorName: e.target.value })}
                placeholder="Author full name *"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                value={manualReview.authorLocation}
                onChange={(e) => setManualReview({ ...manualReview, authorLocation: e.target.value })}
                placeholder="City / University (e.g. UK / Hyderabad)"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <select
                value={manualReview.siteScope}
                onChange={(e) => setManualReview({ ...manualReview, siteScope: e.target.value as SiteScope })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="main">Triveni Groups</option>
                <option value="overseas">Triveni Overseas</option>
              </select>
              <input
                type="text"
                value={manualReview.authorRole}
                onChange={(e) => setManualReview({ ...manualReview, authorRole: e.target.value })}
                placeholder="Role (e.g. Parent / MS Student)"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                value={manualReview.service}
                onChange={(e) => setManualReview({ ...manualReview, service: e.target.value })}
                placeholder="Service availed"
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <select
                value={manualReview.rating}
                onChange={(e) => setManualReview({ ...manualReview, rating: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Stars</option>
                ))}
              </select>
              <textarea
                rows={2}
                required
                value={manualReview.comment}
                onChange={(e) => setManualReview({ ...manualReview, comment: e.target.value })}
                placeholder="Testimonial quote *"
                className="sm:col-span-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <div className="sm:col-span-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddManual(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                >
                  Publish Testimonial
                </button>
              </div>
            </form>
          )}

          {/* Reviews List */}
          {filteredReviews.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
              No reviews in this filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-heading font-bold text-[#0a2463] dark:text-white">
                          {rev.authorName}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {rev.authorRole} {rev.authorLocation ? `(${rev.authorLocation})` : ''}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-amber-500 font-semibold tabular-nums">{'★'.repeat(rev.rating)}</span>
                        <span className="text-slate-400">·</span>
                        <span
                          className={`font-semibold capitalize ${
                            rev.status === 'approved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : rev.status === 'pending'
                                ? 'text-amber-600'
                                : 'text-slate-400'
                          }`}
                        >
                          {rev.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {rev.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleModerateReview(rev.id, { status: 'approved' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold"
                        >
                          <Check className="w-3 h-3" />
                          <span>Approve</span>
                        </button>
                      )}
                      {rev.status !== 'hidden' && (
                        <button
                          type="button"
                          onClick={() => handleModerateReview(rev.id, { status: 'hidden' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium"
                        >
                          <EyeOff className="w-3 h-3" />
                          <span>Hide</span>
                        </button>
                      )}
                      {confirmDeleteReviewId === rev.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReviewId(rev.id)}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Admin Reply */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      value={replyDrafts[rev.id] ?? ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [rev.id]: e.target.value })}
                      placeholder="Write official Triveni team reply (shown publicly beneath review)..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleModerateReview(rev.id, { adminReply: replyDrafts[rev.id] || '' })}
                      className="px-3 py-1.5 rounded-lg bg-[#0a2463] text-white text-xs font-semibold shrink-0"
                    >
                      Save Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Client Enquiries Inbox */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['all', 'New', 'Contacted', 'Enrolled', 'Closed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setEnquiryFilter(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                    enquiryFilter === st
                      ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st === 'all' ? 'All' : st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={exportEnquiriesCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {filteredEnquiries.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
              No client enquiries submitted yet.
            </div>
          ) : (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Applicant</th>
                    <th className="py-3 px-4 font-semibold">Service & Notes</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEnquiries.map((enq) => (
                    <tr key={enq.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                      <td className="py-3 px-4 tabular-nums whitespace-nowrap text-slate-500">
                        {new Date(enq.createdAt).toLocaleDateString()}
                        <div className="text-[11px]">{enq.siteScope === 'overseas' ? 'Overseas' : 'Groups'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0a2463] dark:text-white">{enq.name}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">{enq.phone}</div>
                        {enq.email && <div className="text-[11px] text-slate-500">{enq.email}</div>}
                      </td>
                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium">{enq.service}</div>
                        {enq.message && <div className="text-[11px] text-slate-500 line-clamp-2">{enq.message}</div>}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={enq.status}
                          onChange={(e) => handleEnquiryStatus(enq.id, e.target.value as EnquiryStatus)}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Enrolled">Enrolled</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`tel:${enq.phone}`}
                            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Call applicant"
                          >
                            <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                          </a>
                          {confirmDeleteEnqId === enq.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteEnquiry(enq.id)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEnqId(enq.id)}
                              className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
