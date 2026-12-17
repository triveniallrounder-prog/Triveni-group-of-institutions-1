import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import sharp from 'sharp';
import { db, newId, UPLOAD_DIR } from '../db.ts';
import { logActivity } from '../audit.ts';
import {
  isAllowedGooglePhotosUrl,
  requireCsrfHeader,
  resolveSafeUploadPath,
  sanitizePlainText,
} from '../security.ts';
import { requireAuth } from './auth.ts';

export const mediaRouter = express.Router();

mediaRouter.use(requireAuth);
mediaRouter.use(requireCsrfHeader);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(jpeg|png|webp|gif|avif|x-icon|vnd\.microsoft\.icon)$/i.test(file.mimetype)) {
      cb(new Error('Only image files (JPEG, PNG, WebP, GIF, AVIF, ICO) are supported.'));
      return;
    }
    cb(null, true);
  },
});

async function ensureTriveniDriveFolder(googleToken: string): Promise<string | null> {
  try {
    const q = encodeURIComponent(
      "name = 'Triveni CMS Media' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    );
    const listRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
      headers: { Authorization: `Bearer ${googleToken}` },
    });
    if (!listRes.ok) return null;
    const listData = (await listRes.json()) as { files?: { id: string }[] };
    if (listData.files && listData.files.length > 0) {
      return listData.files[0].id;
    }

    const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${googleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Triveni CMS Media',
        mimeType: 'application/vnd.google-apps.folder',
      }),
    });
    if (!createRes.ok) return null;
    const created = (await createRes.json()) as { id?: string };
    return created.id || null;
  } catch {
    return null;
  }
}

async function backupBufferToGoogleDrive(
  googleToken: string,
  filename: string,
  mimeType: string,
  buffer: Buffer
): Promise<{ driveFileId: string; driveWebLink: string | null } | null> {
  try {
    const folderId = await ensureTriveniDriveFolder(googleToken);
    const metadata: Record<string, any> = { name: filename };
    if (folderId) {
      metadata.parents = [folderId];
    }

    const boundary = `triveni_boundary_${Date.now()}`;
    const metaPart = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`
    );
    const mediaHeader = Buffer.from(
      `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
    );
    const ending = Buffer.from(`\r\n--${boundary}--`);
    const body = Buffer.concat([metaPart, mediaHeader, buffer, ending]);

    const uploadRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${googleToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    );

    if (!uploadRes.ok) {
      return null;
    }
    const uploaded = (await uploadRes.json()) as { id: string; webViewLink?: string };
    return {
      driveFileId: uploaded.id,
      driveWebLink: uploaded.webViewLink || null,
    };
  } catch {
    return null;
  }
}

async function processAndSaveImageBuffer(
  rawBuffer: Buffer,
  originalName: string,
  mimeHint: string
): Promise<{
  filename: string;
  localUrl: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  outputBuffer: Buffer;
}> {
  const isIco = mimeHint.includes('icon') || originalName.toLowerCase().endsWith('.ico');
  if (isIco) {
    const filename = `${newId('img')}.ico`;
    const targetPath = resolveSafeUploadPath(UPLOAD_DIR, filename);
    fs.writeFileSync(targetPath, rawBuffer);
    return {
      filename,
      localUrl: `/uploads/${filename}`,
      mimeType: 'image/x-icon',
      width: 64,
      height: 64,
      sizeBytes: rawBuffer.length,
      outputBuffer: rawBuffer,
    };
  }

  const pipeline = sharp(rawBuffer).rotate();
  const meta = await pipeline.metadata();
  const preservePng = mimeHint === 'image/png' || originalName.toLowerCase().endsWith('.png');

  const resized = pipeline.resize({
    width: 1920,
    height: 1920,
    fit: 'inside',
    withoutEnlargement: true,
  });

  let outputBuffer: Buffer;
  let ext: string;
  let outMime: string;

  if (preservePng) {
    outputBuffer = await resized.png({ compressionLevel: 9, palette: true }).toBuffer();
    ext = 'png';
    outMime = 'image/png';
  } else {
    outputBuffer = await resized.webp({ quality: 84 }).toBuffer();
    ext = 'webp';
    outMime = 'image/webp';
  }

  const outMeta = await sharp(outputBuffer).metadata();
  const filename = `${newId('img')}.${ext}`;
  const targetPath = resolveSafeUploadPath(UPLOAD_DIR, filename);
  fs.writeFileSync(targetPath, outputBuffer);

  return {
    filename,
    localUrl: `/uploads/${filename}`,
    mimeType: outMime,
    width: outMeta.width || meta.width || null,
    height: outMeta.height || meta.height || null,
    sizeBytes: outputBuffer.length,
    outputBuffer,
  };
}

