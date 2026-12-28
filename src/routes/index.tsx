import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Plus, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { BottomNav, FeedSkeleton } from "@/components/reelmark";
import { AI_VIDEOS, type Video } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AIVid — Watch AI Videos" },
      { name: "description", content: "Discover and watch the best AI-generated videos." },
      { property: "og:title", content: "AIVid — Watch AI Videos" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

// Each card: full viewport height, video background, TikTok-style overlay
function VideoCard({ video, active }: { video: Video; active: boolean }) {
  const store = useStore();
  const [likedLocal, setLikedLocal] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const creatorHandle = video.creator.replace("@", "");
  const isFollowing = store.following.includes(creatorHandle);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Play/pause based on whether this card is the visible one
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active) {
      el.play().catch(() => {/* autoplay blocked — user must tap */});
    } else {
      el.pause();
      el.currentTime = 0;
    }
  }, [active]);

  return (
    <section
      className="relative snap-start w-full shrink-0 overflow-hidden bg-black"
      style={{ height: "100svh" }}
    >
      {/* Full-bleed video — covers entire viewport including status bar */}
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.thumb}
        loop
        muted
        playsInline
        preload="metadata"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ top: 0, left: 0 }}
      />

      {/* Bottom-to-top gradient so text is readable */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent pointer-events-none" />
      {/* Top gradient covers status bar area */}
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

      {/* Bottom-left info — above nav bar + safe area */}
      <div
        className="absolute left-4 right-20 pointer-events-none"
        style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="flex items-center gap-2">
          <img src={video.avatar} alt="" className="size-8 rounded-full object-cover" />
          <span className="text-[14px] font-bold text-white drop-shadow-md">{video.creator}</span>
        </div>
        <h2 className="mt-1.5 text-[14px] font-semibold text-white drop-shadow-md">{video.title}</h2>
        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-zinc-200">{video.desc}</p>
      </div>

      {/* Right-side actions */}
      <div
        className="absolute right-3 flex flex-col items-center gap-5"
        style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {/* Avatar → profile link; + badge → follow */}
        <div className="relative">
          <Link
            to="/profile/$handle"
            params={{ handle: creatorHandle }}
            aria-label={`${video.creator}'s profile`}
          >
            <img src={video.avatar} alt="" className="size-10 rounded-full border-2 border-white object-cover" />
          </Link>
          {!isFollowing && (
            <button
              type="button"
              aria-label={`Follow ${video.creator}`}
              onClick={() => store.toggleFollow(creatorHandle)}
              className="absolute -bottom-1.5 left-1/2 flex h-[18px] w-[18px] -translate-x-1/2 items-center justify-center rounded-full bg-red-500 text-white"
            >
              <Plus className="size-3" />
            </button>
          )}
        </div>

        {/* Like */}
        <button
          type="button"
          aria-pressed={likedLocal}
          onClick={() => { setLikedLocal(v => !v); store.toggleLike(video.id); }}
          className="flex flex-col items-center gap-1"
        >
          <Heart className={cn("size-7 drop-shadow-md", likedLocal ? "fill-red-500 text-red-500" : "text-white")} />
          <span className="text-[11px] text-white drop-shadow-md">{video.likes}</span>
        </button>

        {/* Comment */}
        <button type="button" className="flex flex-col items-center gap-1">
          <MessageCircle className="size-7 text-white drop-shadow-md" />
          <span className="text-[11px] text-white drop-shadow-md">{video.comments}</span>
        </button>

        {/* Save */}
        <button
          type="button"
          aria-pressed={savedLocal}
          onClick={() => { setSavedLocal(v => !v); store.toggleSave(video.id); }}
          className="flex flex-col items-center gap-1"
        >
          <Bookmark className={cn("size-7 drop-shadow-md", savedLocal ? "fill-yellow-400 text-yellow-400" : "text-white")} />
        </button>

        {/* Share */}
        <button type="button" className="flex flex-col items-center gap-1">
          <Share2 className="size-7 text-white drop-shadow-md" />
        </button>
      </div>
    </section>
  );
}

function Home() {
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, []);

  // Track which card is visible via IntersectionObserver
  useEffect(() => {
    if (loading) return;
    const cards = feedRef.current?.querySelectorAll("section");
    if (!cards) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Array.from(cards).indexOf(entry.target as HTMLElement);
            if (idx !== -1) setActiveIndex(idx);
          }
        }
      },
      { threshold: 0.6 }
    );
    cards.forEach(c => observer.observe(c));
    return () => observer.disconnect();
  }, [loading]);

  if (loading) {
    return (
      // Use position:fixed so skeleton also sits behind status bar
      <div className="fixed inset-0 bg-black" style={{ maxWidth: 430, left: "50%", transform: "translateX(-50%)" }}>
        <FeedSkeleton />
        <BottomNav />
      </div>
    );
  }

  return (
    // position:fixed on the outer wrapper is the key — it makes the
    // content start at y=0 of the physical screen (behind iPhone status bar)
    // rather than at the safe-area-inset-top
    <div
      className="fixed inset-0 bg-black overflow-hidden"
      style={{ maxWidth: 430, left: "50%", transform: "translateX(-50%)" }}
    >
      <div
        ref={feedRef}
        className="h-full snap-y snap-mandatory overflow-y-scroll overscroll-none"
        style={{ scrollSnapType: "y mandatory" }}
      >
        {AI_VIDEOS.map((video, i) => (
          <VideoCard key={video.id} video={video} active={i === activeIndex} />
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
