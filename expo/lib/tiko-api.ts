import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

export const SESSION_KEY = "tiko_session";

export const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  "https://react-native-app-replica.onrender.com";

async function getUserId(): Promise<string> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return "";
    return (JSON.parse(raw) as { userId?: string }).userId || "";
  } catch {
    return "";
  }
}

async function headers(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const uid = await getUserId();
  return {
    "Content-Type": "application/json",
    "x-user-id": uid,
    "x-viewer-id": uid || "mobile_guest",
    ...extra,
  };
}

export type FeedVideo = {
  id: string;
  title: string;
  description: string;
  creator_id: string;
  video_url: string;
  thumbnail_url: string;
  category: string;
  media_type?: "video" | "image";
  visibility?: string;
  allow_comments?: boolean;
  view_count: number;
  like_count: number;
  save_count: number;
  comment_count: number;
  liked_by_user: number;
  saved_by_user: number;
  is_following?: number;
  creator_name: string;
  creator_handle: string;
  creator_avatar: string;
};

export type CommentItem = {
  id: string;
  video_id?: string;
  user_id?: string;
  parent_id?: string | null;
  text: string;
  user_name: string;
  user_handle: string;
  user_avatar: string;
  like_count?: number;
  liked_by_user?: number;
  created_at: string;
};

export function resolveMediaUrl(url: string | undefined): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file://")) {
    return url;
  }
  if (url.startsWith("/")) return `${API_BASE}${url}`;
  return url;
}