mediaRouter.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all() as any[];
  res.json({
    assets: rows.map((r) => ({
      id: r.id,
      filename: r.filename,
      localUrl: r.local_url,
      driveFileId: r.drive_file_id,
      driveWebLink: r.drive_web_link,
      sourceType: r.source_type,
      mimeType: r.mime_type,
      width: r.width,
      height: r.height,
      sizeBytes: r.size_bytes,
      altText: r.alt_text,
      title: r.title,
      uploadedByEmail: r.uploaded_by_email,
      createdAt: r.created_at,
    })),
  });
});

mediaRouter.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please select an image file to upload.' });
      return;
    }

    const altText = sanitizePlainText(req.body?.altText, 240);
    const title = sanitizePlainText(req.body?.title, 160) || sanitizePlainText(req.file.originalname, 120);
    const googleToken =
      typeof req.headers['x-google-access-token'] === 'string'
        ? req.headers['x-google-access-token'].trim()
        : '';

    const processed = await processAndSaveImageBuffer(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    let driveBackup: { driveFileId: string; driveWebLink: string | null } | null = null;
    if (googleToken) {
      driveBackup = await backupBufferToGoogleDrive(
        googleToken,
        processed.filename,
        processed.mimeType,
        processed.outputBuffer
      );
    }

    const id = newId('media');
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO media_assets (id, filename, local_url, drive_file_id, drive_web_link, source_type, mime_type, width, height, size_bytes, alt_text, title, uploaded_by_email, created_at)
       VALUES (?, ?, ?, ?, ?, 'upload', ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      processed.filename,
      processed.localUrl,
      driveBackup?.driveFileId || null,
      driveBackup?.driveWebLink || null,
      processed.mimeType,
      processed.width,
      processed.height,
      processed.sizeBytes,
      altText || title,
      title,
      req.adminUser!.email,
      now
    );

    logActivity({
      userId: req.adminUser!.id,
      userEmail: req.adminUser!.email,
      userRole: req.adminUser!.role,
      action: 'create',
      entityType: 'media_assets',
      entityId: id,
      summary: `Uploaded image "${title}"${driveBackup ? ' (mirrored to Google Drive)' : ''}`,
    });

    res.status(201).json({
      asset: {
        id,
        filename: processed.filename,
        localUrl: processed.localUrl,
        driveFileId: driveBackup?.driveFileId || null,
        driveWebLink: driveBackup?.driveWebLink || null,
        sourceType: 'upload',
        mimeType: processed.mimeType,
        width: processed.width,
        height: processed.height,
        sizeBytes: processed.sizeBytes,
        altText: altText || title,
        title,
        uploadedByEmail: req.adminUser!.email,
        createdAt: now,
      },
    });
  } catch (err: any) {
    console.error('Upload error:', err);
    res.status(400).json({ error: err?.message || 'Image upload failed.' });
  }
});

mediaRouter.patch('/:id', (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Media asset not found.' });
    return;
  }

  const altText = sanitizePlainText(req.body?.altText, 240);
  const title = sanitizePlainText(req.body?.title, 160) || existing.title;

  db.prepare('UPDATE media_assets SET alt_text = ?, title = ? WHERE id = ?').run(altText, title, id);

  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'update',
    entityType: 'media_assets',
    entityId: id,
    summary: `Updated alt text / title for "${title}"`,
  });

  res.json({ ok: true, altText, title });
});

mediaRouter.post('/:id/sync-drive', async (req, res) => {
  const id = sanitizePlainText(req.params.id, 64);
  const googleToken =
    typeof req.headers['x-google-access-token'] === 'string'
      ? req.headers['x-google-access-token'].trim()
      : '';

  if (!googleToken) {
    res.status(400).json({ error: 'Connect your Google account first to copy images to Google Drive.' });
    return;
  }

  const asset = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as any;
  if (!asset) {
    res.status(404).json({ error: 'Media asset not found.' });
    return;
  }

  const diskPath = asset.local_url.startsWith('/uploads/seed/')
    ? resolveSafeUploadPath(path.join(UPLOAD_DIR, 'seed'), asset.filename)
    : resolveSafeUploadPath(UPLOAD_DIR, asset.filename);

  if (!fs.existsSync(diskPath)) {
    res.status(404).json({ error: 'Local image file not found on server disk.' });
    return;
  }

  const buf = fs.readFileSync(diskPath);
  const result = await backupBufferToGoogleDrive(googleToken, asset.filename, asset.mime_type, buf);
  if (!result) {
    res.status(502).json({ error: 'Google Drive upload failed. Please reconnect Google access and retry.' });
    return;
  }

  db.prepare('UPDATE media_assets SET drive_file_id = ?, drive_web_link = ? WHERE id = ?').run(
    result.driveFileId,
    result.driveWebLink,
    id
  );

  res.json({ ok: true, driveFileId: result.driveFileId, driveWebLink: result.driveWebLink });
});

