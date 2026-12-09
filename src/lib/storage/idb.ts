import { createStore, del, get, set, keys, getMany } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';

const stateStore = typeof indexedDB !== 'undefined' ? createStore('folia-db', 'state') : undefined;
const assetStore = typeof indexedDB !== 'undefined' ? createStore('folia-assets', 'assets') : undefined;

const memory = new Map<string, string>();

/** Zustand persist storage backed by IndexedDB, with an in-memory fallback (private mode, tests). */
export const idbStorage: StateStorage = {
  getItem: async (name) => {
    if (!stateStore) return memory.get(name) ?? null;
    try {
      return ((await get(name, stateStore)) as string | undefined) ?? null;
    } catch {
      return memory.get(name) ?? null;
    }
  },
  setItem: async (name, value) => {
    memory.set(name, value);
    if (!stateStore) return;
    try {
      await set(name, value, stateStore);
    } catch (e) {
      console.warn('Folia: could not write to IndexedDB', e);
    }
  },
  removeItem: async (name) => {
    memory.delete(name);
    if (stateStore) await del(name, stateStore).catch(() => undefined);
  },
};

/* ------------------------------------------------------------------ assets (images) */
export interface StoredAsset {
  id: string;
  blob: Blob;
  mime: string;
  size: number;
  createdAt: string;
}

const assetMemory = new Map<string, StoredAsset>();
const urlCache = new Map<string, string>();

export async function putAsset(asset: StoredAsset) {
  assetMemory.set(asset.id, asset);
  if (assetStore) await set(asset.id, asset, assetStore).catch(() => undefined);
}

export async function getAsset(id: string): Promise<StoredAsset | undefined> {
  if (assetMemory.has(id)) return assetMemory.get(id);
  if (!assetStore) return undefined;
  const a = (await get(id, assetStore).catch(() => undefined)) as StoredAsset | undefined;
  if (a) assetMemory.set(id, a);
  return a;
}

export async function assetUrl(id: string): Promise<string | undefined> {
  if (urlCache.has(id)) return urlCache.get(id);
  const a = await getAsset(id);
  if (!a) return undefined;
  const url = URL.createObjectURL(a.blob);
  urlCache.set(id, url);
  return url;
}

export async function listAssets(): Promise<StoredAsset[]> {
  if (!assetStore) return [...assetMemory.values()];
  const k = (await keys(assetStore).catch(() => [])) as string[];
  return ((await getMany(k, assetStore).catch(() => [])) as StoredAsset[]).filter(Boolean);
}

export async function deleteAsset(id: string) {
  assetMemory.delete(id);
  const url = urlCache.get(id);
  if (url) URL.revokeObjectURL(url);
  urlCache.delete(id);
  if (assetStore) await del(id, assetStore).catch(() => undefined);
}

export async function clearAssets() {
  for (const a of await listAssets()) await deleteAsset(a.id);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}
