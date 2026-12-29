import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  ChevronRight,
  ChevronUp,
  Ellipsis,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BottomNav, FeedSkeleton } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { readPreferences } from "@/lib/preferences";
import { useUpload, type UploadJob } from "@/lib/upload";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { v?: string; algo?: string } => ({
    ...(typeof search["v"] === "string" ? { v: search["v"] } : {}),
    ...(typeof search["algo"] === "string" ? { algo: search["algo"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Tiko — Watch AI Videos" },
      { property: "og:title", content: "Tiko — Watch AI Videos" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Home,
});

type FeedVideo = {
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

type Comment = {
  id: string;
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

type AlgorithmState = {
  moreTopics: string[];
  lessTopics: string[];
  inferredTopics: string[];
  suggestions: string[];
  summary: string;
  watchedCount: number;
};

type CreatorSearch = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
};

const fmtCount = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(1)}K`
      : String(n);

const PLACEHOLDER_TITLES = new Set(["untitled", "untitled video", "photo post"]);

function cleanPostText(value?: string | null): string {
  const s = (value ?? "").trim();
  if (!s || PLACEHOLDER_TITLES.has(s.toLowerCase())) return "";
  return s;
}

function getPostCaption(video: Pick<FeedVideo, "title" | "description">): string {
  const title = cleanPostText(video.title);
  const desc = cleanPostText(video.description);
  if (desc) return desc;
  return title;
}

function timeAgo(ts: string) {
  const d = Date.now() - new Date(ts).getTime();
  const s = Math.max(0, Math.floor(d / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

// ── Top-left 80% Slide-down "Your algorithm" Panel (matches reference UI) ────
function AlgorithmPanel({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const [data, setData] = useState<AlgorithmState>({
    moreTopics: [],
    lessTopics: [],
    inferredTopics: [],
    suggestions: ["Art", "Music", "Science", "Gaming", "Tech", "Animals", "Space", "Comedy"],
    summary: "Tell Tiko what you want to see more of.",
    watchedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [addingMode, setAddingMode] = useState<"more" | "less" | null>(null);
  const [topicInput, setTopicInput] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    api
      .getAlgorithm()
      .then((res: AlgorithmState | null) => {
        if (res && Array.isArray(res.moreTopics)) setData(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const persist = async (nextMore: string[], nextLess: string[]) => {
    setData((prev) => ({ ...prev, moreTopics: nextMore, lessTopics: nextLess }));
    const res = await api.updateAlgorithm({ moreTopics: nextMore, lessTopics: nextLess });
    if (res && Array.isArray(res.moreTopics)) setData(res);
    onSaved();
  };

  const addMore = (topic: string) => {
    const clean = topic.trim();
    if (!clean) return;
    if (data.moreTopics.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    const nextMore = [...data.moreTopics, clean];
    const nextLess = data.lessTopics.filter((t) => t.toLowerCase() !== clean.toLowerCase());
    void persist(nextMore, nextLess);
  };

  const removeMore = (topic: string) => {
    void persist(
      data.moreTopics.filter((t) => t !== topic),
      data.lessTopics,
    );
  };

  const addLess = (topic: string) => {
    const clean = topic.trim();
    if (!clean) return;
    if (data.lessTopics.some((t) => t.toLowerCase() === clean.toLowerCase())) return;
    const nextLess = [...data.lessTopics, clean];
    const nextMore = data.moreTopics.filter((t) => t.toLowerCase() !== clean.toLowerCase());
    void persist(nextMore, nextLess);
  };

  const removeLess = (topic: string) => {
    void persist(
      data.moreTopics,
      data.lessTopics.filter((t) => t !== topic),
    );
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = topicInput.trim();
    if (!val) return;
    if (addingMode === "more") addMore(val);
    if (addingMode === "less") addLess(val);
    setTopicInput("");
    setAddingMode(null);
  };

  const handleReset = async () => {
    setMenuOpen(false);
    const res = await api.updateAlgorithm({ reset: true });
    if (res) setData(res);
    onSaved();
    toast("Algorithm reset");
  };

  const handleShare = async () => {
    const text = `My Tiko algorithm: ${data.summary}`;
    try {
      if (navigator.share) await navigator.share({ title: "Your algorithm", text });
      else {
        await navigator.clipboard.writeText(text);
        toast("Copied summary");
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="Your algorithm"
    >
      {/* Top 80% dotted dark slide-down panel */}
      <div
        className="tiko-slide-down tiko-dotted-bg relative flex w-full max-w-[430px] flex-col overflow-hidden rounded-b-3xl border-b border-white/10 shadow-2xl"
        style={{ height: "80%" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex shrink-0 items-center justify-between px-4 pb-3"
          style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top, 0px))" }}
        >
          <button
            type="button"
            aria-label="Close algorithm"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <ChevronUp className="size-6" />
          </button>
          <h2 className="text-[17px] font-semibold tracking-tight text-white">Your algorithm</h2>
          <div className="flex items-center gap-1">
            <div className="relative">
              <button
                type="button"
                aria-label="Algorithm options"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex size-9 items-center justify-center rounded-full text-white hover:bg-white/10"
              >
                <Ellipsis className="size-5" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-10 z-20 w-44 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-xl">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full px-4 py-3 text-left text-[13px] text-red-400 hover:bg-zinc-900"
                  >
                    Reset algorithm
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Share algorithm"
              onClick={handleShare}
              className="flex size-9 items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              <Send className="size-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6">
          <h3 className="text-[28px] leading-[1.18] font-bold tracking-tight text-white">
            {loading ? "Studying your vibe…" : data.summary}
          </h3>

          {/* See more of */}
          <div className="mt-8">
            <p className="text-[15px] font-semibold text-white">What you want to see more of</p>
            <p className="mt-0.5 flex items-center gap-1 text-[12px] text-zinc-400">
              <span>
                Based on your activity ({data.watchedCount} watched), summarised by Tiko
              </span>
              <ChevronRight className="size-3.5" />
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {data.moreTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => removeMore(topic)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800 px-3.5 py-2 text-[13px] font-medium text-white"
                >
                  <span>{topic}</span>
                  <X className="size-3 text-zinc-400" />
                </button>
              ))}
              {data.suggestions.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => addMore(topic)}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-transparent px-3.5 py-2 text-[13px] font-medium text-zinc-100 hover:bg-zinc-900"
                >
                  <Plus className="size-3.5 text-zinc-300" />
                  <span>{topic}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setAddingMode("more"); setTopicInput(""); }}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-transparent px-3.5 py-2 text-[13px] font-medium text-zinc-100 hover:bg-zinc-900"
              >
                <Plus className="size-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* See less of */}
          <div className="mt-9">
            <p className="text-[15px] font-semibold text-white">What you want to see less of</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.lessTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => removeLess(topic)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-950/70 border border-red-800/60 px-3.5 py-2 text-[13px] font-medium text-red-100"
                >
                  <span>{topic}</span>
                  <X className="size-3 text-red-300" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setAddingMode("less"); setTopicInput(""); }}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-transparent px-3.5 py-2 text-[13px] font-medium text-zinc-100 hover:bg-zinc-900"
              >
                <Plus className="size-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Inline topic input when + Add is tapped */}
          {addingMode && (
            <form onSubmit={handleAddSubmit} className="mt-6 flex items-center gap-2">
              <input
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                autoFocus
                placeholder={
                  addingMode === "more" ? "Topic to see more of…" : "Topic to see less of…"
                }
                className="min-w-0 flex-1 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-[14px] text-white outline-none placeholder:text-zinc-500"
              />
              <button
                type="submit"
                className="rounded-full bg-white px-4 py-2.5 text-[13px] font-semibold text-black"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAddingMode(null)}
                className="p-2 text-zinc-400"
              >
                <X className="size-4" />
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom 20% tap-to-close */}
      <button
        type="button"
        aria-label="Close algorithm"
        onClick={onClose}
        className="w-full shrink-0 bg-black/40 backdrop-blur-[2px]"
        style={{ height: "20%", maxWidth: 430 }}
      />
    </div>
  );
}

// ── Top-right Search Overlay (live search for Accounts + Videos) ─────────────
function HomeSearchOverlay({
  onClose,
  onPickVideo,
}: {
  onClose: () => void;
  onPickVideo: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [creators, setCreators] = useState<CreatorSearch[]>([]);
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    const timer = setTimeout(() => {
      setLoading(true);
      Promise.all([
        api.getCreators(trimmed),
        api.feed({ q: trimmed }),
      ])
        .then(([c, v]) => {
          if (!active) return;
          setCreators(Array.isArray(c) ? c : []);
          setVideos(Array.isArray(v) ? v : []);
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col bg-black/98 backdrop-blur-xl">
      <div
        className="flex shrink-0 items-center gap-2 border-b border-zinc-800 px-4 pb-3"
        style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top, 0px))" }}
      >
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5">
          <Search className="size-4 shrink-0 text-zinc-400" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos or accounts…"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="text-zinc-500">
              <X className="size-4" />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={onClose}
          className="px-2 py-2 text-[14px] font-medium text-zinc-300"
        >
          Cancel
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 pb-10">
        {loading ? (
          <p className="py-10 text-center text-[13px] text-zinc-500">Searching…</p>
        ) : (
          <>
            {creators.length > 0 && (
              <section className="mb-6">
                <h3 className="mb-3 text-[13px] font-semibold text-zinc-400">Accounts</h3>
                <div className="space-y-3">
                  {creators.slice(0, 8).map((c) => (
                    <Link
                      key={c.id}
                      to="/profile/$handle"
                      params={{ handle: c.handle }}
                      onClick={onClose}
                      className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-zinc-900"
                    >
                      {c.avatar ? (
                        <img src={c.avatar} alt="" className="size-11 rounded-full object-cover" />
                      ) : (
                        <span className="flex size-11 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                          {(c.name || c.handle || "?").charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-white">
                          {c.name || c.handle}
                        </p>
                        <p className="truncate text-[12px] text-zinc-500">@{c.handle}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="mb-3 text-[13px] font-semibold text-zinc-400">Videos</h3>
              {videos.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-zinc-500">No matching videos.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {videos.slice(0, 20).map((v) => {
                    const cap = getPostCaption(v);
                    const validThumb =
                      v.thumbnail_url &&
                      !v.thumbnail_url.startsWith("blob:") &&
                      !v.thumbnail_url.endsWith(".mp4") &&
                      !v.thumbnail_url.endsWith(".webm");
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          onPickVideo(v.id);
                          onClose();
                        }}
                        className="text-left"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-950">
                          {validThumb ? (
                            <img src={v.thumbnail_url} alt="" className="size-full object-contain" />
                          ) : v.media_type === "image" ? (
                            <img src={v.video_url} alt="" className="size-full object-contain" />
                          ) : (
                            <video
                              src={`${v.video_url}#t=0.1`}
                              muted
                              playsInline
                              preload="metadata"
                              className="size-full object-contain"
                            />
                          )}
                          {v.media_type !== "image" && (
                            <Play className="pointer-events-none absolute top-2 right-2 size-3.5 fill-white/80 text-white/80" />
                          )}
                        </div>
                        {cap ? (
                          <p className="mt-1.5 truncate text-[12px] font-medium text-white">{cap}</p>
                        ) : null}
                        <p className="mt-0.5 truncate text-[11px] text-zinc-500">@{v.creator_handle}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

// ── Comments slide-up panel (bottom 80%, top 20% reveals docked video) ───────
function CommentsPanel({
  videoId,
  videoCreatorId,
  allowComments,
  initialCount,
  onClose,
  onCountChange,
}: {
  videoId: string;
  videoCreatorId: string;
  allowComments: boolean;
  initialCount: number;
  onClose: () => void;
  onCountChange: (count: number) => void;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{ parentId: string; handle: string } | null>(null);
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getComments(videoId)
      .then((data: Comment[]) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setComments(list);
        onCountChange(list.length);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [videoId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const startReply = (parentId: string, handle: string) => {
    if (!auth.user) {
      void navigate({ to: "/signin" });
      return;
    }
    setReplyingTo({ parentId, handle });
    setExpandedThreads((prev) => ({ ...prev, [parentId]: true }));
    setTimeout(() => inputRef.current?.focus(), 40);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.user) {
      void navigate({ to: "/signin" });
      return;
    }
    const clean = text.trim();
    if (!clean || posting) return;

    const parentId = replyingTo?.parentId ?? null;
    setPosting(true);
    const res = await api.postComment(videoId, clean, parentId);
    setPosting(false);

    if (res?.id) {
      const added: Comment = {
        ...res,
        parent_id: parentId,
        user_id: auth.user!.userId,
        user_name: res.user_name || auth.user!.name || "You",
        user_handle: res.user_handle || auth.user!.handle || "you",
        user_avatar: res.user_avatar || auth.user!.avatar || "",
        like_count: 0,
        liked_by_user: 0,
      };
      setComments((prev) => {
        const next = [...prev, added];
        onCountChange(next.length);
        return next;
      });
      if (parentId) {
        setExpandedThreads((prev) => ({ ...prev, [parentId]: true }));
      }
      setText("");
      setReplyingTo(null);
    } else {
      toast.error(res?.error || "Could not post comment");
    }
  };

  const handleDelete = async (commentId: string) => {
    const res = await api.deleteComment(videoId, commentId);
    if (res?.ok) {
      setComments((prev) => {
        const next = prev.filter((c) => c.id !== commentId && c.parent_id !== commentId);
        onCountChange(next.length);
        return next;
      });
    } else {
      toast.error(res?.error || "Could not delete comment");
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!auth.user) {
      void navigate({ to: "/signin" });
      return;
    }
    // Optimistic update
    setComments((prev) =>
      prev.map((c) => {
        if (c.id !== commentId) return c;
        const wasLiked = c.liked_by_user === 1;
        return {
          ...c,
          liked_by_user: wasLiked ? 0 : 1,
          like_count: Math.max(0, (c.like_count ?? 0) + (wasLiked ? -1 : 1)),
        };
      }),
    );
    const res = await api.toggleCommentLike(commentId);
    if (typeof res?.count === "number") {
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, liked_by_user: res.liked ? 1 : 0, like_count: res.count }
            : c,
        ),
      );
    }
  };

  const topLevel = comments.filter((c) => !c.parent_id);
  const repliesByParent = new Map<string, Comment[]>();
  for (const c of comments) {
    if (!c.parent_id) continue;
    const list = repliesByParent.get(c.parent_id) ?? [];
    list.push(c);
    repliesByParent.set(c.parent_id, list);
  }

  const displayCount = loading ? initialCount : comments.length;

  const renderCommentRow = (c: Comment, rootParentId: string, isReply = false) => {
    const handle = c.user_handle || "user";
    const liked = c.liked_by_user === 1;
    const likeCnt = c.like_count ?? 0;
    const canDelete =
      auth.user &&
      (auth.user.userId === c.user_id || auth.user.userId === videoCreatorId);

    return (
      <div key={c.id} className="flex items-start gap-2.5">
        <Link
          to="/profile/$handle"
          params={{ handle }}
          onClick={onClose}
          className="shrink-0"
        >
          {c.user_avatar ? (
            <img
              src={c.user_avatar}
              alt=""
              className={cn("rounded-full object-cover", isReply ? "size-7" : "size-9")}
            />
          ) : (
            <span
              className={cn(
                "flex items-center justify-center rounded-full bg-zinc-800 font-semibold text-white",
                isReply ? "size-7 text-[10px]" : "size-9 text-[12px]",
              )}
            >
              {(c.user_name || handle).charAt(0).toUpperCase()}
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <Link
              to="/profile/$handle"
              params={{ handle }}
              onClick={onClose}
              className="text-[13px] font-semibold text-white hover:underline"
            >
              @{handle}
            </Link>
            <span className="text-[11px] text-zinc-500">{timeAgo(c.created_at)}</span>
          </div>
          <p className="mt-0.5 break-words text-[14px] leading-snug text-zinc-200">{c.text}</p>
          <div className="mt-1 flex items-center gap-4">
            <button
              type="button"
              onClick={() => startReply(rootParentId, handle)}
              className="text-[12px] font-medium text-zinc-400 hover:text-white"
            >
              Reply
            </button>
            {canDelete && (
              <button
                type="button"
                aria-label="Delete comment"
                onClick={() => handleDelete(c.id)}
                className="text-[12px] text-zinc-500 hover:text-red-400"
              >
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Right-side Like button + count */}
        <button
          type="button"
          aria-label={liked ? "Unlike comment" : "Like comment"}
          onClick={() => handleLikeComment(c.id)}
          className="flex shrink-0 flex-col items-center gap-0.5 pt-1 pl-1"
        >
          <Heart
            className={cn(
              "size-4 transition-colors",
              liked ? "fill-red-500 text-red-500" : "text-zinc-500 hover:text-zinc-300",
            )}
          />
          {likeCnt > 0 && (
            <span className={cn("text-[10px]", liked ? "text-red-400" : "text-zinc-500")}>
              {fmtCount(likeCnt)}
            </span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Comments"
    >
      {/* Top 20% — tap docked video area to close */}
      <button
        type="button"
        aria-label="Close comments"
        onClick={onClose}
        className="w-full shrink-0 bg-transparent"
        style={{ height: "20%", maxWidth: 430 }}
      />

      {/* Bottom 80% — slide-up sheet */}
      <div
        className="tiko-slide-up flex w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl border-t border-zinc-800 bg-zinc-950 shadow-2xl"
        style={{ height: "80%" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center pt-2.5 pb-1">
          <div className="h-1 w-10 rounded-full bg-zinc-700" />
        </div>

        <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-5 py-2.5">
          <span className="text-[15px] font-semibold text-white">
            {displayCount} {displayCount === 1 ? "Comment" : "Comments"}
          </span>
          <button
            type="button"
            aria-label="Close comments"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-3">
          {!allowComments ? (
            <p className="pt-10 text-center text-[14px] text-zinc-500">
              Comments are turned off for this post.
            </p>
          ) : loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <div className="size-9 shrink-0 animate-pulse rounded-full bg-zinc-800" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 animate-pulse rounded bg-zinc-800" />
                    <div className="h-3 w-48 animate-pulse rounded bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : topLevel.length === 0 ? (
            <p className="pt-10 text-center text-[14px] text-zinc-500">
              Be the first to comment
            </p>
          ) : (
            topLevel.map((c) => {
              const replies = repliesByParent.get(c.id) ?? [];
              const expanded = Boolean(expandedThreads[c.id]) || replies.length <= 2;
              return (
                <div key={c.id} className="space-y-2.5">
                  {renderCommentRow(c, c.id, false)}
                  {replies.length > 0 && (
                    <div className="ml-11 space-y-3 border-l border-zinc-800 pl-3">
                      {expanded ? (
                        <>
                          {replies.map((r) => renderCommentRow(r, c.id, true))}
                          {replies.length > 2 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedThreads((prev) => ({ ...prev, [c.id]: false }))
                              }
                              className="text-[12px] font-medium text-zinc-500 hover:text-zinc-300"
                            >
                              Hide replies
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedThreads((prev) => ({ ...prev, [c.id]: true }))
                          }
                          className="text-[12px] font-medium text-zinc-400 hover:text-white"
                        >
                          ── View {replies.length} {replies.length === 1 ? "reply" : "replies"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {allowComments && (
          <div
            className="shrink-0 border-t border-zinc-800 bg-zinc-950"
            style={{ paddingBottom: "calc(0.9rem + env(safe-area-inset-bottom, 0px))" }}
          >
            {replyingTo && (
              <div className="flex items-center justify-between bg-zinc-900 px-4 py-1.5 text-[12px] text-zinc-300">
                <span>
                  Replying to <b className="text-white">@{replyingTo.handle}</b>
                </span>
                <button
                  type="button"
                  aria-label="Cancel reply"
                  onClick={() => setReplyingTo(null)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
            <form onSubmit={submit} className="flex items-center gap-3 px-4 pt-3">
              {auth.user?.avatar ? (
                <img src={auth.user.avatar} alt="" className="size-9 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[12px] font-semibold text-white">
                  {(auth.user?.name || auth.user?.handle || "?").charAt(0).toUpperCase()}
                </span>
              )}
              <input
                ref={inputRef}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  replyingTo
                    ? `Reply to @${replyingTo.handle}…`
                    : auth.user
                      ? "Add a comment..."
                      : "Sign in to comment..."
                }
                className="min-w-0 flex-1 rounded-full bg-zinc-800 px-4 py-2.5 text-[14px] text-white outline-none placeholder:text-zinc-500 focus:ring-1 focus:ring-zinc-600"
              />
              <button
                type="submit"
                disabled={!text.trim() || posting}
                aria-label="Send comment"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-600 text-white transition-opacity disabled:bg-zinc-800 disabled:text-zinc-600"
              >
                <Send className="size-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Video / Image card ───────────────────────────────────────────────────────
function VideoCard({
  video,
  active,
  soundUnlocked,
  autoplay,
  showDescriptions,
  hideLikeCounts,
  commentsOpen,
  onSetCommentsOpen,
  onUnlockSound,
  onDeleted,
  viewedIds,
}: {
  video: FeedVideo;
  active: boolean;
  soundUnlocked: boolean;
  autoplay: boolean;
  showDescriptions: boolean;
  hideLikeCounts: boolean;
  commentsOpen: boolean;
  onSetCommentsOpen: (open: boolean) => void;
  onUnlockSound: () => void;
  onDeleted: (id: string) => void;
  viewedIds: React.MutableRefObject<Set<string>>;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const iconTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchStartRef = useRef<number | null>(null);

  const isImage = video.media_type === "image";
  const isOwnVideo = Boolean(auth.user && auth.user.userId === video.creator_id);
  const creatorHandle = video.creator_handle || video.creator_id;
  const captionText = getPostCaption(video);

  const [liked, setLiked] = useState(video.liked_by_user === 1);
  const [saved, setSaved] = useState(video.saved_by_user === 1);
  const [likeCount, setLikeCount] = useState(video.like_count);
  const [following, setFollowing] = useState(video.is_following === 1);
  const [showIcon, setShowIcon] = useState<"play" | "pause" | false>(false);
  const [mediaError, setMediaError] = useState(false);

  // Track real watch time & intent for the recommendation algorithm
  useEffect(() => {
    if (active) {
      watchStartRef.current = Date.now();
    } else if (watchStartRef.current) {
      const watchMs = Date.now() - watchStartRef.current;
      watchStartRef.current = null;
      const el = videoRef.current;
      const durationMs = el && Number.isFinite(el.duration) ? el.duration * 1000 : 0;
      if (auth.user && watchMs >= 400) {
        api.trackWatchEvent({
          videoId: video.id,
          watchMs,
          durationMs,
          completed: durationMs > 0 ? watchMs >= durationMs * 0.75 : watchMs >= 10_000,
          skipped: watchMs < 2000,
        });
      }
    }
  }, [active, video.id, auth.user?.userId]);

  // Always play with speaker ON; fall back silently to muted if browser blocks autoplay,
  // then immediately unmute on the first gesture OR when buffered data arrives.
  useEffect(() => {
    if (isImage) return;
    const el = videoRef.current;
    if (!el) return;

    const attemptPlay = async () => {
      if (!active || document.hidden) {
        el.pause();
        el.muted = true;
        return;
      }
      if (!autoplay) return;
      el.volume = 1;
      el.muted = false;
      try {
        await el.play();
        onUnlockSound();
      } catch {
        // Browser blocked unmuted autoplay — start muted so video still plays smoothly
        el.muted = true;
        try {
          await el.play();
        } catch {
          // Wait for canplay / user tap
        }
      }
    };

    void attemptPlay();

    const onReady = () => {
      if (active && el.paused) void attemptPlay();
    };
    const onVisibility = () => {
      void attemptPlay();
    };
    const onPageShow = () => {
      void attemptPlay();
    };
    const onGestureUnlock = () => {
      if (!active) return;
      el.volume = 1;
      el.muted = false;
      if (el.paused) {
        el.play().then(() => onUnlockSound()).catch(() => {});
      } else {
        onUnlockSound();
      }
    };

    el.addEventListener("canplay", onReady);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("pointerdown", onGestureUnlock, { passive: true, capture: true });
    window.addEventListener("touchstart", onGestureUnlock, { passive: true, capture: true });
    return () => {
      el.removeEventListener("canplay", onReady);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pointerdown", onGestureUnlock, { capture: true });
      window.removeEventListener("touchstart", onGestureUnlock, { capture: true });
    };
  }, [active, autoplay, isImage]);

  useEffect(() => {
    if (!soundUnlocked || isImage || !active) return;
    const el = videoRef.current;
    if (!el) return;
    el.volume = 1;
    el.muted = false;
    if (el.paused && autoplay && !document.hidden) {
      el.play().catch(() => {});
    }
  }, [soundUnlocked, active, autoplay, isImage]);

  // Count unique view ONCE per account/viewer per video (stored on backend, not shown at bottom left)
  useEffect(() => {
    if (!active || viewedIds.current.has(video.id)) return;
    viewedIds.current.add(video.id);
    api.viewVideo(video.id);
  }, [active, video.id, viewedIds]);

  const flashIcon = (type: "play" | "pause") => {
    setShowIcon(type);
    if (iconTimer.current) clearTimeout(iconTimer.current);
    iconTimer.current = setTimeout(() => setShowIcon(false), 650);
  };

  const handleVideoTap = () => {
    if (isImage) return;
    const el = videoRef.current;
    if (!el) return;
    if (el.muted) {
      el.muted = false;
      el.volume = 1;
      onUnlockSound();
      if (!el.paused) return;
    }
    if (el.paused) {
      el.muted = false;
      el.volume = 1;
      el.play()
        .then(() => onUnlockSound())
        .catch(() => {
          el.muted = true;
          el.play().catch(() => {});
        });
      flashIcon("play");
    } else {
      el.pause();
      flashIcon("pause");
    }
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.user) {
      void navigate({ to: "/signin" });
      return;
    }
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount((c) => c + (prevLiked ? -1 : 1));
    const res = await api.likeVideo(video.id);
    if (typeof res?.count === "number") {
      setLiked(Boolean(res.liked));
      setLikeCount(res.count);
    } else if (res?.error) {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.user) {
      void navigate({ to: "/signin" });
      return;
    }
    const prev = saved;
    setSaved(!prev);
    const res = await api.saveVideo(video.id);
    if (typeof res?.saved === "boolean") {
      setSaved(res.saved);
      toast(res.saved ? "Saved" : "Removed");
    } else {
      setSaved(prev);
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.user) {
      void navigate({ to: "/signin" });
      return;
    }
    if (auth.user.userId === video.creator_id) return;
    const res = await api.toggleFollow(video.creator_id);
    if (typeof res?.following === "boolean") {
      setFollowing(res.following);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/?v=${encodeURIComponent(video.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: captionText || "Tiko", url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      } catch {
        // ignore
      }
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this post permanently?")) return;
    try {
      await api.deleteVideo(video.id);
      toast("Post deleted");
      onDeleted(video.id);
    } catch {
      toast.error("Failed to delete post");
    }
  };

  const validPoster =
    video.thumbnail_url &&
    !video.thumbnail_url.startsWith("blob:") &&
    !video.thumbnail_url.endsWith(".mp4") &&
    !video.thumbnail_url.endsWith(".webm")
      ? video.thumbnail_url
      : undefined;

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {/* Media container — shrinks cleanly to top 20% while comments sheet is open */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 flex items-center justify-center bg-black transition-all duration-300 ease-out",
          commentsOpen ? "z-40 h-[20%]" : "h-full",
        )}
      >
        {mediaError ? (
          <div className="flex flex-col items-center gap-2 px-6 text-center">
            <p className="text-[14px] text-zinc-400">This media could not be loaded.</p>
            <button
              type="button"
              onClick={() => setMediaError(false)}
              className="rounded-full bg-zinc-800 px-4 py-1.5 text-[12px] text-white"
            >
              Retry
            </button>
          </div>
        ) : isImage ? (
          <img
            src={video.video_url}
            alt={captionText || "Post"}
            className="h-full w-full object-contain"
            onError={() => setMediaError(true)}
          />
        ) : (
          <video
            ref={videoRef}
            src={video.video_url}
            poster={validPoster}
            loop
            playsInline
            preload="auto"
            onError={() => setMediaError(true)}
            className="h-full w-full object-contain"
          />
        )}
      </div>

      {!commentsOpen && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
        </>
      )}

      {!commentsOpen && (
        <button
          type="button"
          aria-label={isImage ? "Post" : "Play or pause video"}
          onClick={handleVideoTap}
          className="absolute inset-0 z-10 h-full w-full bg-transparent"
          style={{ WebkitTapHighlightColor: "transparent" }}
        />
      )}

      {showIcon && !commentsOpen && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-black/55 backdrop-blur-sm">
            {showIcon === "play" ? (
              <Play className="ml-1 size-8 fill-white text-white" />
            ) : (
              <Pause className="size-8 fill-white text-white" />
            )}
          </div>
        </div>
      )}

      {/* Bottom-left info (views removed!) */}
      {!commentsOpen && (
        <div
          className="pointer-events-auto absolute right-20 left-4 z-30"
          style={{ bottom: "calc(4.4rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <Link
            to="/profile/$handle"
            params={{ handle: creatorHandle }}
            className="inline-flex items-center gap-2"
          >
            {video.creator_avatar ? (
              <img
                src={video.creator_avatar}
                alt=""
                className="size-8 rounded-full border border-white/30 object-cover"
              />
            ) : (
              <span className="flex size-8 items-center justify-center rounded-full border border-white/30 bg-zinc-800 text-[12px] font-semibold text-white">
                {(video.creator_name || creatorHandle).charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-[14px] font-bold text-white drop-shadow-md">
              @{creatorHandle}
            </span>
          </Link>
          {showDescriptions && captionText ? (
            <p className="mt-1.5 line-clamp-3 break-words text-[13px] leading-relaxed text-white drop-shadow-md">
              {captionText}
            </p>
          ) : null}
        </div>
      )}

      {/* Right-side actions */}
      {!commentsOpen && (
        <div
          className="absolute right-3 z-30 flex flex-col items-center gap-4"
          style={{ bottom: "calc(4.4rem + env(safe-area-inset-bottom, 0px))" }}
        >
          {!isOwnVideo && (
            <div className="relative mb-1">
              <Link
                to="/profile/$handle"
                params={{ handle: creatorHandle }}
                onClick={(e) => e.stopPropagation()}
              >
                {video.creator_avatar ? (
                  <img
                    src={video.creator_avatar}
                    alt=""
                    className="size-10 rounded-full border-2 border-white object-cover"
                  />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-[14px] font-semibold text-white">
                    {(video.creator_name || creatorHandle).charAt(0).toUpperCase()}
                  </span>
                )}
              </Link>
              {!following && (
                <button
                  type="button"
                  aria-label={`Follow @${creatorHandle}`}
                  onClick={handleFollow}
                  className="absolute -bottom-1.5 left-1/2 flex h-[18px] w-[18px] -translate-x-1/2 items-center justify-center rounded-full bg-red-500 text-white"
                >
                  <Plus className="size-3" />
                </button>
              )}
            </div>
          )}

          <button type="button" onClick={handleLike} className="flex flex-col items-center gap-1">
            <Heart
              className={cn(
                "size-7 drop-shadow",
                liked ? "fill-red-500 text-red-500" : "text-white",
              )}
            />
            {!hideLikeCounts && (
              <span className="text-[11px] font-medium text-white drop-shadow">
                {fmtCount(likeCount)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSetCommentsOpen(true);
            }}
            className="flex flex-col items-center gap-1"
          >
            <MessageCircle className="size-7 text-white drop-shadow" />
            <span className="text-[11px] font-medium text-white drop-shadow">
              {fmtCount(video.comment_count)}
            </span>
          </button>

          <button type="button" onClick={handleSave} className="flex flex-col items-center gap-1">
            <Bookmark
              className={cn(
                "size-7 drop-shadow",
                saved ? "fill-yellow-400 text-yellow-400" : "text-white",
              )}
            />
          </button>

          <button type="button" onClick={handleShare} className="flex flex-col items-center gap-1">
            <Share2 className="size-7 text-white drop-shadow" />
          </button>

          {isOwnVideo && (
            <button
              type="button"
              aria-label="Delete post"
              onClick={handleDelete}
              className="flex flex-col items-center gap-1 text-zinc-300 hover:text-red-400"
            >
              <Trash2 className="size-5 drop-shadow" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Compact small upload progress card anchored at the top-right ─────────────
function UploadProgressBanner({
  jobs,
  onRetry,
  onDismiss,
}: {
  jobs: UploadJob[];
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  if (jobs.length === 0) return null;
  const maxWidthContainer = "min(100vw, 430px)";
  return (
    <div
      className="fixed z-40 flex flex-col items-end gap-2"
      style={{
        top: "calc(3.25rem + env(safe-area-inset-top, 0px))",
        right: `calc(50% - (${maxWidthContainer} / 2) + 12px)`,
      }}
    >
      {jobs.map((job) => {
        const thumb = job.input.coverPreviewUrl || job.input.previewUrl;
        const isImg = job.input.mediaType === "image";
        return (
          <div
            key={job.id}
            className="flex flex-col items-center overflow-hidden rounded-xl border border-white/15 bg-zinc-950/90 p-1.5 shadow-2xl backdrop-blur-xl"
            style={{ width: 68 }}
          >
            <div className="relative h-16 w-full overflow-hidden rounded-lg bg-black">
              {thumb && (isImg || job.input.coverPreviewUrl) ? (
                <img src={thumb} alt="" className="size-full object-cover opacity-80" />
              ) : (
                <video src={job.input.previewUrl} muted playsInline className="size-full object-cover opacity-80" />
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                {job.status === "error" ? (
                  <button
                    type="button"
                    onClick={() => onRetry(job.id)}
                    className="rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-bold text-white"
                  >
                    Retry
                  </button>
                ) : job.status === "done" ? (
                  <span className="text-[10px] font-bold text-green-400">100%</span>
                ) : (
                  <span className="text-[12px] font-bold text-white">{job.progress}%</span>
                )}
              </div>
              {job.status === "error" && (
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => onDismiss(job.id)}
                  className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-black/75 text-zinc-300"
                >
                  <X className="size-2.5" />
                </button>
              )}
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-200",
                  job.status === "done" ? "bg-green-500" : "bg-red-500",
                )}
                style={{ width: `${job.progress}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Home ─────────────────────────────────────────────────────────────────────
function Home() {
  const auth = useAuth();
  const upload = useUpload();
  const { v: targetVideoId, algo: algoParam } = Route.useSearch();

  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [soundUnlocked, setSoundUnlocked] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [hideLikeCounts, setHideLikeCounts] = useState(false);
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null);
  const [algorithmOpen, setAlgorithmOpen] = useState(algoParam === "1");
  const [searchOpen, setSearchOpen] = useState(false);
  const [algoVersion, setAlgoVersion] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);
  const viewedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (algoParam === "1") setAlgorithmOpen(true);
  }, [algoParam]);

  useEffect(() => {
    const prefs = readPreferences();
    setAutoplay(prefs.autoplay);
    setShowDescriptions(prefs.showDescriptions);
    setHideLikeCounts(Boolean(prefs.hideLikeCounts));
  }, []);

  // Automatically unlock audio on first user gesture anywhere in the app
  useEffect(() => {
    if (soundUnlocked) return;
    const unlock = () => setSoundUnlocked(true);
    window.addEventListener("pointerdown", unlock, { once: true, passive: true });
    window.addEventListener("touchstart", unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, [soundUnlocked]);

  // Load real user videos ranked by watch-intent algorithm
  useEffect(() => {
    if (auth.loading || !auth.user) return;
    if (videos.length === 0) setLoading(true);
    api
      .initDb()
      .then(() => api.feed())
      .then((data: FeedVideo[]) => {
        let list = Array.isArray(data) ? data : [];
        if (targetVideoId) {
          const idx = list.findIndex((x) => x.id === targetVideoId);
          if (idx > 0) {
            const [picked] = list.splice(idx, 1);
            if (picked) list = [picked, ...list];
          }
        }
        setVideos(list);
        if ((upload.completedVersion > 0 || algoVersion > 0) && !targetVideoId) {
          setActiveIndex(0);
          feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [auth.loading, auth.user?.userId, targetVideoId, upload.completedVersion, algoVersion]);

  useEffect(() => {
    const container = feedRef.current;
    if (!container || loading || videos.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cards = Array.from(container.querySelectorAll("[data-card]"));
            const idx = cards.indexOf(entry.target as HTMLElement);
            if (idx !== -1) {
              setActiveIndex(idx);
              setCommentsOpenFor(null);
            }
          }
        }
      },
      { root: container, threshold: 0.6 },
    );
    container.querySelectorAll("[data-card]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [loading, videos.length]);

  const jumpToVideo = (id: string) => {
    const idx = videos.findIndex((x) => x.id === id);
    if (idx !== -1) {
      setActiveIndex(idx);
      const cards = feedRef.current?.querySelectorAll("[data-card]");
      const target = cards?.[idx] as HTMLElement | undefined;
      target?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
    } else {
      api.getVideo(id).then((v: FeedVideo | null) => {
        if (!v?.id) return;
        setVideos((prev) => [v, ...prev.filter((x) => x.id !== v.id)]);
        setActiveIndex(0);
        feedRef.current?.scrollTo({ top: 0 });
      });
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 overflow-hidden bg-black">
        <UploadProgressBanner
          jobs={upload.jobs}
          onRetry={upload.retryUpload}
          onDismiss={upload.dismissUpload}
        />
        <FeedSkeleton />
        <BottomNav />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden"
      style={{ backgroundColor: "var(--tiko-bg, #000000)" }}
    >
      {/* Top overlay bar: Preference / Algorithm SVG (top-left) + Search SVG (top-right) */}
      {!commentsOpenFor && !algorithmOpen && !searchOpen && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-40 mx-auto flex max-w-[430px] items-center justify-between px-4"
          style={{ paddingTop: "calc(0.25rem + env(safe-area-inset-top, 0px))" }}
        >
          <button
            type="button"
            aria-label="Your algorithm"
            onClick={() => setAlgorithmOpen(true)}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md hover:bg-black/55"
          >
            <SlidersHorizontal className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Search videos and accounts"
            onClick={() => setSearchOpen(true)}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md hover:bg-black/55"
          >
            <Search className="size-5" />
          </button>
        </div>
      )}

      <UploadProgressBanner
        jobs={upload.jobs}
        onRetry={upload.retryUpload}
        onDismiss={upload.dismissUpload}
      />

      <div className="mx-auto h-full bg-black" style={{ maxWidth: 430, overflow: "hidden" }}>
        <div
          ref={feedRef}
          className={cn(
            "h-full snap-y snap-mandatory overscroll-none",
            commentsOpenFor || algorithmOpen || searchOpen ? "overflow-y-hidden" : "overflow-y-scroll",
          )}
        >
          {videos.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
              <img
                src="/logo.png?v=2"
                alt="Tiko"
                className="size-16 rounded-2xl object-cover opacity-80"
              />
              <p className="text-[17px] font-semibold text-white">No videos yet</p>
              <p className="text-[13px] text-zinc-400">
                Be the first to share a video on Tiko.
              </p>
              <Link
                to="/post"
                className="mt-2 rounded-full bg-red-600 px-6 py-2.5 text-[14px] font-semibold text-white"
              >
                Create Post
              </Link>
            </div>
          ) : (
            videos.map((video, i) => (
              <div key={video.id} data-card="" className="h-full snap-start">
                <VideoCard
                  video={video}
                  active={i === activeIndex}
                  soundUnlocked={soundUnlocked}
                  autoplay={autoplay}
                  showDescriptions={showDescriptions}
                  hideLikeCounts={hideLikeCounts}
                  commentsOpen={commentsOpenFor === video.id}
                  onSetCommentsOpen={(open) => setCommentsOpenFor(open ? video.id : null)}
                  onUnlockSound={() => setSoundUnlocked(true)}
                  onDeleted={(id) => {
                    setVideos((prev) => prev.filter((item) => item.id !== id));
                    setCommentsOpenFor(null);
                  }}
                  viewedIds={viewedIds}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {/* 80% Slide-down Algorithm Panel */}
      {algorithmOpen && (
        <AlgorithmPanel
          onClose={() => setAlgorithmOpen(false)}
          onSaved={() => setAlgoVersion((v) => v + 1)}
        />
      )}

      {/* Search Overlay (Accounts + Videos) */}
      {searchOpen && (
        <HomeSearchOverlay
          onClose={() => setSearchOpen(false)}
          onPickVideo={jumpToVideo}
        />
      )}

      {/* 80% Slide-up Comments Panel */}
      {(() => {
        const activeCommentsVideo = commentsOpenFor
          ? videos.find((x) => x.id === commentsOpenFor)
          : undefined;
        if (!activeCommentsVideo) return null;
        return (
          <CommentsPanel
            key={activeCommentsVideo.id}
            videoId={activeCommentsVideo.id}
            videoCreatorId={activeCommentsVideo.creator_id}
            allowComments={activeCommentsVideo.allow_comments !== false}
            initialCount={activeCommentsVideo.comment_count}
            onClose={() => setCommentsOpenFor(null)}
            onCountChange={(count) => {
              setVideos((prev) =>
                prev.map((item) =>
                  item.id === activeCommentsVideo.id
                    ? { ...item, comment_count: count }
                    : item,
                ),
              );
            }}
          />
        );
      })()}

      {!commentsOpenFor && !algorithmOpen && !searchOpen && <BottomNav />}
    </div>
  );
}
