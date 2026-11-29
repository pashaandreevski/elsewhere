export interface OfflineManifestEntry {
  url: string;
  bytes: number;
}

export interface OfflineManifest {
  buildId: string;
  totalBytes: number;
  files: OfflineManifestEntry[];
}

export type OfflineStatus = 'off' | 'downloading' | 'ready' | 'outdated' | 'missing' | 'error';

export interface OfflineProgress {
  doneFiles: number;
  totalFiles: number;
  doneBytes: number;
  totalBytes: number;
}

export interface OfflinePackInfo {
  status: OfflineStatus;
  buildId?: string;
  totalBytes?: number;
  fileCount?: number;
  savedAt?: string;
  persisted?: boolean | null;
  error?: string;
}

const ALL_PREFIX = 'elsewhere-offline-';
const PACK_PREFIX = 'elsewhere-offline-pack-';
const MANIFEST_URL = './offline-manifest.json';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function isValidManifest(data: unknown): data is OfflineManifest {
  if (!data || typeof data !== 'object') return false;
  const m = data as Partial<OfflineManifest>;
  return (
    typeof m.buildId === 'string' &&
    m.buildId.length > 0 &&
    typeof m.totalBytes === 'number' &&
    Array.isArray(m.files) &&
    m.files.length > 0 &&
    m.files.every((f) => f && typeof f.url === 'string' && typeof f.bytes === 'number')
  );
}

export async function fetchNetworkManifest(): Promise<OfflineManifest> {
  const resp = await fetch(MANIFEST_URL, {
    cache: 'no-store',
    headers: { 'X-Elsewhere-Network': '1' },
  });
  if (!resp.ok) {
    throw new Error(`Manifest fetch failed (HTTP ${resp.status})`);
  }
  const data = (await resp.json()) as unknown;
  if (!isValidManifest(data)) {
    throw new Error('Invalid offline manifest format');
  }
  return data;
}

async function listPackCacheNames(): Promise<string[]> {
  if (!('caches' in window)) return [];
  const keys = await caches.keys();
  return keys.filter((k) => k.startsWith(PACK_PREFIX));
}

async function verifyCacheComplete(cache: Cache, manifest: OfflineManifest): Promise<boolean> {
  for (const file of manifest.files) {
    const hit = await cache.match(file.url, { ignoreSearch: true });
    if (!hit) return false;
  }
  return true;
}

async function findValidPack(): Promise<{ cacheName: string; manifest: OfflineManifest } | null> {
  const packNames = await listPackCacheNames();
  for (const cacheName of packNames) {
    const cache = await caches.open(cacheName);
    const manifestResp = await cache.match(MANIFEST_URL, { ignoreSearch: true });
    if (!manifestResp) continue;
    try {
      const manifest = (await manifestResp.json()) as unknown;
      if (!isValidManifest(manifest)) continue;
      if (await verifyCacheComplete(cache, manifest)) {
        return { cacheName, manifest };
      }
    } catch {
      // Ignore malformed cache
    }
  }
  return null;
}

export async function getStatus(
  offlineEnabled: boolean,
  savedMeta?: { savedAt?: string; persisted?: boolean | null }
): Promise<OfflinePackInfo> {
  if (!offlineEnabled) {
    return { status: 'off' };
  }
  if (!('caches' in window)) {
    return { status: 'error', error: 'Cache Storage is unavailable in this browser.' };
  }

  const valid = await findValidPack();
  if (!valid) {
    return {
      status: 'missing',
      savedAt: savedMeta?.savedAt,
      persisted: savedMeta?.persisted ?? null,
    };
  }

  let persisted: boolean | null = savedMeta?.persisted ?? null;
  if (navigator.storage?.persisted) {
    try {
      persisted = await navigator.storage.persisted();
    } catch {
      // Keep stored value
    }
  }

  return {
    status: 'ready',
    buildId: valid.manifest.buildId,
    totalBytes: valid.manifest.totalBytes,
    fileCount: valid.manifest.files.length,
    savedAt: savedMeta?.savedAt,
    persisted,
  };
}

export interface EnableResult {
  buildId: string;
  totalBytes: number;
  fileCount: number;
  savedAt: string;
  persisted: boolean | null;
}

