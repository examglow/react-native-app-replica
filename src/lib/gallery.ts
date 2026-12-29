export type GalleryItem = {
  id: string;
  userId: string;
  blob: Blob;
  name: string;
  type: string;
  mediaType: "video" | "image";
  thumbUrl?: string; // small JPEG data URL thumbnail for fast grid rendering
  durationSec?: number;
  addedAt: number;
};

const DB_NAME = "tiko_gallery_db";
const STORE_NAME = "items";
const DB_VERSION = 1;
const MAX_ITEMS = 120;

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
    req.onerror = () => reject(req.error ?? new Error("Failed to open gallery store"));
  });
}

function generateImageThumb(file: Blob): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const max = 280;
        const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      } catch {
        resolve("");
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("");
    };
    img.src = url;
  });
}

function generateVideoMeta(file: Blob): Promise<{ thumbUrl: string; durationSec: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    let settled = false;
    const finish = (thumbUrl: string, durationSec: number) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve({ thumbUrl, durationSec });
    };
    const timer = setTimeout(() => finish("", 0), 3000);
    v.onloadeddata = () => {
      const dur = Number.isFinite(v.duration) ? v.duration : 0;
      const seekTo = dur > 0.2 ? 0.15 : 0;
      const capture = () => {
        try {
          const max = 280;
          const vw = v.videoWidth || 240;
          const vh = v.videoHeight || 240;
          const scale = Math.min(1, max / Math.max(vw, vh));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          canvas.getContext("2d")?.drawImage(v, 0, 0, canvas.width, canvas.height);
          clearTimeout(timer);
          finish(canvas.toDataURL("image/jpeg", 0.72), dur);
        } catch {
          clearTimeout(timer);
          finish("", dur);
        }
      };
      if (seekTo > 0) {
        v.onseeked = capture;
        v.currentTime = seekTo;
      } else {
        capture();
      }
    };
    v.onerror = () => {
      clearTimeout(timer);
      finish("", 0);
    };
    v.src = url;
  });
}

export async function addFilesToGallery(userId: string, files: File[]): Promise<GalleryItem[]> {
  const added: GalleryItem[] = [];
  for (const f of files) {
    if (!f.type.startsWith("video/") && !f.type.startsWith("image/")) continue;
    const mediaType: "video" | "image" = f.type.startsWith("video/") ? "video" : "image";
    let thumbUrl = "";
    let durationSec = 0;
    if (mediaType === "image") {
      thumbUrl = await generateImageThumb(f);
    } else {
      const meta = await generateVideoMeta(f);
      thumbUrl = meta.thumbUrl;
      durationSec = meta.durationSec;
    }
    added.push({
      id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      userId,
      blob: f,
      name: f.name || (mediaType === "video" ? "video.mp4" : "photo.jpg"),
      type: f.type || (mediaType === "video" ? "video/mp4" : "image/jpeg"),
      mediaType,
      thumbUrl,
      durationSec,
      addedAt: Date.now(),
    });
  }
  if (added.length === 0) return [];

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const item of added) store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to save gallery items"));
    });

    // Trim oldest items beyond MAX_ITEMS
    const all = await listGalleryItems(userId);
    if (all.length > MAX_ITEMS) {
      const toRemove = all.slice(MAX_ITEMS);
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const old of toRemove) store.delete(old.id);
    }
  } catch {
    // Even if IndexedDB quota is full, return items in memory for this session
  }

  return added;
}

export async function listGalleryItems(userId: string): Promise<GalleryItem[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const all = (req.result as GalleryItem[]) ?? [];
        const filtered = all
          .filter((i) => !userId || i.userId === userId)
          .sort((a, b) => b.addedAt - a.addedAt);
        resolve(filtered);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteGalleryItem(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