mediaRouter.delete('/:id', (req, res) => {
  if (req.adminUser!.role !== 'super_admin') {
    res.status(403).json({ error: 'Only Super Admins can permanently delete media library files.' });
    return;
  }
  const id = sanitizePlainText(req.params.id, 64);
  const existing = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as any;
  if (!existing) {
    res.status(404).json({ error: 'Media asset not found.' });
    return;
  }

  if (existing.source_type !== 'seed' && existing.local_url.startsWith('/uploads/')) {
    try {
      const diskPath = resolveSafeUploadPath(UPLOAD_DIR, existing.filename);
      if (fs.existsSync(diskPath)) {
        fs.unlinkSync(diskPath);
      }
    } catch {
      // Ignore unlink error if file missing
    }
  }

  db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
  logActivity({
    userId: req.adminUser!.id,
    userEmail: req.adminUser!.email,
    userRole: req.adminUser!.role,
    action: 'delete',
    entityType: 'media_assets',
    entityId: id,
    summary: `Deleted media asset "${existing.title || existing.filename}"`,
  });

  res.json({ ok: true });
});

// Google Photos Picker API Session Routes
mediaRouter.post('/google-photos/session', async (req, res) => {
  const googleToken =
    typeof req.headers['x-google-access-token'] === 'string'
      ? req.headers['x-google-access-token'].trim()
      : '';
  if (!googleToken) {
    res.status(400).json({ error: 'Google account connection is required to open Google Photos Picker.' });
    return;
  }

  try {
    const pickerRes = await fetch('https://photospicker.googleapis.com/v1/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${googleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    const data = (await pickerRes.json()) as any;
    if (!pickerRes.ok) {
      res.status(pickerRes.status).json({
        error: data?.error?.message || 'Unable to start Google Photos Picker session.',
      });
      return;
    }

    res.json({
      sessionId: data.id,
      pickerUri: data.pickerUri,
      mediaItemsSet: Boolean(data.mediaItemsSet),
      pollingConfig: data.pollingConfig || null,
    });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'Failed to connect to Google Photos Picker API.' });
  }
});

mediaRouter.get('/google-photos/session/:sessionId', async (req, res) => {
  const sessionId = sanitizePlainText(req.params.sessionId, 120);
  const googleToken =
    typeof req.headers['x-google-access-token'] === 'string'
      ? req.headers['x-google-access-token'].trim()
      : '';
  if (!googleToken) {
    res.status(400).json({ error: 'Google token missing.' });
    return;
  }

  try {
    const sessionRes = await fetch(
      `https://photospicker.googleapis.com/v1/sessions/${encodeURIComponent(sessionId)}`,
      { headers: { Authorization: `Bearer ${googleToken}` } }
    );
    const sessionData = (await sessionRes.json()) as any;
    if (!sessionRes.ok) {
      res.status(sessionRes.status).json({ error: sessionData?.error?.message || 'Session lookup failed.' });
      return;
    }

    if (!sessionData.mediaItemsSet) {
      res.json({ mediaItemsSet: false, items: [] });
      return;
    }

    const itemsRes = await fetch(
      `https://photospicker.googleapis.com/v1/mediaItems?sessionId=${encodeURIComponent(sessionId)}&pageSize=50`,
      { headers: { Authorization: `Bearer ${googleToken}` } }
    );
    const itemsData = (await itemsRes.json()) as any;
    if (!itemsRes.ok) {
      res.status(itemsRes.status).json({ error: itemsData?.error?.message || 'Failed to read picked photos.' });
      return;
    }

    const items = (itemsData.mediaItems || [])
      .filter((item: any) => item.type === 'PHOTO' || item.mediaFile?.mimeType?.startsWith('image/'))
      .map((item: any) => ({
        id: item.id,
        baseUrl: item.mediaFile?.baseUrl || '',
        mimeType: item.mediaFile?.mimeType || 'image/jpeg',
        filename: item.mediaFile?.filename || `photo-${item.id}.jpg`,
        width: item.mediaFile?.mediaFileMetadata?.width || null,
        height: item.mediaFile?.mediaFileMetadata?.height || null,
      }));

    res.json({ mediaItemsSet: true, items });
  } catch (err: any) {
    res.status(502).json({ error: err?.message || 'Google Photos polling error.' });
  }
});

