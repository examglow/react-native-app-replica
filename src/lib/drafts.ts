export type PostDraft = {
  id: string;
  userId: string;
  fileBlob: Blob;
  fileName: string;
  fileType: string;
  coverBlob?: Blob | null;
  coverDataUrl?: string;
  caption: string;
  tags: string[];
  category: string;
  mediaType: "video" | "image";
  visibility: "Everyone" | "Friends only";
  allowComments: boolean;
  allowReuse: boolean;
  allowVisualSearch: boolean;
  highQuality: boolean;
  audienceControl: boolean;
  updatedAt: number;
};

const DB_NAME = "tiko_drafts_db";
const STORE_NAME = "drafts";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open drafts store"));
  });
}

export async function saveDraft(draft: PostDraft): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(draft);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Failed to save draft"));
  });
}

export async function listDrafts(userId: string): Promise<PostDraft[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const all = (req.result as PostDraft[]) ?? [];
        const mine = all
          .filter((d) => !userId || d.userId === userId)
          .sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(mine);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getDraft(id: string): Promise<PostDraft | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as PostDraft) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteDraft(id: string): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(reqError(tx));
    });
  } catch {
    // ignore
  }
}

function reqError(tx: IDBTransaction): Error {
  return tx.error ?? new Error("Draft transaction error");
}
