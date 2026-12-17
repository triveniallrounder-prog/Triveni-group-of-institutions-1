import React, { useState, useEffect } from 'react';
import {
  FolderPlus,
  ImagePlus,
  Trash2,
  Eye,
  EyeOff,
  GripVertical,
  Star,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  Images,
} from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import { MediaPickerModal } from './MediaManagerTab';
import type { AdminRole, GalleryAlbum, GalleryPhotoItem, SiteScope } from '../../types/cms';

interface Props {
  role: AdminRole;
  albums: GalleryAlbum[];
  onSaved: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const GalleryManagerTab: React.FC<Props> = ({ role, albums: initialAlbums, onSaved, onNotify }) => {
  const [albums, setAlbums] = useState<GalleryAlbum[]>(initialAlbums);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(initialAlbums[0]?.id || '');
  const [scopeFilter, setScopeFilter] = useState<'all' | SiteScope>('all');
  const [busy, setBusy] = useState(false);

  // Create Album form
  const [showNewAlbum, setShowNewAlbum] = useState(false);
  const [newAlbum, setNewAlbum] = useState<{
    siteScope: SiteScope;
    title: string;
    category: string;
    description: string;
  }>({ siteScope: 'main', title: '', category: 'counselling', description: '' });

  // Media Picker Modal
  const [pickerMode, setPickerMode] = useState<'add-photo' | 'album-cover' | null>(null);
  const [dragPhotoId, setDragPhotoId] = useState<string | null>(null);
  const [confirmDeleteAlbumId, setConfirmDeleteAlbumId] = useState<string | null>(null);
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<string | null>(null);

  useEffect(() => {
    setAlbums(initialAlbums);
    if (!initialAlbums.some((a) => a.id === selectedAlbumId)) {
      setSelectedAlbumId(initialAlbums[0]?.id || '');
    }
  }, [initialAlbums]);

  const selectedAlbum = albums.find((a) => a.id === selectedAlbumId) || null;
  const visibleAlbums = albums.filter((a) => scopeFilter === 'all' || a.siteScope === scopeFilter);

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlbum.title.trim()) {
      onNotify('Album title is required.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await adminFetch<{ album: GalleryAlbum }>('/api/admin/gallery/albums', {
        method: 'POST',
        body: JSON.stringify(newAlbum),
      });
      setShowNewAlbum(false);
      setNewAlbum({ siteScope: 'main', title: '', category: 'counselling', description: '' });
      setSelectedAlbumId(res.album.id);
      onNotify(`Album "${res.album.title}" created.`, 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed creating album.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateAlbum = async (album: GalleryAlbum, patch: Partial<GalleryAlbum>) => {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/gallery/albums/${album.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...album, ...patch }),
      });
      onNotify('Album updated in Draft.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed updating album.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAlbum = async (id: string) => {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/gallery/albums/${id}`, { method: 'DELETE' });
      setConfirmDeleteAlbumId(null);
      onNotify('Album deleted.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed deleting album.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddPhotoFromMedia = async (asset: { id: string; localUrl: string; title: string; altText: string }) => {
    if (!selectedAlbum) return;
    setBusy(true);
    try {
      await adminFetch('/api/admin/gallery/photos', {
        method: 'POST',
        body: JSON.stringify({
          albumId: selectedAlbum.id,
          mediaId: asset.id,
          url: asset.localUrl,
          title: asset.title || 'Triveni Moment',
          caption: asset.altText || '',
          category: selectedAlbum.category || 'counselling',
          altText: asset.altText || asset.title || 'Triveni photo',
          isVisible: true,
        }),
      });
      onNotify('Photo added to album.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed adding photo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePhoto = async (photo: GalleryPhotoItem) => {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/gallery/photos/${photo.id}`, {
        method: 'PUT',
        body: JSON.stringify(photo),
      });
      onNotify(`Saved photo "${photo.title}".`, 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed saving photo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    setBusy(true);
    try {
      await adminFetch(`/api/admin/gallery/photos/${photoId}`, { method: 'DELETE' });
      setConfirmDeletePhotoId(null);
      onNotify('Photo removed from album.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed removing photo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const commitPhotoOrder = async (albumId: string, orderedPhotos: GalleryPhotoItem[]) => {
    setAlbums((prev) =>
      prev.map((a) => (a.id === albumId ? { ...a, photos: orderedPhotos } : a))
    );
    try {
      await adminFetch('/api/admin/gallery/reorder', {
        method: 'POST',
        body: JSON.stringify({
          albumId,
          photoIds: orderedPhotos.map((p) => p.id),
        }),
      });
      onNotify('Gallery photo order updated.', 'success');
      onSaved();
    } catch (err: any) {
      onNotify(err?.message || 'Failed reordering photos.', 'error');
    }
  };

  const handleDropPhoto = (targetPhotoId: string) => {
    if (!selectedAlbum || !dragPhotoId || dragPhotoId === targetPhotoId) return;
    const list = [...selectedAlbum.photos];
    const fromIdx = list.findIndex((p) => p.id === dragPhotoId);
    const toIdx = list.findIndex((p) => p.id === targetPhotoId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    setDragPhotoId(null);
    commitPhotoOrder(selectedAlbum.id, list);
  };

  const movePhotoStep = (idx: number, dir: -1 | 1) => {
    if (!selectedAlbum) return;
    const list = [...selectedAlbum.photos];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(target, 0, item);
    commitPhotoOrder(selectedAlbum.id, list);
  };

  const updateLocalPhoto = (photoId: string, patch: Partial<GalleryPhotoItem>) => {
    if (!selectedAlbum) return;
    setAlbums((prev) =>
      prev.map((a) =>
        a.id === selectedAlbum.id
          ? { ...a, photos: a.photos.map((p) => (p.id === photoId ? { ...p, ...patch } : p)) }
          : a
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
              {sc === 'all' ? 'All Albums' : sc === 'main' ? 'Triveni Groups' : 'Triveni Overseas'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowNewAlbum((s) => !s)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
        >
          <FolderPlus className="w-4 h-4 text-[#d4af37]" />
          <span>Create New Album</span>
        </button>
      </div>

      {/* New Album Drawer */}
      {showNewAlbum && (
        <form
          onSubmit={handleCreateAlbum}
          className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Website</label>
            <select
              value={newAlbum.siteScope}
              onChange={(e) => setNewAlbum({ ...newAlbum, siteScope: e.target.value as SiteScope })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="main">Triveni Groups</option>
              <option value="overseas">Triveni Overseas</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Album Title</label>
            <input
              type="text"
              value={newAlbum.title}
              onChange={(e) => setNewAlbum({ ...newAlbum, title: e.target.value })}
              placeholder="e.g. UK Visa Approvals 2026"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <input
              type="text"
              value={newAlbum.category}
              onChange={(e) => setNewAlbum({ ...newAlbum, category: e.target.value })}
              placeholder="counselling / overseas / events"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-2 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              Create Album
            </button>
            <button
              type="button"
              onClick={() => setShowNewAlbum(false)}
              className="py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Albums Sidebar */}
        <div className="lg:col-span-4 space-y-3">
          {visibleAlbums.length === 0 ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500">
              No albums found. Click &ldquo;Create New Album&rdquo; to start organizing photos.
            </div>
          ) : (
            visibleAlbums.map((alb) => {
              const active = alb.id === selectedAlbumId;
              return (
                <div
                  key={alb.id}
                  onClick={() => setSelectedAlbumId(alb.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#111827] border-[#0a2463] dark:border-[#d4af37]'
                      : 'bg-white/70 dark:bg-[#111827]/70 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-lg bg-slate-100 dark:bg-slate-900 overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                      {alb.coverUrl ? (
                        <img src={alb.coverUrl} alt={alb.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <Images className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-heading font-bold text-sm text-[#0a2463] dark:text-white truncate">
                        {alb.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {alb.siteScope === 'overseas' ? 'Overseas' : 'Groups'} · {alb.photos.length} photos
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateAlbum(alb, { isVisible: !alb.isVisible });
                          }}
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                            alb.isVisible ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {alb.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{alb.isVisible ? 'Visible' : 'Hidden'}</span>
                        </button>
                        {confirmDeleteAlbumId === alb.id ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteAlbum(alb.id);
                            }}
                            className="text-[11px] font-semibold text-rose-600 underline ml-auto"
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteAlbumId(alb.id);
                            }}
                            className="text-[11px] text-rose-600 hover:underline ml-auto"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Selected Album Photos & Drag-and-Drop Reorder */}
        <div className="lg:col-span-8">
          {!selectedAlbum ? (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
              <Images className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium">Select an album on the left to manage its photos.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
                    {selectedAlbum.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Drag rows to reorder, edit captions/categories, toggle visibility, or set the album cover image.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerMode('album-cover')}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Set Cover Image
                  </button>
                  <button
                    type="button"
                    onClick={() => setPickerMode('add-photo')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
                  >
                    <ImagePlus className="w-4 h-4 text-[#d4af37]" />
                    <span>Add Photo to Album</span>
                  </button>
                </div>
              </div>

              {selectedAlbum.photos.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No photos in this album yet. Click &ldquo;Add Photo to Album&rdquo; to select or upload images.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedAlbum.photos.map((photo, idx) => {
                    const isCover = selectedAlbum.coverUrl === photo.url;
                    return (
                      <div
                        key={photo.id}
                        draggable
                        onDragStart={() => setDragPhotoId(photo.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropPhoto(photo.id)}
                        className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row gap-3.5 ${
                          dragPhotoId === photo.id
                            ? 'border-[#d4af37] bg-amber-50/40 dark:bg-amber-950/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="cursor-grab text-slate-400 hover:text-slate-600" title="Drag to reorder">
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <img
                            src={photo.url}
                            alt={photo.altText || photo.title}
                            className="w-24 h-20 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={photo.title}
                            onChange={(e) => updateLocalPhoto(photo.id, { title: e.target.value })}
                            placeholder="Photo title"
                            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={photo.category}
                            onChange={(e) => updateLocalPhoto(photo.id, { category: e.target.value })}
                            placeholder="Category (counselling, visa, events)"
                            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                          <input
                            type="text"
                            value={photo.caption}
                            onChange={(e) => updateLocalPhoto(photo.id, { caption: e.target.value })}
                            placeholder="Caption shown in lightbox"
                            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                          <input
                            type="text"
                            value={photo.altText}
                            onChange={(e) => updateLocalPhoto(photo.id, { altText: e.target.value })}
                            placeholder="Accessibility alt text"
                            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                          />
                        </div>

                        <div className="flex sm:flex-col items-center justify-between gap-1.5 shrink-0">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => movePhotoStep(idx, -1)}
                              disabled={idx === 0}
                              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                              title="Move up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePhotoStep(idx, 1)}
                              disabled={idx === selectedAlbum.photos.length - 1}
                              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                              title="Move down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateAlbum(selectedAlbum, {
                                  coverUrl: photo.url,
                                  coverMediaId: photo.mediaId || null,
                                })
                              }
                              className={`p-1.5 rounded border ${
                                isCover
                                  ? 'border-amber-400 bg-amber-50 text-amber-600 dark:bg-amber-950/30'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                              }`}
                              title={isCover ? 'Current album cover' : 'Set as album cover'}
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSavePhoto({ ...photo, isVisible: !photo.isVisible })}
                              className={`p-1.5 rounded border ${
                                photo.isVisible
                                  ? 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400'
                                  : 'border-slate-200 text-slate-400 dark:border-slate-700'
                              }`}
                              title={photo.isVisible ? 'Visible on site' : 'Hidden from site'}
                            >
                              {photo.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleSavePhoto(photo)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0a2463] text-white text-[11px] font-semibold"
                            >
                              {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                              <span>Save</span>
                            </button>
                            {confirmDeletePhotoId === photo.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeletePhoto(photo.id)}
                                className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePhotoId(photo.id)}
                                className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                title="Remove photo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <MediaPickerModal
        open={pickerMode !== null}
        onClose={() => setPickerMode(null)}
        role={role}
        onNotify={onNotify}
        onPick={(asset) => {
          if (pickerMode === 'add-photo') {
            handleAddPhotoFromMedia(asset);
          } else if (pickerMode === 'album-cover' && selectedAlbum) {
            handleUpdateAlbum(selectedAlbum, { coverUrl: asset.localUrl, coverMediaId: asset.id });
          }
        }}
      />
    </div>
  );
};
