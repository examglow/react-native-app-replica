import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  Eye,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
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
  validateSearch: (search: Record<string, unknown>): { v?: string } =>
    typeof search["v"] === "string" ? { v: search["v"] } : {},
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
  text: string;
  user_name: string;
  user_handle: string;
  user_avatar: string;
  created_at: string;
};

const fmtCount = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(1)}K`
      : String(n);

function timeAgo(ts: string) {
  const d = Date.now() - new Date(ts).getTime();
  const s = Math.max(0, Math.floor(d / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

// ── Comments slide-up panel (bottom 80%, top 20% reveals docked video) ───────
function CommentsPanel({
  videoId,
  videoCreatorId,
  allowComments,
  open,
  onClose,
  onCountChange,
}: {
  videoId: string;
  videoCreatorId: string;
  allowComments: boolean;
  open: boolean;
  onClose: () => void;
  onCountChange: (count: number) => void;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.getComments(videoId).then((data: Comment[]) => {
      const list = Array.isArray(data) ? data : [];
      setComments(list);
      onCountChange(list.length);
      setLoading(false);
    });
  }, [videoId, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.user) {
      toast("Sign in to post a comment");
      void navigate({ to: "/signin" });
      return;
    }
    const clean = text.trim();
    if (!clean || posting) return;

    setPosting(true);
    const res = await api.postComment(videoId, clean);
    setPosting(false);

    if (res?.id) {
      setComments((prev) => {
        const next = [
          ...prev,
          {
            ...res,
            user_id: auth.user!.userId,
            user_name: res.user_name || auth.user!.name || "You",
            user_handle: res.user_handle || auth.user!.handle || "you",
            user_avatar: res.user_avatar || auth.user!.avatar || "",
          },
        ];
        onCountChange(next.length);
        return next;
      });
      setText("");
    } else {
      toast.error(res?.error || "Could not post comment");
    }
  };

  const handleDelete = async (commentId: string) => {
    const res = await api.deleteComment(videoId, commentId);
    if (res?.ok) {
      setComments((prev) => {
        const next = prev.filter((c) => c.id !== commentId);
        onCountChange(next.length);
        return next;
      });
    } else {
      toast.error(res?.error || "Could not delete comment");
    }
  };

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex flex-col transition-opacity duration-200",
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
      )}
      style={{ maxWidth: 430, left: "50%", transform: "translateX(-50%)" }}
    >
      {/* Top 20% — tap docked video area to close */}
      <button
        type="button"
        aria-label="Close comments"
        onClick={onClose}
        className="w-full shrink-0 bg-transparent"
        style={{ height: "20%" }}
      />

      {/* Bottom 80% — slide-up sheet */}
      <div
        className={cn(
          "flex flex-col rounded-t-3xl border-t border-zinc-800 bg-zinc-950 shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-y-0" : "translate-y-full",
        )}
        style={{ height: "80%" }}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="h-1 w-10 rounded-full bg-zinc-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-2.5">
          <span className="text-[15px] font-semibold text-white">
            {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
          </span>
          <button
            type="button"
            aria-label="Close comments"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Comment list */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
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
          ) : comments.length === 0 ? (
            <p className="pt-10 text-center text-[14px] text-zinc-500">
              Be the first to comment
            </p>
          ) : (
            comments.map((c) => {
              const handle = c.user_handle || "user";
              const canDelete =
                auth.user &&
                (auth.user.userId === c.user_id || auth.user.userId === videoCreatorId);
              return (
                <div key={c.id} className="flex items-start gap-3">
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
                        className="size-9 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-9 items-center justify-center rounded-full bg-zinc-800 text-[12px] font-semibold text-white">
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
                    <p className="mt-0.5 break-words text-[14px] leading-snug text-zinc-200">
                      {c.text}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label="Delete comment"
                      onClick={() => handleDelete(c.id)}
                      className="p-1 text-zinc-600 hover:text-red-400"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Input */}
        {allowComments && (
          <form
            onSubmit={submit}
            className="flex items-center gap-3 border-t border-zinc-800 bg-zinc-950 px-4 py-3"
            style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
          >
            {auth.user?.avatar ? (
              <img
                src={auth.user.avatar}
                alt=""
                className="size-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[12px] font-semibold text-white">
                {(auth.user?.name || auth.user?.handle || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={auth.user ? "Add a comment..." : "Sign in to comment..."}
              className="flex-1 rounded-full bg-zinc-800 px-4 py-2.5 text-[14px] text-white outline-none placeholder:text-zinc-500 focus:ring-1 focus:ring-zinc-600"
            />
            <button
              type="submit"
              disabled={!text.trim() || posting}
              aria-label="Send comment"
              className="flex size-9 items-center justify-center rounded-full bg-red-600 text-white transition-opacity disabled:bg-zinc-800 disabled:text-zinc-600"
            >
              <Send className="size-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

// ── Video / Image card ───────────────────────────────────────────────────────
function VideoCard({
  video,
  active,
  muted,
  autoplay,
  showDescriptions,
  needsUnmuteTap,
  commentsOpen,
  onSetCommentsOpen,
  onToggleMute,
  onAutoplayMutedFallback,
  onDeleted,
  viewedIds,
}: {
  video: FeedVideo;
  active: boolean;
  muted: boolean;
  autoplay: boolean;
  showDescriptions: boolean;
  needsUnmuteTap: boolean;
  commentsOpen: boolean;
  onSetCommentsOpen: (open: boolean) => void;
  onToggleMute: () => void;
  onAutoplayMutedFallback: () => void;
  onDeleted: (id: string) => void;
  viewedIds: React.MutableRefObject<Set<string>>;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const iconTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isImage = video.media_type === "image";
  const isOwnVideo = Boolean(auth.user && auth.user.userId === video.creator_id);
  const creatorHandle = video.creator_handle || video.creator_id;
  const allowComments = video.allow_comments !== false;

  const [liked, setLiked] = useState(video.liked_by_user === 1);
  const [saved, setSaved] = useState(video.saved_by_user === 1);
  const [likeCount, setLikeCount] = useState(video.like_count);
  const [commentCount, setCommentCount] = useState(video.comment_count);
  const [viewCount, setViewCount] = useState(video.view_count);
  const [following, setFollowing] = useState(video.is_following === 1);
  const [showIcon, setShowIcon] = useState<"play" | "pause" | false>(false);
  const [mediaError, setMediaError] = useState(false);

  // Sync server playback & smart autoplay fallback so videos ALWAYS play
  useEffect(() => {
    if (isImage) return;
    const el = videoRef.current;
    if (!el) return;

    const attemptPlay = async () => {
      if (!active || document.hidden) {
        el.pause();
        return;
      }
      if (!autoplay) return;
      el.volume = 1;
      el.muted = muted;
      try {
        await el.play();
      } catch {
        // Browser blocked unmuted autoplay — immediately fall back to muted so it ALWAYS plays!
        if (!el.muted) {
          el.muted = true;
          try {
            await el.play();
            onAutoplayMutedFallback();
          } catch {
            // Still blocked (e.g. strict low-power mode)
          }
        }
      }
    };

    void attemptPlay();

    const onVisibility = () => {
      void attemptPlay();
    };
    const onPageShow = () => {
      void attemptPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [active, autoplay, isImage]);

  // Keep muted state synced cleanly with user toggle
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = 1;
    el.muted = muted;
  }, [muted]);

  // Count unique view ONCE per account/viewer per video
  useEffect(() => {
    if (!active || viewedIds.current.has(video.id)) return;
    viewedIds.current.add(video.id);
    api.viewVideo(video.id).then((res: { ok?: boolean; view_count?: number }) => {
      if (typeof res?.view_count === "number") {
        setViewCount(res.view_count);
      }
    });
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
    // If browser forced muted autoplay, first tap enables sound instead of pausing!
    if (needsUnmuteTap && !el.paused) {
      el.muted = false;
      el.volume = 1;
      onToggleMute();
      toast("Sound on");
      return;
    }
    if (el.paused) {
      el.muted = muted;
      el.volume = 1;
      el.play().catch(() => {
        el.muted = true;
        el.play().catch(() => {});
      });
      flashIcon("play");
    } else {
      el.pause();
      flashIcon("pause");
    }
  };

  const handleMuteButton = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = videoRef.current;
    const nextMuted = !muted;
    if (el) {
      el.volume = 1;
      el.muted = nextMuted;
      if (el.paused && active) {
        el.play().catch(() => {});
      }
    }
    onToggleMute();
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.user) {
      toast("Sign in to like videos");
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
      toast("Sign in to save videos");
      void navigate({ to: "/signin" });
      return;
    }
    const prev = saved;
    setSaved(!prev);
    const res = await api.saveVideo(video.id);
    if (typeof res?.saved === "boolean") {
      setSaved(res.saved);
      toast(res.saved ? "Saved to Library" : "Removed from Library");
    } else {
      setSaved(prev);
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.user) {
      toast("Sign in to follow creators");
      void navigate({ to: "/signin" });
      return;
    }
    if (auth.user.userId === video.creator_id) return;
    const res = await api.toggleFollow(video.creator_id);
    if (typeof res?.following === "boolean") {
      setFollowing(res.following);
      toast(res.following ? `Following @${creatorHandle}` : `Unfollowed @${creatorHandle}`);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/?v=${encodeURIComponent(video.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Link copied!");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        toast("Link copied!");
      } catch {
        toast(url);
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
    <>
      <div className="relative h-full w-full overflow-hidden bg-black">
        {/* Media container — shrinks cleanly to top 20% while comments sheet is open */}
        <div
          className={cn(
            "absolute inset-x-0 top-0 flex items-center justify-center bg-black transition-all duration-300 ease-out",
            commentsOpen ? "h-[20%] z-40" : "h-full",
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
              alt={video.title}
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
              muted={muted}
              onError={() => setMediaError(true)}
              className="h-full w-full object-contain"
            />
          )}
        </div>

        {/* Subtle gradients (hidden when docked during comments) */}
        {!commentsOpen && (
          <>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent" />
          </>
        )}

        {/* Tap area — toggles play/pause or unlocks sound */}
        {!commentsOpen && (
          <button
            type="button"
            aria-label={isImage ? "Post" : "Play or pause video"}
            onClick={handleVideoTap}
            className="absolute inset-0 z-10 h-full w-full bg-transparent"
            style={{ WebkitTapHighlightColor: "transparent" }}
          />
        )}

        {/* Play/pause flash icon */}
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

        {/* Top-right sound controls */}
        {!isImage && !commentsOpen && (
          <div
            className="absolute right-3 z-30 flex items-center gap-2"
            style={{ top: "calc(2.5rem + env(safe-area-inset-top, 0px))" }}
          >
            {muted && needsUnmuteTap && (
              <button
                type="button"
                onClick={handleMuteButton}
                className="rounded-full bg-black/55 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur-sm"
              >
                Tap for sound
              </button>
            )}
            <button
              type="button"
              aria-label={muted ? "Unmute video" : "Mute video"}
              onClick={handleMuteButton}
              className="flex size-9 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm"
            >
              {muted ? (
                <VolumeX className="size-5 text-white" />
              ) : (
                <Volume2 className="size-5 text-white" />
              )}
            </button>
          </div>
        )}

        {/* Bottom-left info */}
        {!commentsOpen && (
          <div
            className="pointer-events-auto absolute left-4 right-20 z-30"
            style={{ bottom: "calc(5.8rem + env(safe-area-inset-bottom, 0px))" }}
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
            <h2 className="mt-1.5 text-[14px] font-semibold text-white drop-shadow-md">
              {video.title}
            </h2>
            {showDescriptions && video.description && video.description !== video.title && (
              <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-zinc-200">
                {video.description}
              </p>
            )}
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-300 drop-shadow">
              <Eye className="size-3" />
              {fmtCount(viewCount)} {viewCount === 1 ? "view" : "views"}
            </p>
          </div>
        )}

        {/* Right-side actions */}
        {!commentsOpen && (
          <div
            className="absolute right-3 z-30 flex flex-col items-center gap-4"
            style={{ bottom: "calc(5.8rem + env(safe-area-inset-bottom, 0px))" }}
          >
            {/* Creator avatar + follow badge */}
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

            {/* Like */}
            <button type="button" onClick={handleLike} className="flex flex-col items-center gap-1">
              <Heart
                className={cn(
                  "size-7 drop-shadow",
                  liked ? "fill-red-500 text-red-500" : "text-white",
                )}
              />
              <span className="text-[11px] font-medium text-white drop-shadow">
                {fmtCount(likeCount)}
              </span>
            </button>

            {/* Comment */}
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
                {fmtCount(commentCount)}
              </span>
            </button>

            {/* Save */}
            <button type="button" onClick={handleSave} className="flex flex-col items-center gap-1">
              <Bookmark
                className={cn(
                  "size-7 drop-shadow",
                  saved ? "fill-yellow-400 text-yellow-400" : "text-white",
                )}
              />
            </button>

            {/* Share */}
            <button type="button" onClick={handleShare} className="flex flex-col items-center gap-1">
              <Share2 className="size-7 text-white drop-shadow" />
            </button>

            {/* Delete own post */}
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

      {/* Comments slide-up panel */}
      {active && (
        <CommentsPanel
          videoId={video.id}
          videoCreatorId={video.creator_id}
          allowComments={allowComments}
          open={commentsOpen}
          onClose={() => onSetCommentsOpen(false)}
          onCountChange={setCommentCount}
        />
      )}
    </>
  );
}

// ── Floating upload progress card shown on Home until 100% published ─────────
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
  return (
    <div
      className="fixed left-1/2 z-40 w-full max-w-[406px] -translate-x-1/2 space-y-2 px-2"
      style={{ top: "calc(2.5rem + env(safe-area-inset-top, 0px))" }}
    >
      {jobs.map((job) => {
        const thumb = job.input.coverPreviewUrl || job.input.previewUrl;
        const isImg = job.input.mediaType === "image";
        return (
          <div
            key={job.id}
            className="flex items-center gap-3 overflow-hidden rounded-2xl border border-white/15 bg-zinc-950/90 p-2.5 shadow-2xl backdrop-blur-xl"
          >
            <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-black">
              {thumb && (isImg || job.input.coverPreviewUrl) ? (
                <img src={thumb} alt="" className="size-full object-contain" />
              ) : (
                <video src={job.input.previewUrl} muted playsInline className="size-full object-contain" />
              )}
              {job.status !== "done" && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                  <span className="text-[10px] font-bold text-white">{job.progress}%</span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">
                {job.input.title}
              </p>
              <p
                className={cn(
                  "text-[11px]",
                  job.status === "error"
                    ? "text-red-400"
                    : job.status === "done"
                      ? "text-green-400"
                      : "text-zinc-400",
                )}
              >
                {job.status === "uploading" && `Uploading… ${job.progress}%`}
                {job.status === "publishing" && "Publishing post…"}
                {job.status === "done" && "Posted!"}
                {job.status === "error" && (job.error || "Upload failed")}
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-200",
                    job.status === "error"
                      ? "bg-red-500"
                      : job.status === "done"
                        ? "bg-green-500"
                        : "bg-red-500",
                  )}
                  style={{ width: `${job.progress}%` }}
                />
              </div>
            </div>

            {job.status === "error" && (
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onRetry(job.id)}
                  className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  Retry
                </button>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => onDismiss(job.id)}
                  className="p-1 text-zinc-400"
                >
                  <X className="size-4" />
                </button>
              </div>
            )}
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
  const { v: targetVideoId } = Route.useSearch();

  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [needsUnmuteTap, setNeedsUnmuteTap] = useState(false);
  const [commentsOpenFor, setCommentsOpenFor] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const viewedIds = useRef<Set<string>>(new Set());

  // Load user display/playback preferences
  useEffect(() => {
    const prefs = readPreferences();
    setMuted(prefs.defaultMuted);
    setAutoplay(prefs.autoplay);
    setShowDescriptions(prefs.showDescriptions);
  }, []);

  // Load real user videos only (and refresh whenever a background upload completes)
  useEffect(() => {
    if (auth.loading || !auth.user) return;
    if (videos.length === 0) setLoading(true);
    api
      .initDb()
      .then(() => api.feed())
      .then((data: FeedVideo[]) => {
        let list = Array.isArray(data) ? data : [];
        // If deep-linked via /?v=<id>, put that video first
        if (targetVideoId) {
          const idx = list.findIndex((x) => x.id === targetVideoId);
          if (idx > 0) {
            const [picked] = list.splice(idx, 1);
            if (picked) list = [picked, ...list];
          }
        }
        setVideos(list);
        if (upload.completedVersion > 0 && !targetVideoId) {
          setActiveIndex(0);
          feedRef.current?.scrollTo({ top: 0, behavior: "smooth" });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [auth.loading, auth.user?.userId, targetVideoId, upload.completedVersion]);

  // IntersectionObserver to track active card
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
      style={{
        backgroundColor: "var(--tiko-bg, #000000)",
      }}
    >
      <UploadProgressBanner
        jobs={upload.jobs}
        onRetry={upload.retryUpload}
        onDismiss={upload.dismissUpload}
      />
      <div
        className="mx-auto h-full bg-black"
        style={{ maxWidth: 430, overflow: "hidden" }}
      >
        <div
          ref={feedRef}
          className={cn(
            "h-full snap-y snap-mandatory overscroll-none",
            commentsOpenFor ? "overflow-y-hidden" : "overflow-y-scroll",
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
                  muted={muted}
                  autoplay={autoplay}
                  showDescriptions={showDescriptions}
                  needsUnmuteTap={needsUnmuteTap}
                  commentsOpen={commentsOpenFor === video.id}
                  onSetCommentsOpen={(open) => setCommentsOpenFor(open ? video.id : null)}
                  onToggleMute={() => {
                    setNeedsUnmuteTap(false);
                    setMuted((v) => !v);
                  }}
                  onAutoplayMutedFallback={() => {
                    setMuted(true);
                    setNeedsUnmuteTap(true);
                  }}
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
      {!commentsOpenFor && <BottomNav />}
    </div>
  );
}
