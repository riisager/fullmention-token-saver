/**
 * Zero-dependency browser IndexedDB checkpoint store for 1,000+ keyword BYOK runs.
 *
 * Stores ONLY keyword configurations and completed ProbeResultRows in the visitor's own browser
 * so large runs survive page reloads with Pause / Resume support.
 * API keys are NEVER written to IndexedDB or localStorage.
 */

import type { ProbeResultRow } from "../../shared/aggregator.ts";
import type { ChannelId } from "../../shared/channels.ts";

export interface CustomRunCheckpoint {
  id: "active_custom_run";
  brandName: string;
  targetDomain: string;
  ownedAliases: string[];
  country: string;
  language: string;
  channels: ChannelId[];
  keywords: Array<{ keyword: string; cluster: string }>;
  rows: ProbeResultRow[];
  updatedAt: string;
}

const DB_NAME = "fullmention_oss_poc_v1";
const STORE_NAME = "checkpoints";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCustomCheckpoint(): Promise<CustomRunCheckpoint | null> {
  if (typeof indexedDB === "undefined") return null;
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get("active_custom_run");
      req.onsuccess = () => resolve((req.result as CustomRunCheckpoint | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveCustomCheckpoint(cp: CustomRunCheckpoint): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(cp);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota errors gracefully in private browsing
  }
}

export async function clearCustomCheckpoint(): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete("active_custom_run");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}
