import React, { useState, useEffect } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  Edit3,
  Star,
  Eye,
  EyeOff,
  Search,
  ImagePlus,
  X,
  Save,
  Loader2,
  Briefcase,
} from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import { MediaPickerModal } from './MediaManagerTab';
import type { AdminRole, CmsServiceItem, SiteScope } from '../../types/cms';

interface Props {
  role: AdminRole;
  services: CmsServiceItem[];
  onSaved: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const EMPTY_FORM: Partial<CmsServiceItem> = {
  siteScope: 'main',
  number: '',
  title: '',
  subtitle: '',
  description: '',
  price: '',
  discountPrice: '',
  category: 'Admissions',
  tags: [],
  availabilityStatus: 'Available',
  isFeatured: false,
  images: [],
  buttonText: 'Request Free Counseling',
  actionType: 'enquiry',
  highlights: [],
  isVisible: true,
};

export const ServicesManagerTab: React.FC<Props> = ({ role, services, onSaved, onNotify }) => {
  const [scopeFilter, setScopeFilter] = useState<'all' | SiteScope>('all');
  const [search, setSearch] = useState('');
  const [editingItem, setEditingItem] = useState<Partial<CmsServiceItem> | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [highlightsInput, setHighlightsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (editingItem) {
      setTagsInput((editingItem.tags || []).join(', '));
      setHighlightsInput((editingItem.highlights || []).join('\n'));
    }
  }, [editingItem?.id]);

  const openCreateModal = () => {
    setEditingItem({ ...EMPTY_FORM });
    setTagsInput('');
    setHighlightsInput('');
  };

