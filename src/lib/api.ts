export const SESSION_KEY = "tiko_session";
const VIEWER_KEY = "tiko_viewer_id";

function getUserId(): string {
  try {
    if (typeof window === "undefined") return "";
    const s = localStorage.getItem(SESSION_KEY);
    return s ? (JSON.parse(s) as { userId: string }).userId : "";
  } catch {
    return "";
  }
}

export function getViewerId(): string {
  try {
    if (typeof window === "undefined") return "";
    const uid = getUserId();
    if (uid) return uid;
    let anon = localStorage.getItem(VIEWER_KEY);
    if (!anon) {
      anon = `anon_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(VIEWER_KEY, anon);
    }
    return anon;
  } catch {
    return "";
  }
}

function h(extra: Record<string, string> = {}): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-user-id": getUserId(),
    "x-viewer-id": getViewerId(),
    ...extra,
  };
}

export type CreateVideoPayload = {
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  category: string;
  mediaType?: "video" | "image";
  visibility?: "everyone" | "friends";
  allowComments?: boolean;
  allowReuse?: boolean;
  allowVisualSearch?: boolean;
  highQuality?: boolean;
  audienceControl?: boolean;
};

export const api = {
  initDb: () => fetch("/api/db/init").then((r) => r.json()).catch(() => ({})),

  feed: (opts: { category?: string; creatorId?: string; q?: string } = {}) => {
    const uid = getUserId();
    const params = new URLSearchParams({ userId: uid });
    if (opts.category) params.set("category", opts.category);
    if (opts.creatorId) params.set("creatorId", opts.creatorId);
    if (opts.q) params.set("q", opts.q);
    return fetch(`/api/videos/feed?${params}`, { headers: h() })
      .then((r) => r.json())
      .catch(() => []);
  },

  getVideo: (id: string) =>
    fetch(`/api/videos/${id}`, { headers: h() })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),

  deleteVideo: (id: string) =>
    fetch(`/api/videos/${id}`, { method: "DELETE", headers: h() }).then((r) => r.json()),

  viewVideo: (id: string) =>
    fetch(`/api/videos/${id}/view`, { method: "POST", headers: h() })
      .then((r) => r.json())
      .catch(() => ({ ok: false })),

  likeVideo: (id: string) =>
    fetch(`/api/videos/${id}/like`, { method: "POST", headers: h() })
      .then((r) => r.json())
      .catch(() => ({})),

  saveVideo: (id: string) =>
    fetch(`/api/videos/${id}/save`, { method: "POST", headers: h() })
      .then((r) => r.json())
      .catch(() => ({})),

  getComments: (id: string) =>
    fetch(`/api/videos/${id}/comments`, { headers: h() })
      .then((r) => r.json())
      .catch(() => []),

  postComment: async (id: string, text: string, parentId?: string | null) => {
    const res = await fetch(`/api/videos/${id}/comments`, {
      method: "POST",
      headers: h(),
      body: JSON.stringify({ text, parentId: parentId || null }),
    });
    const data = await res.json().catch(() => ({ error: "Failed to post comment" }));
    if (!res.ok) return { error: data?.error || "Failed to post comment" };
    return data;
  },

  toggleCommentLike: (commentId: string) =>
    fetch(`/api/comments/${encodeURIComponent(commentId)}/like`, {
      method: "POST",
      headers: h(),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  deleteComment: (videoId: string, commentId: string) =>
    fetch(`/api/videos/${videoId}/comments?commentId=${encodeURIComponent(commentId)}`, {
      method: "DELETE",
      headers: h(),
    }).then((r) => r.json()),

  toggleFollow: (targetId: string) =>
    fetch("/api/follows/toggle", {
      method: "POST",
      headers: h(),
      body: JSON.stringify({ targetId }),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  uploadMedia: async (file: File | Blob, filename?: string): Promise<{ url: string; id: string; mimeType: string }> => {
    const mime = (file.type || (filename?.endsWith(".jpg") ? "image/jpeg" : filename?.endsWith(".png") ? "image/png" : "application/octet-stream")).split(";")[0]?.trim() || "application/octet-stream";
    const res = await fetch("/api/media/upload", {
      method: "POST",
      headers: {
        "x-user-id": getUserId(),
        "x-file-type": mime,
        "Content-Type": mime,
      },
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || "Upload failed");
    }
    return data;
  },

  uploadMediaWithProgress: async (
    file: File | Blob,
    filename: string | undefined,
    onProgress: (percent: number) => void,
  ): Promise<{ url: string; id: string; mimeType: string }> => {
    const CHUNK_SIZE = 1024 * 1024; // 1 MB safe chunks — never crashes Render Postgres
    const mime =
      (
        file.type ||
        (filename?.endsWith(".jpg") || filename?.endsWith(".jpeg")
          ? "image/jpeg"
          : filename?.endsWith(".png")
            ? "image/png"
            : filename?.endsWith(".webm")
              ? "video/webm"
              : "video/mp4")
      )
        .split(";")[0]
        ?.trim() || "application/octet-stream";

    const mediaId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const totalSize = file.size;
    const chunkCount = Math.max(1, Math.ceil(totalSize / CHUNK_SIZE));
    const userId = getUserId();

    const uploadSingleChunk = (chunkBlob: Blob, index: number): Promise<void> =>
      new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/media/chunk");
        xhr.setRequestHeader("x-user-id", userId);
        xhr.setRequestHeader("x-media-id", mediaId);
        xhr.setRequestHeader("x-chunk-index", String(index));
        xhr.setRequestHeader("x-file-type", mime);
        xhr.setRequestHeader("Content-Type", "application/octet-stream");
        xhr.timeout = 60_000;

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && totalSize > 0) {
            const loadedTotal = index * CHUNK_SIZE + e.loaded;
            onProgress(Math.min(99, Math.round((loadedTotal / totalSize) * 100)));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            let errMsg = `Upload failed (${xhr.status})`;
            try {
              const j = JSON.parse(xhr.responseText || "{}");
              if (j?.error) errMsg = j.error;
            } catch {
              // ignore
            }
            reject(new Error(errMsg));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.ontimeout = () => reject(new Error("Chunk upload timed out"));
        xhr.send(chunkBlob);
      });

    for (let i = 0; i < chunkCount; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, totalSize);
      const chunkBlob = file.slice(start, end);

      let lastErr: unknown;
      let ok = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await uploadSingleChunk(chunkBlob, i);
          ok = true;
          break;
        } catch (err) {
          lastErr = err;
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
          }
        }
      }
      if (!ok) {
        throw lastErr instanceof Error ? lastErr : new Error("Upload failed");
      }
      onProgress(Math.min(99, Math.round(((i + 1) / chunkCount) * 100)));
    }

    // Finalize metadata row with retry
    let completeData: { url?: string; id?: string; mimeType?: string; error?: string } = {};
    let lastCompleteErr: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("/api/media/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-user-id": userId },
          body: JSON.stringify({
            mediaId,
            mimeType: mime,
            chunkSize: CHUNK_SIZE,
            chunkCount,
            totalSize,
          }),
        });
        completeData = await res.json().catch(() => ({}));
        if (res.ok && completeData?.url) {
          onProgress(100);
          return {
            url: completeData.url,
            id: completeData.id || mediaId,
            mimeType: completeData.mimeType || mime,
          };
        }
        lastCompleteErr = new Error(completeData?.error || `Finalize failed (${res.status})`);
      } catch (err) {
        lastCompleteErr = err;
      }
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
    throw lastCompleteErr instanceof Error ? lastCompleteErr : new Error("Could not finish upload");
  },

  createVideo: async (data: CreateVideoPayload) => {
    const res = await fetch("/api/videos/create", {
      method: "POST",
      headers: h(),
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.error) {
      throw new Error(json?.error || "Failed to post");
    }
    return json;
  },

  upsertUser: (data: Record<string, unknown>) =>
    fetch("/api/users/upsert", {
      method: "POST",
      headers: h(),
      body: JSON.stringify(data),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  signInServer: async (email: string, password?: string) => {
    const res = await fetch("/api/users/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Sign in failed" }));
    return { status: res.status, ...data };
  },

  updateMe: async (fields: Record<string, unknown>) => {
    const res = await fetch("/api/users/me", {
      method: "PUT",
      headers: h(),
      body: JSON.stringify(fields),
    });
    const data = await res.json().catch(() => ({ error: "Failed to update profile" }));
    if (!res.ok) return { error: data?.error || "Failed to update profile" };
    return data;
  },

  getMe: () =>
    fetch("/api/users/me", { headers: h() })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),

  getUserByHandle: (handle: string) =>
    fetch(`/api/users/by-handle?handle=${encodeURIComponent(handle)}`, { headers: h() })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),

  getCreators: (q = "") => {
    const params = q ? `?q=${encodeURIComponent(q)}` : "";
    return fetch(`/api/users/creators${params}`, { headers: h() })
      .then((r) => r.json())
      .catch(() => []);
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await fetch("/api/users/password", {
      method: "POST",
      headers: h(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({ error: "Failed to change password" }));
    if (!res.ok) throw new Error(data?.error || "Failed to change password");
    return data;
  },

  deactivateAccount: async () => {
    const res = await fetch("/api/users/deactivate", { method: "POST", headers: h() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Failed to deactivate account");
    return data;
  },

  deleteAccount: async () => {
    const res = await fetch("/api/users/me", { method: "DELETE", headers: h() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Failed to delete account");
    return data;
  },

  getBlocks: () =>
    fetch("/api/users/blocks", { headers: h() })
      .then((r) => r.json())
      .catch(() => []),

  toggleBlock: (targetId: string, action?: "block" | "unblock") =>
    fetch("/api/users/blocks", {
      method: "POST",
      headers: h(),
      body: JSON.stringify({ targetId, action }),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  getNotifications: () =>
    fetch("/api/notifications", { headers: h() })
      .then((r) => r.json())
      .catch(() => []),

  getUnreadCount: () =>
    fetch("/api/notifications?countOnly=1", { headers: h() })
      .then((r) => r.json())
      .then((d) => (typeof d?.unread === "number" ? d.unread : 0))
      .catch(() => 0),

  clearNotifications: () =>
    fetch("/api/notifications", { method: "DELETE", headers: h() })
      .then((r) => r.json())
      .catch(() => ({})),

  // Messages / DM
  getThreads: () =>
    fetch("/api/messages/threads", { headers: h() })
      .then((r) => r.json())
      .catch(() => []),

  getMessages: (peerId: string) =>
    fetch(`/api/messages/${encodeURIComponent(peerId)}`, { headers: h() })
      .then((r) => r.json())
      .catch(() => ({ peer: null, messages: [] })),

  sendMessage: async (peerId: string, text: string) => {
    const res = await fetch(`/api/messages/${encodeURIComponent(peerId)}`, {
      method: "POST",
      headers: h(),
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => ({ error: "Failed to send" }));
    if (!res.ok) throw new Error(data?.error || "Failed to send message");
    return data;
  },

  // Algorithm & watch intent tracking
  getAlgorithm: () =>
    fetch("/api/algorithm", { headers: h() })
      .then((r) => r.json())
      .catch(() => null),

  updateAlgorithm: (payload: { moreTopics?: string[]; lessTopics?: string[]; reset?: boolean }) =>
    fetch("/api/algorithm", {
      method: "PUT",
      headers: h(),
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .catch(() => null),

  trackWatchEvent: (payload: {
    videoId: string;
    watchMs: number;
    durationMs: number;
    completed?: boolean;
    skipped?: boolean;
  }) =>
    fetch("/api/algorithm/event", {
      method: "POST",
      headers: h(),
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {}),
};
