import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Pause, Play, Plus, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BottomNav, FeedSkeleton } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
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
  view_count: number;
  like_count: number;
  save_count: number;
  comment_count: number;
  liked_by_user: number;
  saved_by_user: number;
  creator_name: string;
  creator_handle: string;
  creator_avatar: string;
};

function VideoCard({ video, active }: { video: FeedVideo; active: boolean }) {
  const auth = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const iconTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [liked, setLiked] = useState(video.liked_by_user === 1);
  const [saved, setSaved] = useState(video.saved_by_user === 1);
  const [likeCount, setLikeCount] = useState(video.like_count);
  const [commentCount] = useState(video.comment_count);
  const [playing, setPlaying] = useState(false);
  const [showIcon, setShowIcon] = useState<"play" | "pause" | false>(false);
  const [viewSent, setViewSent] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active) {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      if (!viewSent) { api.viewVideo(video.id); setViewSent(true); }
    } else {
      el.pause(); el.currentTime = 0; setPlaying(false);
    }
  }, [active]);

  const flashIcon = (type: "play" | "pause") => {
    setShowIcon(type);
    if (iconTimer.current) clearTimeout(iconTimer.current);
    iconTimer.current = setTimeout(() => setShowIcon(false), 700);
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) { el.play().then(() => setPlaying(true)).catch(() => {}); flashIcon("play"); }
    else { el.pause(); setPlaying(false); flashIcon("pause"); }
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !liked;
    setLiked(next);
    setLikeCount(c => next ? c + 1 : c - 1);
    await api.likeVideo(video.id);
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setSaved(v => !v);
    await api.saveVideo(video.id);
  };

  const creatorHandle = video.creator_handle || video.creator_id;
  const isFollowing = auth.user ? false : false; // simplify — no local follow state

  return (
    <div className="relative w-full shrink-0 snap-start overflow-hidden bg-black" style={{ height: "100dvh" }}>
      <video ref={videoRef} src={video.video_url} poster={video.thumbnail_url}
        loop muted playsInline preload="auto"
        className="absolute inset-0 h-full w-full object-cover" />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/50 to-transparent" />

      {/* Tap to play/pause */}
      <button type="button" onClick={togglePlay}
        className="absolute inset-0 z-10 w-full h-full bg-transparent"
        style={{ WebkitTapHighlightColor: "transparent" }} />

      {showIcon && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
            {showIcon === "play"
              ? <Play className="size-8 fill-white text-white ml-1" />
              : <Pause className="size-8 fill-white text-white" />}
          </div>
        </div>
      )}

      {/* Bottom-left info */}
      <div className="pointer-events-none absolute left-4 right-20 z-30"
        style={{ bottom: "calc(6rem + env(safe-area-inset-bottom, 0px))" }}>
        <div className="flex items-center gap-2">
          <img src={video.creator_avatar || `https://i.pravatar.cc/40?u=${video.creator_id}`}
            alt="" className="size-8 rounded-full object-cover" />
          <span className="text-[14px] font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
            @{creatorHandle}
          </span>
        </div>
        <h2 className="mt-1.5 text-[14px] font-semibold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">
          {video.title}
        </h2>
        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-zinc-200">{video.description}</p>
      </div>

      {/* Right actions */}
      <div className="absolute right-3 z-30 flex flex-col items-center gap-5"
        style={{ bottom: "calc(6rem + env(safe-area-inset-bottom, 0px))" }}>

        {/* Avatar → profile */}
        <div className="relative">
          <Link to="/profile/$handle" params={{ handle: creatorHandle }}
            onClick={e => e.stopPropagation()}>
            <img src={video.creator_avatar || `https://i.pravatar.cc/40?u=${video.creator_id}`}
              alt="" className="size-10 rounded-full border-2 border-white object-cover" />
          </Link>
          {!isFollowing && (
            <button type="button"
              onClick={async (e) => { e.stopPropagation(); await api.toggleFollow(video.creator_id); }}
              className="absolute -bottom-1.5 left-1/2 flex h-[18px] w-[18px] -translate-x-1/2 items-center justify-center rounded-full bg-red-500 text-white">
              <Plus className="size-3" />
            </button>
          )}
        </div>

        {/* Like */}
        <button type="button" onClick={handleLike} className="flex flex-col items-center gap-1">
          <Heart className={cn("size-7", liked ? "fill-red-500 text-red-500" : "text-white")} />
          <span className="text-[11px] text-white">{likeCount}</span>
        </button>

        {/* Comment */}
        <button type="button" onClick={e => e.stopPropagation()} className="flex flex-col items-center gap-1">
          <MessageCircle className="size-7 text-white" />
          <span className="text-[11px] text-white">{commentCount}</span>
        </button>

        {/* Save */}
        <button type="button" onClick={handleSave} className="flex flex-col items-center gap-1">
          <Bookmark className={cn("size-7", saved ? "fill-yellow-400 text-yellow-400" : "text-white")} />
        </button>

        {/* Share */}
        <button type="button" onClick={e => e.stopPropagation()} className="flex flex-col items-center gap-1">
          <Share2 className="size-7 text-white" />
        </button>
      </div>
    </div>
  );
}

function Home() {
  const auth = useAuth();
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (auth.loading) return;
    // Init DB then fetch feed
    api.initDb().then(() => api.feed()).then((data: FeedVideo[]) => {
      setVideos(Array.isArray(data) ? data : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [auth.loading]);

  useEffect(() => {
    const container = feedRef.current;
    if (!container || loading) return;
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cards = container.querySelectorAll("[data-card]");
            const idx = Array.from(cards).indexOf(entry.target as HTMLElement);
            if (idx !== -1) setActiveIndex(idx);
          }
        }
      },
      { root: container, threshold: 0.6 }
    );
    container.querySelectorAll("[data-card]").forEach(c => observer.observe(c));
    return () => observer.disconnect();
  }, [loading]);

  if (loading) {
    return (
      <div className="relative bg-black" style={{ height: "100dvh", overflow: "hidden" }}>
        <div className="mx-auto bg-black" style={{ height: "100dvh", maxWidth: 430, overflow: "hidden" }}>
          <FeedSkeleton />
          <BottomNav />
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-black" style={{ height: "100dvh", overflow: "hidden" }}>
      <div className="mx-auto bg-black" style={{ height: "100dvh", maxWidth: 430, overflow: "hidden" }}>
        <div ref={feedRef} className="snap-y snap-mandatory overscroll-none"
          style={{ height: "100dvh", overflowY: "scroll" }}>
          {videos.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-zinc-500 text-[15px]">No videos yet.</p>
            </div>
          ) : (
            videos.map((video, i) => (
              <div key={video.id} data-card="" style={{ height: "100dvh" }}>
                <VideoCard video={video} active={i === activeIndex} />
              </div>
            ))
          )}
        </div>
        <BottomNav />
      </div>
    </div>
  );
}