export const tikoApi = {
  initDb: () => fetch(`${API_BASE}/api/db/init`).then((r) => r.json()).catch(() => ({})),

  feed: async (opts: { category?: string; creatorId?: string; q?: string } = {}): Promise<FeedVideo[]> => {
    const uid = await getUserId();
    const params = new URLSearchParams({ userId: uid });
    if (opts.category) params.set("category", opts.category);
    if (opts.creatorId) params.set("creatorId", opts.creatorId);
    if (opts.q) params.set("q", opts.q);
    const res = await fetch(`${API_BASE}/api/videos/feed?${params}`, {
      headers: await headers(),
    });
    const rows = (await res.json().catch(() => [])) as FeedVideo[];
    if (!Array.isArray(rows)) return [];
    return rows.map((r) => ({
      ...r,
      video_url: resolveMediaUrl(r.video_url),
      thumbnail_url: resolveMediaUrl(r.thumbnail_url),
      creator_avatar: resolveMediaUrl(r.creator_avatar),
    }));
  },

  viewVideo: async (id: string) =>
    fetch(`${API_BASE}/api/videos/${encodeURIComponent(id)}/view`, {
      method: "POST",
      headers: await headers(),
    }).catch(() => {}),

  likeVideo: async (id: string) =>
    fetch(`${API_BASE}/api/videos/${encodeURIComponent(id)}/like`, {
      method: "POST",
      headers: await headers(),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  saveVideo: async (id: string) =>
    fetch(`${API_BASE}/api/videos/${encodeURIComponent(id)}/save`, {
      method: "POST",
      headers: await headers(),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  deleteVideo: async (id: string) =>
    fetch(`${API_BASE}/api/videos/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: await headers(),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  getComments: async (videoId: string): Promise<CommentItem[]> => {
    const res = await fetch(
      `${API_BASE}/api/videos/${encodeURIComponent(videoId)}/comments?_t=${Date.now()}`,
      {
        headers: await headers({ "Cache-Control": "no-cache" }),
      },
    );
    const data = await res.json().catch(() => []);
    return Array.isArray(data) ? data : [];
  },

  postComment: async (videoId: string, text: string, parentId?: string | null) => {
    const res = await fetch(`${API_BASE}/api/videos/${encodeURIComponent(videoId)}/comments`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify({ text, parentId: parentId || null }),
    });
    const data = await res.json().catch(() => ({ error: "Failed to post comment" }));
    if (!res.ok && !data?.error) {
      return { error: `Failed to post comment (${res.status})` };
    }
    return data;
  },

  toggleCommentLike: async (commentId: string) =>
    fetch(`${API_BASE}/api/comments/${encodeURIComponent(commentId)}/like`, {
      method: "POST",
      headers: await headers(),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  toggleFollow: async (targetId: string) =>
    fetch(`${API_BASE}/api/follows/toggle`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify({ targetId }),
    })
      .then((r) => r.json())
      .catch(() => ({})),

  getCreators: async (q = "") => {
    const qs = q ? `?q=${encodeURIComponent(q)}` : "";
    const res = await fetch(`${API_BASE}/api/users/creators${qs}`, {
      headers: await headers(),
    });
    const rows = await res.json().catch(() => []);
    return Array.isArray(rows) ? rows : [];
  },

  getUserByHandle: async (handle: string) => {
    const res = await fetch(
      `${API_BASE}/api/users/by-handle?handle=${encodeURIComponent(handle)}`,
      { headers: await headers() },
    );
    return res.ok ? res.json() : null;
  },

  getMe: async () => {
    const res = await fetch(`${API_BASE}/api/users/me`, { headers: await headers() });
    return res.ok ? res.json() : null;
  },

  updateMe: async (fields: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE}/api/users/me`, {
      method: "PUT",
      headers: await headers(),
      body: JSON.stringify(fields),
    });
    return res.json().catch(() => ({ error: "Update failed" }));
  },

  deleteMe: async () => {
    const res = await fetch(`${API_BASE}/api/users/me`, {
      method: "DELETE",
      headers: await headers(),
    });
    return res.json().catch(() => ({ error: "Delete failed" }));
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await fetch(`${API_BASE}/api/users/password`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return res.json().catch(() => ({ error: "Password update failed" }));
  },

  getBlocks: async () => {
    const res = await fetch(`${API_BASE}/api/users/blocks`, {
      headers: await headers(),
    });
    const rows = await res.json().catch(() => []);
    return Array.isArray(rows) ? rows : [];
  },

  toggleBlock: async (targetId: string, action: "block" | "unblock" = "unblock") => {
    const res = await fetch(`${API_BASE}/api/users/blocks`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify({ targetId, action }),
    });
    return res.json().catch(() => ({}));
  },

  upsertUser: async (data: Record<string, unknown>) => {
    const res = await fetch(`${API_BASE}/api/users/upsert`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify(data),
    });
    return res.json().catch(() => ({}));
  },

  signIn: async (email: string, password?: string) => {
    const res = await fetch(`${API_BASE}/api/users/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return res.json().catch(() => ({ ok: false, error: "Sign in failed" }));
  },

  getNotifications: async () => {
    const res = await fetch(`${API_BASE}/api/notifications?_t=${Date.now()}`, {
      headers: await headers({ "Cache-Control": "no-cache" }),
    });
    const data = await res.json().catch(() => []);
    return Array.isArray(data) ? data : [];
  },

  getUnreadCount: async (): Promise<number> => {
    const res = await fetch(`${API_BASE}/api/notifications?countOnly=1`, {
      headers: await headers(),
    });
    const d = (await res.json().catch(() => ({}))) as { unread?: number };
    return typeof d?.unread === "number" ? d.unread : 0;
  },

  getThreads: async () => {
    const res = await fetch(`${API_BASE}/api/messages/threads`, { headers: await headers() });
    const data = await res.json().catch(() => []);
    return Array.isArray(data) ? data : [];
  },

  getMessages: async (peerId: string) => {
    const res = await fetch(`${API_BASE}/api/messages/${encodeURIComponent(peerId)}`, {
      headers: await headers(),
    });
    return res.json().catch(() => ({ peer: null, messages: [] }));
  },

  sendMessage: async (peerId: string, text: string) => {
    const res = await fetch(`${API_BASE}/api/messages/${encodeURIComponent(peerId)}`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify({ text }),
    });
    return res.json().catch(() => ({ error: "Send failed" }));
  },

  getAlgorithm: async () => {
    const res = await fetch(`${API_BASE}/api/algorithm`, { headers: await headers() });
    return res.json().catch(() => null);
  },

  updateAlgorithm: async (payload: { moreTopics?: string[]; lessTopics?: string[]; reset?: boolean }) => {
    const res = await fetch(`${API_BASE}/api/algorithm`, {
      method: "PUT",
      headers: await headers(),
      body: JSON.stringify(payload),
    });
    return res.json().catch(() => null);
  },

  trackWatchEvent: async (payload: {
    videoId: string;
    watchMs: number;
    durationMs: number;
    completed?: boolean;
    skipped?: boolean;
  }) =>
    fetch(`${API_BASE}/api/algorithm/event`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify(payload),
    }).catch(() => {}),

  /** Chunked native upload from local file:// URI using 1 MB chunks + automatic retries. */
  uploadLocalMedia: async (
    uri: string,
    mimeType: string,
    onProgress: (percent: number) => void,
  ): Promise<{ url: string; id: string }> => {
    const uid = await getUserId();
    const mediaId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const fileRes = await fetch(uri);
    const blob = await fileRes.blob();
    const CHUNK_SIZE = 1024 * 1024;
    const totalSize = blob.size;
    const chunkCount = Math.max(1, Math.ceil(totalSize / CHUNK_SIZE));

    for (let i = 0; i < chunkCount; i++) {
      const slice = blob.slice(i * CHUNK_SIZE, Math.min((i + 1) * CHUNK_SIZE, totalSize));
      let lastErr: unknown;
      let ok = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await fetch(`${API_BASE}/api/media/chunk`, {
            method: "POST",
            headers: {
              "x-user-id": uid,
              "x-media-id": mediaId,
              "x-chunk-index": String(i),
              "x-file-type": mimeType,
              "Content-Type": "application/octet-stream",
            },
            body: slice,
          });
          if (res.ok) {
            ok = true;
            break;
          }
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          lastErr = new Error(errJson?.error || `Chunk failed (${res.status})`);
        } catch (err) {
          lastErr = err;
        }
        if (attempt < 2) await new Promise((r) => setTimeout(() => r(undefined), 600 * (attempt + 1)));
      }
      if (!ok) throw lastErr instanceof Error ? lastErr : new Error("Upload failed");
      onProgress(Math.min(95, Math.round(((i + 1) / chunkCount) * 95)));
    }

    const doneRes = await fetch(`${API_BASE}/api/media/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": uid },
      body: JSON.stringify({
        mediaId,
        mimeType,
        chunkSize: CHUNK_SIZE,
        chunkCount,
        totalSize,
      }),
    });
    const data = (await doneRes.json().catch(() => ({}))) as { url?: string; id?: string; error?: string };
    if (!doneRes.ok || !data?.url) {
      throw new Error(data?.error || "Could not finalize upload");
    }
    onProgress(100);
    return { url: data.url, id: data.id || mediaId };
  },

  createVideo: async (payload: {
    title: string;
    description: string;
    videoUrl: string;
    thumbnailUrl: string;
    category: string;
    mediaType: "video" | "image";
    visibility: "everyone" | "friends";
    allowComments: boolean;
    highQuality?: boolean;
    allowReuse?: boolean;
    allowVisualSearch?: boolean;
    allowDownloads?: boolean;
    audienceControl?: boolean;
    targetedCountries?: string[];
  }) => {
    const res = await fetch(`${API_BASE}/api/videos/create`, {
      method: "POST",
      headers: await headers(),
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.error) throw new Error(data?.error || "Failed to publish post");
    return data;
  },
};
