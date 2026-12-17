import React, { useEffect, useState, useRef } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  Trash2,
  Check,
  ExternalLink,
  RefreshCw,
  Cloud,
  Loader2,
  X,
  Search,
  Sparkles,
  Edit3,
} from 'lucide-react';
import { adminFetch } from '../../lib/adminApi';
import {
  getGoogleAccessToken,
  initGoogleWorkspaceAuth,
  signInWithGoogleWorkspace,
  googleWorkspaceSignOut,
} from '../../lib/googleWorkspace';
import type { AdminRole, MediaAsset } from '../../types/cms';

interface MediaTabProps {
  role: AdminRole;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  selectionMode?: boolean;
  onSelectAsset?: (asset: MediaAsset) => void;
}

interface PickedGoogleItem {
  id: string;
  baseUrl: string;
  mimeType: string;
  filename: string;
  altText: string;
}

export const MediaManagerTab: React.FC<MediaTabProps> = ({
  role,
  onNotify,
  selectionMode = false,
  onSelectAsset,
}) => {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Alt-text editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAlt, setEditAlt] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Google Photos & Drive OAuth state
  const [googleToken, setGoogleToken] = useState<string | null>(getGoogleAccessToken());
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [pickerSession, setPickerSession] = useState<{
    sessionId: string;
    pickerUri: string;
    polling: boolean;
  } | null>(null);
  const [pickedItems, setPickedItems] = useState<PickedGoogleItem[]>([]);
  const [importingPhotos, setImportingPhotos] = useState(false);
  const [syncingDriveId, setSyncingDriveId] = useState<string | null>(null);

  const loadMedia = async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ assets: MediaAsset[] }>('/api/admin/media');
      setAssets(res.assets);
    } catch (err: any) {
      onNotify(err?.message || 'Failed loading media library.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedia();
    const unsub = initGoogleWorkspaceAuth(
      (user, token) => {
        setGoogleToken(token);
        setGoogleEmail(user.email || 'Google Account Connected');
      },
      () => {
        setGoogleToken(null);
        setGoogleEmail(null);
      }
    );
    return () => unsub();
  }, []);

  // Poll Google Photos Picker session
  useEffect(() => {
    if (!pickerSession || !pickerSession.polling || !googleToken) return;
    const interval = setInterval(async () => {
      try {
        const res = await adminFetch<{ mediaItemsSet: boolean; items: any[] }>(
          `/api/admin/google-photos/session/${encodeURIComponent(pickerSession.sessionId)}`,
          { googleToken }
        );
        if (res.mediaItemsSet) {
          setPickerSession((prev) => (prev ? { ...prev, polling: false } : null));
          setPickedItems(
            res.items.map((it) => ({
              id: it.id,
              baseUrl: it.baseUrl,
              mimeType: it.mimeType,
              filename: it.filename,
              altText: it.filename.replace(/\.[^.]+$/, ''),
            }))
          );
          clearInterval(interval);
        }
      } catch {
        // Keep polling gracefully while picker tab is open
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [pickerSession, googleToken]);

  const handleFilesUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    let count = 0;
    try {
      for (const file of Array.from(fileList)) {
        const form = new FormData();
        form.append('file', file);
        form.append('title', file.name.replace(/\.[^.]+$/, ''));
        form.append('altText', file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '));
        await adminFetch('/api/admin/media/upload', {
          method: 'POST',
          body: form,
          googleToken,
        });
        count += 1;
      }
      onNotify(
        `Uploaded & compressed ${count} image(s) to permanent storage${googleToken ? ' + Google Drive copy' : ''}.`,
        'success'
      );
      await loadMedia();
    } catch (err: any) {
      onNotify(err?.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleConnectGoogle = async () => {
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace();
      setGoogleToken(accessToken);
      setGoogleEmail(user.email || 'Connected');
      onNotify('Google Photos & Google Drive connected.', 'success');
    } catch (err: any) {
      onNotify(err?.message || 'Google sign-in cancelled.', 'error');
    }
  };

  const handleStartGooglePhotosPicker = async () => {
    if (!googleToken) {
      onNotify('Please sign in with Google first.', 'error');
      return;
    }
    try {
      const res = await adminFetch<{ sessionId: string; pickerUri: string }>(
        '/api/admin/google-photos/session',
        { method: 'POST', googleToken }
      );
      setPickedItems([]);
      setPickerSession({
        sessionId: res.sessionId,
        pickerUri: res.pickerUri,
        polling: true,
      });
    } catch (err: any) {
      onNotify(err?.message || 'Unable to launch Google Photos Picker.', 'error');
    }
  };

  const handleImportPickedPhotos = async () => {
    if (!pickerSession || pickedItems.length === 0 || !googleToken) return;
    setImportingPhotos(true);
    try {
      const res = await adminFetch<{ imported: MediaAsset[]; errors: string[] }>(
        '/api/admin/google-photos/import',
        {
          method: 'POST',
          googleToken,
          body: JSON.stringify({
            sessionId: pickerSession.sessionId,
            items: pickedItems,
          }),
        }
      );
      onNotify(
        `Imported ${res.imported.length} Google Photo(s) into Local Server + Google Drive storage.`,
        'success'
      );
      setPickerSession(null);
      setPickedItems([]);
      await loadMedia();
    } catch (err: any) {
      onNotify(err?.message || 'Failed importing Google Photos.', 'error');
    } finally {
      setImportingPhotos(false);
    }
  };

  const handleSyncToDrive = async (assetId: string) => {
    if (!googleToken) {
      onNotify('Sign in with Google first to sync backups to Google Drive.', 'error');
      return;
    }
    setSyncingDriveId(assetId);
    try {
      await adminFetch(`/api/admin/media/${assetId}/sync-drive`, {
        method: 'POST',
        googleToken,
      });
      onNotify('Backup copy saved to your Google Drive.', 'success');
      await loadMedia();
    } catch (err: any) {
      onNotify(err?.message || 'Drive sync failed.', 'error');
    } finally {
      setSyncingDriveId(null);
    }
  };

  const handleSaveMeta = async (id: string) => {
    try {
      await adminFetch(`/api/admin/media/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: editTitle, altText: editAlt }),
      });
      setEditingId(null);
      onNotify('Image title and alt text updated.', 'success');
      await loadMedia();
    } catch (err: any) {
      onNotify(err?.message || 'Failed updating metadata.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminFetch(`/api/admin/media/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      onNotify('Media asset removed.', 'success');
      await loadMedia();
    } catch (err: any) {
      onNotify(err?.message || 'Delete failed.', 'error');
    }
  };

  const filtered = assets.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.altText.toLowerCase().includes(q) ||
      a.filename.toLowerCase().includes(q)
    );
  });

  const formatBytes = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Upload + Google Photos Toolbar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Direct Drag & Drop Upload */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilesUpload(e.dataTransfer.files);
          }}
          className={`lg:col-span-7 border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
            dragActive
              ? 'border-[#d4af37] bg-amber-50/50 dark:bg-amber-950/20'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFilesUpload(e.target.files)}
          />
          <UploadCloud className="w-8 h-8 mx-auto text-[#0a2463] dark:text-[#d4af37] mb-2" />
          <h3 className="font-heading font-semibold text-sm text-[#0a2463] dark:text-white">
            Drag & Drop Photos from Phone or Computer
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-4">
            Auto-resized up to 1920px, compressed to WebP/PNG, and saved permanently to local storage
            {googleToken ? ' + Google Drive backup' : ''}.
          </p>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold disabled:opacity-60"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4 text-[#d4af37]" />}
            <span>{uploading ? 'Optimizing & Saving...' : 'Select Image Files'}</span>
          </button>
        </div>

        {/* Google Photos Picker + Drive Sync Panel */}
        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="font-heading font-semibold text-sm text-[#0a2463] dark:text-white flex items-center gap-2">
                <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Google Photos Picker & Drive Sync</span>
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Select photos directly from Google Photos. Imported images are copied to permanent local storage and backed up to your Google Drive.
            </p>
          </div>

          {!googleToken ? (
            <button
              type="button"
              onClick={handleConnectGoogle}
              className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>Sign in with Google to Pick & Backup Photos</span>
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2 text-emerald-900 dark:text-emerald-200">
                <span className="truncate font-medium">Connected: {googleEmail}</span>
                <button
                  type="button"
                  onClick={() => googleWorkspaceSignOut()}
                  className="text-[11px] underline ml-2 shrink-0"
                >
                  Disconnect
                </button>
              </div>
              <button
                type="button"
                onClick={handleStartGooglePhotosPicker}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                <span>Open Google Photos Picker</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Google Photos Picker Session */}
      {pickerSession && (
        <div className="bg-white dark:bg-[#111827] border border-emerald-300 dark:border-emerald-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-heading font-semibold text-sm text-[#0a2463] dark:text-white">
                Google Photos Picker Session Active
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                1. Open the picker link below and choose your photos. 2. Return here — selected items appear automatically for permanent import.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={pickerSession.pickerUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2463] text-white text-xs font-semibold hover:bg-[#081d4f]"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Launch Google Photos Selector</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setPickerSession(null);
                  setPickedItems([]);
                }}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                aria-label="Cancel Google Photos session"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {pickerSession.polling && pickedItems.length === 0 && (
            <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Waiting for you to finish selecting photos in Google Photos...</span>
            </div>
          )}

          {pickedItems.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-[#0a2463] dark:text-[#d4af37]">
                {pickedItems.length} photo(s) ready to copy into Local Server + Google Drive:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pickedItems.map((it, idx) => (
                  <div
                    key={it.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  >
                    <ImageIcon className="w-5 h-5 text-[#0a2463] dark:text-[#d4af37] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate">{it.filename}</div>
                      <input
                        type="text"
                        value={it.altText}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPickedItems((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, altText: val } : p))
                          );
                        }}
                        placeholder="Edit alt text..."
                        className="mt-1 w-full px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={importingPhotos}
                onClick={handleImportPickedPhotos}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold disabled:opacity-60"
              >
                {importingPhotos ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>Copy Selected Photos to Permanent Storage & Drive</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media by title, alt text, or filename..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={loadMedia}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-xs font-medium self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh ({assets.length})</span>
        </button>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 rounded-xl border border-slate-200 dark:border-slate-800 skeleton-shimmer bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No media assets match your filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/10] bg-slate-100 dark:bg-slate-900 relative overflow-hidden">
                  <img
                    src={asset.localUrl}
                    alt={asset.altText || asset.title}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="p-3.5 space-y-2">
                  {editingId === asset.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Image title"
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        value={editAlt}
                        onChange={(e) => setEditAlt(e.target.value)}
                        placeholder="Alt text for SEO & accessibility"
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveMeta(asset.id)}
                          className="px-2.5 py-1 rounded bg-[#0a2463] text-white text-[11px] font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="font-semibold text-xs text-[#0a2463] dark:text-white truncate" title={asset.title}>
                        {asset.title || asset.filename}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                        Alt: {asset.altText || 'Not set'}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span>{asset.sourceType === 'google_photos' ? 'Google Photos' : asset.sourceType === 'seed' ? 'Built-in' : 'Upload'}</span>
                        <span>·</span>
                        <span>{formatBytes(asset.sizeBytes)}</span>
                        {asset.width && asset.height && (
                          <>
                            <span>·</span>
                            <span>{asset.width}×{asset.height}</span>
                          </>
                        )}
                      </div>
                      <div className="text-[11px]">
                        {asset.driveFileId ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Backed up in Google Drive
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">Stored on Local Server</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                {selectionMode && onSelectAsset ? (
                  <button
                    type="button"
                    onClick={() => onSelectAsset(asset)}
                    className="w-full py-1.5 px-3 rounded-lg bg-[#0a2463] hover:bg-[#081d4f] text-white text-xs font-semibold"
                  >
                    Use This Image
                  </button>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(asset.id);
                          setEditTitle(asset.title);
                          setEditAlt(asset.altText);
                        }}
                        className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs"
                        title="Edit title & alt text"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!asset.driveFileId && (
                        <button
                          type="button"
                          disabled={syncingDriveId === asset.id}
                          onClick={() => handleSyncToDrive(asset.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium"
                          title="Copy to Google Drive"
                        >
                          {syncingDriveId === asset.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Cloud className="w-3 h-3 text-emerald-600" />
                          )}
                          <span>Backup</span>
                        </button>
                      )}
                    </div>

                    {role === 'super_admin' && (
                      confirmDeleteId === asset.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(asset.id)}
                            className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(asset.id)}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Delete media"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MediaPickerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onPick: (asset: MediaAsset) => void;
  role: AdminRole;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}> = ({ open, onClose, onPick, role, onNotify }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] overflow-y-auto bg-[#f8fafc] dark:bg-[#090d16] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-heading font-bold text-base text-[#0a2463] dark:text-white">
              Select or Upload Image
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Choose an existing asset, upload a new photo, or import directly from Google Photos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close media picker"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <MediaManagerTab
          role={role}
          onNotify={onNotify}
          selectionMode
          onSelectAsset={(asset) => {
            onPick(asset);
            onClose();
          }}
        />
      </div>
    </div>
  );
};