mediaRouter.post('/google-photos/import', async (req, res) => {
  const googleToken =
    typeof req.headers['x-google-access-token'] === 'string'
      ? req.headers['x-google-access-token'].trim()
      : '';
  if (!googleToken) {
    res.status(400).json({ error: 'Google access token is required to import picked photos.' });
    return;
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0 || items.length > 20) {
    res.status(400).json({ error: 'Select between 1 and 20 photos to import.' });
    return;
  }

  const sessionId = sanitizePlainText(req.body?.sessionId, 120);
  const imported: any[] = [];
  const errors: string[] = [];

  for (const item of items) {
    const rawUrl = typeof item?.baseUrl === 'string' ? item.baseUrl.trim() : '';
    const altText = sanitizePlainText(item?.altText || item?.filename || 'Triveni imported photo', 240);
    const origName = sanitizePlainText(item?.filename || 'google-photo.jpg', 120);
    const mimeHint = sanitizePlainText(item?.mimeType || 'image/jpeg', 60);

    if (!isAllowedGooglePhotosUrl(rawUrl)) {
      errors.push(`Rejected invalid Google Photos URL for ${origName}`);
      continue;
    }

    try {
      // Download full-size bytes from temporary baseUrl using OAuth Bearer token
      const downloadUrl = `${rawUrl}=w2048-h2048`;
      const imgRes = await fetch(downloadUrl, {
        headers: { Authorization: `Bearer ${googleToken}` },
      });
      if (!imgRes.ok) {
        errors.push(`Download failed (${imgRes.status}) for ${origName}`);
        continue;
      }

      const arrayBuf = await imgRes.arrayBuffer();
      const rawBuffer = Buffer.from(arrayBuf);

      const processed = await processAndSaveImageBuffer(rawBuffer, origName, mimeHint);
      const driveBackup = await backupBufferToGoogleDrive(
        googleToken,
        processed.filename,
        processed.mimeType,
        processed.outputBuffer
      );

      const id = newId('media');
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO media_assets (id, filename, local_url, drive_file_id, drive_web_link, source_type, mime_type, width, height, size_bytes, alt_text, title, uploaded_by_email, created_at)
         VALUES (?, ?, ?, ?, ?, 'google_photos', ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        processed.filename,
        processed.localUrl,
        driveBackup?.driveFileId || null,
        driveBackup?.driveWebLink || null,
        processed.mimeType,
        processed.width,
        processed.height,
        processed.sizeBytes,
        altText,
        origName.replace(/\.[^.]+$/, ''),
        req.adminUser!.email,
        now
      );

      imported.push({
        id,
        filename: processed.filename,
        localUrl: processed.localUrl,
        driveFileId: driveBackup?.driveFileId || null,
        driveWebLink: driveBackup?.driveWebLink || null,
        sourceType: 'google_photos',
        mimeType: processed.mimeType,
        width: processed.width,
        height: processed.height,
        sizeBytes: processed.sizeBytes,
        altText,
        title: origName.replace(/\.[^.]+$/, ''),
        uploadedByEmail: req.adminUser!.email,
        createdAt: now,
      });
    } catch (err: any) {
      errors.push(`Failed processing ${origName}: ${err?.message || 'unknown error'}`);
    }
  }

  // Best-effort cleanup of picker session
  if (sessionId) {
    fetch(`https://photospicker.googleapis.com/v1/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${googleToken}` },
    }).catch(() => {});
  }

  if (imported.length > 0) {
    logActivity({
      userId: req.adminUser!.id,
      userEmail: req.adminUser!.email,
      userRole: req.adminUser!.role,
      action: 'create',
      entityType: 'media_assets',
      entityId: imported[0].id,
      summary: `Imported ${imported.length} photo(s) from Google Photos to Local + Google Drive storage`,
    });
  }

  res.status(imported.length > 0 ? 201 : 400).json({ imported, errors });
});
