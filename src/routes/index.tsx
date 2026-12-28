import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Pause, Play, Plus, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BottomNav } from "@/components/reelmark";
import { useAuth } from "@/lib/auth";
import { AI_VIDEOS, type Video } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AIVid — Watch AI Videos" },
      { property: "og:title", content: "AIVid — Watch AI Videos" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function VideoCard({ video, active }: { video: Video; active: boolean }) {
  const store = useStore();
  const [likedLocal, setLikedLocal] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [showIcon, setShowIcon] = useState(false);
  const creatorHandle = video.creator.replace("@", "");
  const isFollowing = store.following.includes(creatorHandle);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iconTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // When this card becomes active, attempt autoplay
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active) {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      el.pause();
      el.currentTime = 0;
      setPlaying(false);
    }
  }, [active]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => {});
      flashIcon(true);
    } else {
      el.pause();
      setPlaying(false);
      flashIcon(false);
    }
  };

  const flashIcon = (isPlay: boolean) => {
    setShowIcon(isPlay ? "play" : "pause" as any);
    if (iconTimer.current) clearTimeout(iconTimer.current);
    iconTimer.current = setTimeout(() => setShowIcon(false), 700);
  };

  return (
    <div
      className="relative w-full shrink-0 snap-start overflow-hidden bg-black"
      style={{ height: "100dvh" }}
    >
      {/* Video — full bleed, covers entire screen including status bar */}
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.thumb}
        loop
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Gradients */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/50 to-transparent" />

      {/* Tap area — full screen tap toggles play/pause */}
      <button
        type="button"
        aria-label={playing ? "Pause" : "Play"}
        onClick={togglePlay}
        className="absolute inset-0 z-10 w-full h-full bg-transparent"
        style={{ WebkitTapHighlightColor: "transparent" }}
      />

      {/* Play/pause flash icon */}
      {showIcon && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm">
            {(showIcon as any) === "play"
              ? <Play className="size-8 fill-white text-white ml-1" />
              : <Pause className="size-8 fill-white text-white" />
            }
          </div>
        </div>
      )}

      {/* Bottom-left info — z-30 so it sits above the tap area */}
      <div
        className="pointer-events-none absolute left-4 right-20 z-30"
        style={{ bottom: "calc(6rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="flex items-center gap-2">
          <img src={video.avatar} alt="" className="size-8 rounded-full object-cover" />
          <span className="text-[14px] font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]">{video.creator}</span>
        </div>
        <h2 className="mt-1.5 text-[14px] font-semibold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]">{video.title}</h2>
        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-zinc-200">{video.desc}</p>
      </div>

      {/* Right-side actions — z-30 so buttons work above tap area */}
      <div
        className="absolute right-3 z-30 flex flex-col items-center gap-5"
        style={{ bottom: "calc(6rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {/* Avatar → profile; + badge → follow */}
        <div className="relative">
          <Link
            to="/profile/$handle"
            params={{ handle: creatorHandle }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={video.avatar} alt="" className="size-10 rounded-full border-2 border-white object-cover" />
          </Link>
          {!isFollowing && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); store.toggleFollow(creatorHandle); }}
              className="absolute -bottom-1.5 left-1/2 flex h-[18px] w-[18px] -translate-x-1/2 items-center justify-center rounded-full bg-red-500 text-white"
            >
              <Plus className="size-3" />
            </button>
          )}
        </div>

        {/* Like */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setLikedLocal(v => !v); store.toggleLike(video.id); }}
          className="flex flex-col items-center gap-1"
        >
          <Heart className={cn("size-7", likedLocal ? "fill-red-500 text-red-500" : "text-white")} />
          <span className="text-[11px] text-white">{video.likes}</span>
        </button>

        {/* Comment */}
        <button type="button" onClick={(e) => e.stopPropagation()} className="flex flex-col items-center gap-1">
          <MessageCircle className="size-7 text-white" />
          <span className="text-[11px] text-white">{video.comments}</span>
        </button>

        {/* Save */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); setSavedLocal(v => !v); store.toggleSave(video.id); }}
          className="flex flex-col items-center gap-1"
        >
          <Bookmark className={cn("size-7", savedLocal ? "fill-yellow-400 text-yellow-400" : "text-white")} />
        </button>

        {/* Share */}
        <button type="button" onClick={(e) => e.stopPropagation()} className="flex flex-col items-center gap-1">
          <Share2 className="size-7 text-white" />
        </button>
      </div>
    </div>
  );
}

function Home() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [activeIndex, setActiveIndex] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!auth.loading && !auth.user) {
      void navigate({ to: "/signup" });
    } else if (!auth.loading && auth.user && !auth.user.onboarded) {
      void navigate({ to: "/onboarding" });
    }
  }, [auth.loading, auth.user]);

  if (auth.loading || !auth.user) return null;

  // IntersectionObserver to track which card is visible
  useEffect(() => {
    const container = feedRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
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
    const cards = container.querySelectorAll("[data-card]");
    cards.forEach(c => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  return (
    // Simple full-height layout — no position:fixed trickery that breaks layout
    <div className="relative bg-black" style={{ height: "100dvh", overflow: "hidden" }}>
      <div
        className="mx-auto bg-black"
        style={{ height: "100dvh", maxWidth: 430, overflow: "hidden" }}
      >
        {/* Snap scroll feed */}
        <div
          ref={feedRef}
          className="snap-y snap-mandatory overscroll-none"
          style={{ height: "100dvh", overflowY: "scroll" }}
        >
          {AI_VIDEOS.map((video, i) => (
            <div key={video.id} data-card="" style={{ height: "100dvh" }}>
              <VideoCard video={video} active={i === activeIndex} />
            </div>
          ))}
        </div>

        <BottomNav />
      </div>
    </div>
  );
}
