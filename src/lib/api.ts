export const SESSION_KEY = "tiko_session";

function getUserId(): string {
  try {
    if (typeof window === "undefined") return "";
    const s = localStorage.getItem(SESSION_KEY);
    return s ? (JSON.parse(s) as { userId: string }).userId : "";
  } catch { return ""; }
}

function h(extra: Record<string, string> = {}): Record<string, string> {
  return { "Content-Type": "application/json", "x-user-id": getUserId(), ...extra };
}

export const api = {
  initDb: () => fetch("/api/db/init").then(r => r.json()).catch(() => ({})),

  feed: (opts: { category?: string; creatorId?: string } = {}) => {
    const uid = getUserId();
    const params = new URLSearchParams({ userId: uid });
    if (opts.category) params.set("category", opts.category);
    if (opts.creatorId) params.set("creatorId", opts.creatorId);
    return fetch(`/api/videos/feed?${params}`).then(r => r.json()).catch(() => []);
  },

  viewVideo: (id: string) =>
    fetch(`/api/videos/${id}/view`, { method: "POST", headers: h() }).catch(() => {}),

  likeVideo: (id: string) =>
    fetch(`/api/videos/${id}/like`, { method: "POST", headers: h() }).then(r => r.json()).catch(() => ({})),

  saveVideo: (id: string) =>
    fetch(`/api/videos/${id}/save`, { method: "POST", headers: h() }).then(r => r.json()).catch(() => ({})),

  getComments: (id: string) =>
    fetch(`/api/videos/${id}/comments`, { headers: h() }).then(r => r.json()).catch(() => []),

  postComment: (id: string, text: string) =>
    fetch(`/api/videos/${id}/comments`, {
      method: "POST", headers: h(), body: JSON.stringify({ text }),
    }).then(r => r.json()),

  toggleFollow: (targetId: string) =>
    fetch("/api/follows/toggle", {
      method: "POST", headers: h(), body: JSON.stringify({ targetId }),
    }).then(r => r.json()).catch(() => ({})),

  upsertUser: (data: Record<string, unknown>) =>
    fetch("/api/users/upsert", {
      method: "POST", headers: h(), body: JSON.stringify(data),
    }).then(r => r.json()).catch(() => ({})),

  updateMe: (fields: Record<string, unknown>) =>
    fetch("/api/users/me", {
      method: "PUT", headers: h(), body: JSON.stringify(fields),
    }).then(r => r.json()).catch(() => ({})),

  getMe: () =>
    fetch("/api/users/me", { headers: h() }).then(r => r.json()).catch(() => null),

  getNotifications: () =>
    fetch("/api/notifications", { headers: h() }).then(r => r.json()).catch(() => []),

  createVideo: (data: { title: string; description: string; videoUrl: string; thumbnailUrl: string; category: string }) =>
    fetch("/api/videos/create", {
      method: "POST", headers: h(), body: JSON.stringify(data),
    }).then(r => r.json()),
};
