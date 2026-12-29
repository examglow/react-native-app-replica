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

  postComment: async (id: string, text: string) => {
    const res = await fetch(`/api/videos/${id}/comments`, {
      method: "POST",
      headers: h(),
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => ({ error: "Failed to post comment" }));
    if (!res.ok) return { error: data?.error || "Failed to post comment" };
    return data;
  },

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
    const formData = new FormData();
    formData.append("file", file, filename || (file instanceof File ? file.name : "upload.bin"));
    const res = await fetch("/api/media/upload", {
      method: "POST",
      headers: { "x-user-id": getUserId() },
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || "Upload failed");
    }
    return data;
  },

  uploadMediaWithProgress: (
    file: File | Blob,
    filename: string | undefined,
    onProgress: (percent: number) => void,
  ): Promise<{ url: string; id: string; mimeType: string }> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/media/upload");
      xhr.setRequestHeader("x-user-id", getUserId());

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && e.total > 0) {
          onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
        }
      };

      xhr.onload = () => {
        let data: { url?: string; id?: string; mimeType?: string; error?: string } = {};
        try {
          data = JSON.parse(xhr.responseText || "{}");
        } catch {
          // ignore
        }
        if (xhr.status >= 200 && xhr.status < 300 && data?.url) {
          onProgress(100);
          resolve({
            url: data.url,
            id: data.id || "",
            mimeType: data.mimeType || "",
          });
        } else {
          reject(new Error(data?.error || `Upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.ontimeout = () => reject(new Error("Upload timed out"));
      xhr.timeout = 5 * 60 * 1000;

      const formData = new FormData();
      formData.append(
        "file",
        file,
        filename || (file instanceof File ? file.name : "upload.bin"),
      );
      xhr.send(formData);
    });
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
};
