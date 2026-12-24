import type { ArtworkItem, GalleryContentState, SiteIdentity } from '../types/scene';
import { ARTWORKS as DEFAULT_ARTWORKS, DEFAULT_IDENTITY, DEFAULT_SECTIONS } from '../data/maps';

const DB_NAME = 'sector00_cms_db';
const DB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_MEDIA = 'media';
const STATE_KEY = 'gallery_content_v2';
const LEGACY_LS_KEY = 'sector00_gallery_v1';

interface PersistedGalleryPayload {
  identity: SiteIdentity;
  sections: GalleryContentState['sections'];
  artworkOverrides: Record<
    string,
    Pick<
      ArtworkItem,
      | 'code'
      | 'title'
      | 'subtitle'
      | 'year'
      | 'description'
      | 'tags'
      | 'galleryImages'
      | 'visible'
      | 'imageUrl'
      | 'imageBlobKey'
      | 'isGif'
      | 'videoUrl'
      | 'videoBlobKey'
      | 'clickBehavior'
      | 'ctaLabel'
      | 'ctaUrl'
      | 'embedInPortal'
    >
  >;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMediaBlob(key: string, blob: Blob): Promise<void> {
  try {
    await idbPut(STORE_MEDIA, key, blob);
  } catch {
    /* ignore storage failures gracefully */
  }
}

export async function loadMediaBlobUrl(key: string): Promise<string | undefined> {
  try {
    const blob = await idbGet<Blob>(STORE_MEDIA, key);
    if (!blob) return undefined;
    return URL.createObjectURL(blob);
  } catch {
    return undefined;
  }
}

export async function deleteMediaBlob(key: string): Promise<void> {
  try {
    await idbDelete(STORE_MEDIA, key);
  } catch {
    /* ignore */
  }
}

export function getDefaultGalleryState(): GalleryContentState {
  return {
    identity: { ...DEFAULT_IDENTITY, coreLinks: [...DEFAULT_IDENTITY.coreLinks] },
    sections: {
      branchA: { ...DEFAULT_SECTIONS.branchA },
      branchB: { ...DEFAULT_SECTIONS.branchB },
      branchC: { ...DEFAULT_SECTIONS.branchC },
    },
    artworks: DEFAULT_ARTWORKS.map((a) => ({ ...a })),
  };
}

export async function loadGalleryState(): Promise<GalleryContentState> {
  const fallback = getDefaultGalleryState();
  try {
    const stored = await idbGet<PersistedGalleryPayload>(STORE_STATE, STATE_KEY);
    if (stored) {
      const rawBrand = stored.identity?.brandTitle;
      const upgradedBrand =
        !rawBrand || rawBrand === 'SECTOR 00' ? DEFAULT_IDENTITY.brandTitle : rawBrand;
      const identity: SiteIdentity = {
        ...DEFAULT_IDENTITY,
        ...(stored.identity ?? {}),
        brandTitle: upgradedBrand,
        coreLinks: stored.identity?.coreLinks ?? [...DEFAULT_IDENTITY.coreLinks],
      };
      const sections = {
        branchA: { ...DEFAULT_SECTIONS.branchA, ...(stored.sections?.branchA ?? {}) },
        branchB: { ...DEFAULT_SECTIONS.branchB, ...(stored.sections?.branchB ?? {}) },
        branchC: { ...DEFAULT_SECTIONS.branchC, ...(stored.sections?.branchC ?? {}) },
      };

      const LEGACY_PLACEHOLDER_TITLES = new Set([
        'Manifiesto Visual I',
        'Escaparate Interactivo II',
        'Módulo de Acceso III',
        'Terminal de Señal IV',
        'Monolito de Contención IV',
        'Núcleo Térmico Sector 7',
        'Retícula Óptica de Calibración',
        'Deriva Orbital y Armónicos',
      ]);

      const artworks = await Promise.all(
        DEFAULT_ARTWORKS.map(async (base) => {
          const ov = stored.artworkOverrides?.[base.id];
          if (!ov) return { ...base };

          // Upgrade untouched legacy placeholders automatically to newly integrated portfolio projects
          if (
            LEGACY_PLACEHOLDER_TITLES.has(ov.title) &&
            !ov.ctaUrl &&
            !ov.imageUrl &&
            !ov.imageBlobKey &&
            !ov.videoUrl &&
            !ov.videoBlobKey
          ) {
            return { ...base };
          }

          let resolvedImageUrl = ov.imageUrl;
          if (ov.imageBlobKey) {
            const imgBlobUrl = await loadMediaBlobUrl(ov.imageBlobKey);
            if (imgBlobUrl) resolvedImageUrl = imgBlobUrl;
          } else if (resolvedImageUrl?.startsWith('blob:')) {
            resolvedImageUrl = undefined;
          }

          let resolvedVideoUrl = ov.videoUrl;
          if (ov.videoBlobKey) {
            const blobUrl = await loadMediaBlobUrl(ov.videoBlobKey);
            if (blobUrl) resolvedVideoUrl = blobUrl;
          } else if (resolvedVideoUrl?.startsWith('blob:')) {
            resolvedVideoUrl = undefined;
          }

          return {
            ...base,
            code: ov.code ?? base.code,
            title: ov.title ?? base.title,
            subtitle: ov.subtitle ?? base.subtitle,
            year: ov.year ?? base.year,
            description: ov.description ?? base.description,
            tags: ov.tags ?? base.tags,
            galleryImages: ov.galleryImages ?? base.galleryImages,
            visible: ov.visible ?? true,
            imageUrl: resolvedImageUrl ?? base.imageUrl,
            imageBlobKey: ov.imageBlobKey,
            isGif: ov.isGif ?? base.isGif,
            videoUrl: resolvedVideoUrl ?? base.videoUrl,
            videoBlobKey: ov.videoBlobKey,
            clickBehavior: ov.clickBehavior ?? base.clickBehavior ?? 'modal',
            ctaLabel: ov.ctaLabel ?? base.ctaLabel,
            ctaUrl: ov.ctaUrl ?? base.ctaUrl,
            embedInPortal: ov.embedInPortal ?? base.embedInPortal,
          };
        })
      );

      return { identity, sections, artworks };
    }

    // One-time seamless migration from Phase 3 localStorage if present
    const legacyRaw = localStorage.getItem(LEGACY_LS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        identity?: Partial<SiteIdentity>;
        artworks?: Record<string, Partial<ArtworkItem>>;
      };
      const migrated: GalleryContentState = {
        identity: { ...fallback.identity, ...(legacy.identity ?? {}) },
        sections: fallback.sections,
        artworks: fallback.artworks.map((base) => {
          const ov = legacy.artworks?.[base.id];
          return ov ? { ...base, ...ov } : base;
        }),
      };
      await saveGalleryState(migrated);
      return migrated;
    }
  } catch {
    /* fallback cleanly */
  }
  return fallback;
}