export async function enable(onProgress?: (p: OfflineProgress) => void): Promise<EnableResult> {
  if (!('caches' in window)) {
    throw new Error('Cache Storage is unavailable in this browser.');
  }

  const previousValid = await findValidPack();
  const manifestResp = await fetch(MANIFEST_URL, {
    cache: 'no-store',
    headers: { 'X-Elsewhere-Network': '1' },
  });
  if (!manifestResp.ok) {
    throw new Error(`Failed to fetch manifest (HTTP ${manifestResp.status})`);
  }
  const manifestText = await manifestResp.text();
  const manifest = JSON.parse(manifestText) as unknown;
  if (!isValidManifest(manifest)) {
    throw new Error('Invalid offline manifest');
  }

  const targetCacheName = `${PACK_PREFIX}${manifest.buildId}`;
  const isReplacingSameBuild = previousValid?.cacheName === targetCacheName;
  const cache = await caches.open(targetCacheName);

  const totalFiles = manifest.files.length;
  const totalBytes = manifest.totalBytes;
  let doneFiles = 0;
  let doneBytes = 0;
  onProgress?.({ doneFiles, totalFiles, doneBytes, totalBytes });

  const queue = [...manifest.files];
  let firstError: Error | null = null;

  const worker = async () => {
    while (queue.length > 0 && !firstError) {
      const entry = queue.shift();
      if (!entry) break;
      try {
        const resp = await fetch(entry.url, {
          cache: 'reload',
          headers: { 'X-Elsewhere-Network': '1' },
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status} for ${entry.url}`);
        }
        await cache.put(entry.url, resp.clone());
        doneFiles += 1;
        doneBytes = Math.min(totalBytes, doneBytes + entry.bytes);
        onProgress?.({ doneFiles, totalFiles, doneBytes, totalBytes });
      } catch (err) {
        firstError = err instanceof Error ? err : new Error(String(err));
      }
    }
  };

  try {
    await Promise.all([worker(), worker(), worker()]);
    if (firstError) throw firstError;

    // Store the manifest itself inside the pack cache so offline getStatus() can verify completeness
    await cache.put(
      MANIFEST_URL,
      new Response(manifestText, {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      })
    );

    const complete = await verifyCacheComplete(cache, manifest);
    if (!complete) {
      throw new Error('Offline verification failed after download');
    }

    // Delete any older packs ONLY after the new pack is 100% verified
    const allKeys = await caches.keys();
    await Promise.all(
      allKeys
        .filter((k) => k.startsWith(PACK_PREFIX) && k !== targetCacheName)
        .map((k) => caches.delete(k))
    );

    let persisted: boolean | null = null;
    if (navigator.storage?.persist) {
      try {
        persisted = await navigator.storage.persist();
        console.info(`[Elsewhere Offline] navigator.storage.persist() -> ${persisted}`);
      } catch {
        persisted = null;
      }
    } else {
      console.info('[Elsewhere Offline] navigator.storage.persist() unavailable in this browser');
    }

    return {
      buildId: manifest.buildId,
      totalBytes: manifest.totalBytes,
      fileCount: manifest.files.length,
      savedAt: new Date().toISOString(),
      persisted,
    };
  } catch (err) {
    // Never delete a previously ready pack; only clean up a broken brand-new cache
    if (!isReplacingSameBuild) {
      await caches.delete(targetCacheName).catch(() => undefined);
    }
    throw err;
  }
}

export async function disable(): Promise<void> {
  if (!('caches' in window)) return;
  const keys = await caches.keys();
  await Promise.all(keys.filter((k) => k.startsWith(ALL_PREFIX)).map((k) => caches.delete(k)));
}

export async function checkAndUpdateInBackground(
  offlineEnabled: boolean,
  onUpdated: (result: EnableResult) => void,
  onMissing: () => void
): Promise<void> {
  if (!offlineEnabled || !('caches' in window)) return;
  const valid = await findValidPack();
  if (!valid) {
    onMissing();
    return;
  }
  if (!navigator.onLine) return;

  try {
    const netManifest = await fetchNetworkManifest();
    if (netManifest.buildId !== valid.manifest.buildId) {
      const updated = await enable();
      onUpdated(updated);
    }
  } catch {
    // Offline or transient network error — keep existing valid pack quietly
  }
}
