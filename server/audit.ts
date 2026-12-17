import { db, markUnpublishedChanges, newId } from './db.ts';
import type { AuthenticatedAdmin } from './security.ts';

export interface LogActivityParams {
  userId?: string | null;
  userEmail: string;
  userRole: string;
  action: 'create' | 'update' | 'delete' | 'publish' | 'restore' | 'login' | 'security';
  entityType:
    | 'site_config'
    | 'pages_sections'
    | 'navigation_menus'
    | 'services_items'
    | 'gallery_albums'
    | 'gallery_photos'
    | 'reviews_testimonials'
    | 'media_assets'
    | 'admin_users'
    | 'contact_enquiries'
    | 'full_site'
    | 'auth';
  entityId: string;
  summary: string;
  previousSnapshot?: unknown;
  newSnapshot?: unknown;
}

export function logActivity(params: LogActivityParams): string {
  const id = newId('log');
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO activity_logs (id, user_id, user_email, user_role, action, entity_type, entity_id, summary, previous_snapshot_json, new_snapshot_json, restored_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
  ).run(
    id,
    params.userId ?? null,
    params.userEmail,
    params.userRole,
    params.action,
    params.entityType,
    params.entityId,
    params.summary,
    params.previousSnapshot !== undefined ? JSON.stringify(params.previousSnapshot) : null,
    params.newSnapshot !== undefined ? JSON.stringify(params.newSnapshot) : null,
    now
  );
  return id;
}

export function captureFullCmsSnapshot() {
  return {
    site_config: db.prepare('SELECT key, draft_json, published_json FROM site_config').all(),
    pages_sections: db.prepare('SELECT * FROM pages_sections').all(),
    navigation_menus: db.prepare('SELECT * FROM navigation_menus').all(),
    services_items: db.prepare('SELECT * FROM services_items').all(),
    gallery_albums: db.prepare('SELECT * FROM gallery_albums').all(),
    gallery_photos: db.prepare('SELECT * FROM gallery_photos').all(),
    reviews_testimonials: db.prepare('SELECT * FROM reviews_testimonials').all(),
  };
}