  const openEditModal = (svc: CmsServiceItem) => {
    setEditingItem({ ...svc });
    setTagsInput(svc.tags.join(', '));
    setHighlightsInput(svc.highlights.join('\n'));
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (!editingItem.title?.trim() || !editingItem.description?.trim()) {
      onNotify('Title and description are required.', 'error');
      return;
    }

    const payload = {
      ...editingItem,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      highlights: highlightsInput
        .split('\n')
        .map((h) => h.trim())
        .filter(Boolean),
    };

    setSaving(true);
    try {
      if (editingItem.id) {
        await adminFetch(`/api/admin/services/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onNotify(`Updated "${editingItem.title}" in Draft.`, 'success');
      } else {
        await adminFetch('/api/admin/services', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onNotify(`Created "${editingItem.title}" in Draft.`, 'success');
      }
      setEditingItem(null);
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving service/item.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await adminFetch(`/api/admin/services/${id}/duplicate`, { method: 'POST' });
      onNotify('Item duplicated into Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Duplicate failed.', 'error');
    }
  };

  const handleQuickToggle = async (svc: CmsServiceItem, patch: Partial<CmsServiceItem>) => {
    try {
      await adminFetch(`/api/admin/services/${svc.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Update failed.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminFetch(`/api/admin/services/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      onNotify('Service/item deleted from Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Delete failed.', 'error');
    }
  };

  const filtered = services.filter((s) => {
    if (scopeFilter !== 'all' && s.siteScope !== scopeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {(['all', 'main', 'overseas'] as const).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => setScopeFilter(sc)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  scopeFilter === sc
                    ? 'bg-white dark:bg-[#111827] text-[#0a2463] dark:text-[#d4af37] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {sc === 'all' ? 'All Items' : sc === 'main' ? 'Triveni Groups' : 'Triveni Overseas'}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services or programs..."
              className="pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs w-60"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4 text-[#d4af37]" />
          <span>Add Service / Item</span>
        </button>
      </div>

      {/* Items List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium">No services or items match your filter.</p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>Add First Item</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((svc) => (
            <div
              key={svc.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-mono font-semibold">{svc.number}</span>
                      <span>·</span>
                      <span>{svc.siteScope === 'overseas' ? 'Triveni Overseas' : 'Triveni Groups'}</span>
                      <span>·</span>
                      <span>{svc.category}</span>
                      <span>·</span>
                      <span
                        className={
                          svc.availabilityStatus === 'Available'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : svc.availabilityStatus === 'Paused'
                              ? 'text-rose-600 font-semibold'
                              : 'text-amber-600 font-semibold'
                        }
                      >
                        {svc.availabilityStatus}
                      </span>
                    </div>
                    <h4 className="font-heading font-bold text-base text-[#0a2463] dark:text-white mt-0.5">
                      {svc.title}
                    </h4>
                    {svc.subtitle && (
                      <div className="text-xs text-slate-600 dark:text-slate-400">{svc.subtitle}</div>
                    )}
                  </div>

                  {svc.images[0] && (
                    <img
                      src={svc.images[0]}
                      alt={svc.title}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {svc.description}
                </p>

                {(svc.price || svc.discountPrice || svc.tags.length > 0) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums pt-1">
                    {svc.price && <span className="font-semibold">Fee: {svc.price}</span>}
                    {svc.discountPrice && (
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        Offer: {svc.discountPrice}
                      </span>
                    )}
                    {svc.tags.length > 0 && (
                      <span className="text-[11px] text-slate-500">
                        Tags: {svc.tags.join(' · ')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickToggle(svc, { isFeatured: !svc.isFeatured })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium ${
                      svc.isFeatured
                        ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Star className="w-3 h-3" />
                    <span>{svc.isFeatured ? 'Featured' : 'Feature'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickToggle(svc, { isVisible: !svc.isVisible })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium ${
                      svc.isVisible
                        ? 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400'
                        : 'border-slate-200 text-slate-400 dark:border-slate-700'
                    }`}
                  >
                    {svc.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{svc.isVisible ? 'Visible' : 'Hidden'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(svc)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(svc.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium"
                    title="Duplicate service"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Duplicate</span>
                  </button>
                  {confirmDeleteId === svc.id ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(svc.id)}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(svc.id)}
                      className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      title="Delete item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingItem(null)}
        >
          <form
            onSubmit={handleSaveItem}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                {editingItem.id ? `Edit Item: ${editingItem.title}` : 'Add Service / Product / Program'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Website</label>
                <select
                  value={editingItem.siteScope || 'main'}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, siteScope: e.target.value as SiteScope })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="main">Triveni Groups</option>
                  <option value="overseas">Triveni Overseas</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Display Number</label>
                <input
                  type="text"
                  value={editingItem.number || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, number: e.target.value })}
                  placeholder="01"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Availability / Stock</label>
                <select
                  value={editingItem.availabilityStatus || 'Available'}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      availabilityStatus: e.target.value as CmsServiceItem['availabilityStatus'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="Available">Available</option>
                  <option value="Limited Seats">Limited Seats</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Paused">Paused</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Service / Item Title *</label>
                <input
                  type="text"
                  required
                  value={editingItem.title || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <input
                  type="text"
                  value={editingItem.category || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                  placeholder="Engineering / Medical / Visa"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editingItem.subtitle || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">Full Description *</label>
                <textarea
                  rows={3}
                  required
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Price / Fee (Optional)</label>
                <input
                  type="text"
                  value={editingItem.price || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, price: e.target.value })}
                  placeholder="e.g. Free Counseling or ₹15,000"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Discount / Offer Price</label>
                <input
                  type="text"
                  value={editingItem.discountPrice || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, discountPrice: e.target.value })}
                  placeholder="e.g. ₹9,999 Early Bird"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">CTA Button Label</label>
                <input
                  type="text"
                  value={editingItem.buttonText || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, buttonText: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="B.Tech, EAPCET, Counseling"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Click Action</label>
                <select
                  value={editingItem.actionType || 'enquiry'}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      actionType: e.target.value as CmsServiceItem['actionType'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="enquiry">Open Contact Enquiry</option>
                  <option value="college-modal">Open College Directory</option>
                  <option value="overseas-scroll">Open Overseas Portal</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">Key Highlights (one per line)</label>
                <textarea
                  rows={3}
                  value={highlightsInput}
                  onChange={(e) => setHighlightsInput(e.target.value)}
                  placeholder="IIT, NIT & Deemed University Selection&#10;EAPCET & JEE Counseling"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>

              {/* Images */}
              <div className="sm:col-span-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Item Images ({(editingItem.images || []).length})</label>
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Add Image</span>
                  </button>
                </div>
                {(editingItem.images || []).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {(editingItem.images || []).map((url, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={url}
                          alt={`Item ${idx + 1}`}
                          className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingItem({
                              ...editingItem,
                              images: (editingItem.images || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:col-span-3 flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(editingItem.isFeatured)}
                    onChange={(e) => setEditingItem({ ...editingItem, isFeatured: e.target.checked })}
                    className="w-4 h-4 accent-[#0a2463]"
                  />
                  <span>Mark as Featured</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={editingItem.isVisible !== false}
                    onChange={(e) => setEditingItem({ ...editingItem, isVisible: e.target.checked })}
                    className="w-4 h-4 accent-[#0a2463]"
                  />
                  <span>Visible on Public Site</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#d4af37]" />}
                <span>Save Item Draft</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        role={role}
        onNotify={onNotify}
        onPick={(asset) => {
          if (editingItem) {
            setEditingItem((prev) =>
              prev ? { ...prev, images: [...(prev.images || []), asset.localUrl] } : null
            );
          }
        }}
      />
    </div>
  );
};