export async function saveGalleryState(state: GalleryContentState): Promise<void> {
  const artworkOverrides: PersistedGalleryPayload['artworkOverrides'] = {};
  state.artworks.forEach((a) => {
    artworkOverrides[a.id] = {
      code: a.code,
      title: a.title,
      subtitle: a.subtitle,
      year: a.year,
      description: a.description,
      tags: a.tags,
      galleryImages: a.galleryImages,
      visible: a.visible ?? true,
      imageUrl: a.imageUrl?.startsWith('blob:') ? undefined : a.imageUrl,
      imageBlobKey: a.imageBlobKey,
      isGif: a.isGif,
      videoUrl: a.videoUrl?.startsWith('blob:') ? undefined : a.videoUrl,
      videoBlobKey: a.videoBlobKey,
      clickBehavior: a.clickBehavior ?? 'modal',
      ctaLabel: a.ctaLabel,
      ctaUrl: a.ctaUrl,
      embedInPortal: a.embedInPortal,
    };
  });

  const payload: PersistedGalleryPayload = {
    identity: state.identity,
    sections: state.sections,
    artworkOverrides,
  };

  try {
    await idbPut(STORE_STATE, STATE_KEY, payload);
  } catch {
    /* ignore */
  }
}

export async function clearGalleryDb(): Promise<void> {
  try {
    localStorage.removeItem(LEGACY_LS_KEY);
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_STATE, STORE_MEDIA], 'readwrite');
      tx.objectStore(STORE_STATE).clear();
      tx.objectStore(STORE_MEDIA).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
}

export async function estimateStorageUsage(): Promise<{ usedMB: number; quotaMB: number } | null> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      return {
        usedMB: Number((usage / (1024 * 1024)).toFixed(2)),
        quotaMB: Math.round(quota / (1024 * 1024)),
      };
    }
  } catch {
    /* ignore */
  }
  return null;
}