export function restoreFromActivityLog(logId: string, admin: AuthenticatedAdmin): { summary: string } {
  const logRow = db.prepare('SELECT * FROM activity_logs WHERE id = ?').get(logId) as any;
  if (!logRow) {
    throw new Error('Activity log entry not found.');
  }
  if (!logRow.previous_snapshot_json) {
    throw new Error('This activity entry does not contain a restorable previous snapshot.');
  }

  const previous = JSON.parse(logRow.previous_snapshot_json);
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    switch (logRow.entity_type) {
      case 'site_config': {
        const key = logRow.entity_id;
        db.prepare(
          'UPDATE site_config SET draft_json = ?, updated_by = ?, updated_at = ? WHERE key = ?'
        ).run(JSON.stringify(previous), admin.email, now, key);
        markUnpublishedChanges(true);
        break;
      }

      case 'pages_sections': {
        if (logRow.action === 'create') {
          db.prepare('DELETE FROM pages_sections WHERE id = ?').run(logRow.entity_id);
        } else {
          db.prepare(
            `INSERT OR REPLACE INTO pages_sections (id, site_scope, page_slug, section_key, section_type, title, subtitle, sort_order, is_visible, draft_json, published_json, status, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`
          ).run(
            previous.id,
            previous.site_scope,
            previous.page_slug,
            previous.section_key,
            previous.section_type,
            previous.title,
            previous.subtitle,
            previous.sort_order,
            previous.is_visible,
            previous.draft_json,
            previous.published_json,
            now
          );
        }
        markUnpublishedChanges(true);
        break;
      }

      case 'navigation_menus': {
        if (logRow.action === 'create') {
          db.prepare('DELETE FROM navigation_menus WHERE id = ?').run(logRow.entity_id);
        } else {
          db.prepare(
            `INSERT OR REPLACE INTO navigation_menus (id, site_scope, location, label, href, is_external_site, sort_order, is_visible, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            previous.id,
            previous.site_scope,
            previous.location,
            previous.label,
            previous.href,
            previous.is_external_site,
            previous.sort_order,
            previous.is_visible,
            previous.draft_json,
            previous.published_json,
            now
          );
        }
        markUnpublishedChanges(true);
        break;
      }

      case 'services_items': {
        if (logRow.action === 'create') {
          db.prepare('DELETE FROM services_items WHERE id = ?').run(logRow.entity_id);
        } else {
          db.prepare(
            `INSERT OR REPLACE INTO services_items (
              id, site_scope, number, title, subtitle, description, price, discount_price, category, tags_json,
              availability_status, is_featured, images_json, button_text, action_type, college_type, highlights_json,
              sort_order, is_visible, draft_json, published_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            previous.id,
            previous.site_scope,
            previous.number,
            previous.title,
            previous.subtitle,
            previous.description,
            previous.price,
            previous.discount_price,
            previous.category,
            previous.tags_json,
            previous.availability_status,
            previous.is_featured,
            previous.images_json,
            previous.button_text,
            previous.action_type,
            previous.college_type,
            previous.highlights_json,
            previous.sort_order,
            previous.is_visible,
            previous.draft_json,
            previous.published_json,
            now
          );
        }
        markUnpublishedChanges(true);
        break;
      }

      case 'gallery_albums': {
        if (logRow.action === 'create') {
          db.prepare('DELETE FROM gallery_albums WHERE id = ?').run(logRow.entity_id);
        } else {
          db.prepare(
            `INSERT OR REPLACE INTO gallery_albums (id, site_scope, title, category, description, cover_media_id, cover_url, is_visible, sort_order, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            previous.id,
            previous.site_scope,
            previous.title,
            previous.category,
            previous.description,
            previous.cover_media_id,
            previous.cover_url,
            previous.is_visible,
            previous.sort_order,
            previous.draft_json,
            previous.published_json,
            now
          );
        }
        markUnpublishedChanges(true);
        break;
      }

      case 'gallery_photos': {
        if (logRow.action === 'create') {
          db.prepare('DELETE FROM gallery_photos WHERE id = ?').run(logRow.entity_id);
        } else if (Array.isArray(previous)) {
          for (const p of previous) {
            db.prepare('UPDATE gallery_photos SET sort_order = ?, draft_json = ?, updated_at = ? WHERE id = ?').run(
              p.sort_order,
              p.draft_json,
              now,
              p.id
            );
          }
        } else {
          db.prepare(
            `INSERT OR REPLACE INTO gallery_photos (id, album_id, media_id, url, title, caption, category, alt_text, sort_order, is_visible, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            previous.id,
            previous.album_id,
            previous.media_id,
            previous.url,
            previous.title,
            previous.caption,
            previous.category,
            previous.alt_text,
            previous.sort_order,
            previous.is_visible,
            previous.draft_json,
            previous.published_json,
            now
          );
        }
        markUnpublishedChanges(true);
        break;
      }

      case 'reviews_testimonials': {
        if (logRow.action === 'create') {
          db.prepare('DELETE FROM reviews_testimonials WHERE id = ?').run(logRow.entity_id);
        } else {
          db.prepare(
            `INSERT OR REPLACE INTO reviews_testimonials (id, site_scope, author_name, author_location, author_role, service, rating, comment, admin_reply, status, is_manual, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            previous.id,
            previous.site_scope,
            previous.author_name,
            previous.author_location,
            previous.author_role,
            previous.service,
            previous.rating,
            previous.comment,
            previous.admin_reply,
            previous.status,
            previous.is_manual,
            previous.created_at,
            now
          );
        }
        break;
      }

      case 'full_site': {
        const currentSnapshot = captureFullCmsSnapshot();
        for (const cfg of previous.site_config || []) {
          db.prepare(
            'INSERT OR REPLACE INTO site_config (key, draft_json, published_json, updated_by, updated_at) VALUES (?, ?, ?, ?, ?)'
          ).run(cfg.key, cfg.draft_json, cfg.published_json, admin.email, now);
        }
        db.prepare('DELETE FROM pages_sections').run();
        for (const s of previous.pages_sections || []) {
          db.prepare(
            `INSERT INTO pages_sections (id, site_scope, page_slug, section_key, section_type, title, subtitle, sort_order, is_visible, draft_json, published_json, status, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(s.id, s.site_scope, s.page_slug, s.section_key, s.section_type, s.title, s.subtitle, s.sort_order, s.is_visible, s.draft_json, s.published_json, s.status, now);
        }
        db.prepare('DELETE FROM navigation_menus').run();
        for (const m of previous.navigation_menus || []) {
          db.prepare(
            `INSERT INTO navigation_menus (id, site_scope, location, label, href, is_external_site, sort_order, is_visible, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(m.id, m.site_scope, m.location, m.label, m.href, m.is_external_site, m.sort_order, m.is_visible, m.draft_json, m.published_json, now);
        }
        db.prepare('DELETE FROM services_items').run();
        for (const sv of previous.services_items || []) {
          db.prepare(
            `INSERT INTO services_items (id, site_scope, number, title, subtitle, description, price, discount_price, category, tags_json, availability_status, is_featured, images_json, button_text, action_type, college_type, highlights_json, sort_order, is_visible, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(sv.id, sv.site_scope, sv.number, sv.title, sv.subtitle, sv.description, sv.price, sv.discount_price, sv.category, sv.tags_json, sv.availability_status, sv.is_featured, sv.images_json, sv.button_text, sv.action_type, sv.college_type, sv.highlights_json, sv.sort_order, sv.is_visible, sv.draft_json, sv.published_json, now);
        }
        db.prepare('DELETE FROM gallery_albums').run();
        for (const a of previous.gallery_albums || []) {
          db.prepare(
            `INSERT INTO gallery_albums (id, site_scope, title, category, description, cover_media_id, cover_url, is_visible, sort_order, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(a.id, a.site_scope, a.title, a.category, a.description, a.cover_media_id, a.cover_url, a.is_visible, a.sort_order, a.draft_json, a.published_json, now);
        }
        db.prepare('DELETE FROM gallery_photos').run();
        for (const p of previous.gallery_photos || []) {
          db.prepare(
            `INSERT INTO gallery_photos (id, album_id, media_id, url, title, caption, category, alt_text, sort_order, is_visible, draft_json, published_json, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(p.id, p.album_id, p.media_id, p.url, p.title, p.caption, p.category, p.alt_text, p.sort_order, p.is_visible, p.draft_json, p.published_json, now);
        }
        logActivity({
          userId: admin.id,
          userEmail: admin.email,
          userRole: admin.role,
          action: 'restore',
          entityType: 'full_site',
          entityId: 'snapshot',
          summary: `Restored full site state from log: ${logRow.summary}`,
          previousSnapshot: currentSnapshot,
          newSnapshot: previous,
        });
        db.prepare('UPDATE activity_logs SET restored_at = ? WHERE id = ?').run(now, logId);
        markUnpublishedChanges(false);
        return;
      }

      default:
        throw new Error(`Rollback is not supported for ${logRow.entity_type}.`);
    }

    db.prepare('UPDATE activity_logs SET restored_at = ? WHERE id = ?').run(now, logId);
    logActivity({
      userId: admin.id,
      userEmail: admin.email,
      userRole: admin.role,
      action: 'restore',
      entityType: logRow.entity_type,
      entityId: logRow.entity_id,
      summary: `Undid / restored change: ${logRow.summary}`,
    });
  });

  tx();
  return { summary: `Restored previous state for "${logRow.summary}".` };
}
