import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Music, Plus, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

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

function VideoCard({ video }: { video: Video }) {
  const store = useStore();
  const [likedLocal, setLikedLocal] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const creatorHandle = video.creator.replace("@", "");
  const isFollowing = store.following.includes(creatorHandle);

  return (
    <section
      className="relative snap-start w-full overflow-hidden bg-black"
      style={{ height: "100svh" }}
    >
      {/* Full-bleed image — reaches behind iPhone status bar */}
      <img
        src={video.thumb}
        alt={video.title}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* Bottom gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
      {/* Top gradient — darkens status bar area */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent" />

      {/* Bottom-left info */}
      <div
        className="absolute left-4 right-20 pointer-events-none"
        style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="flex items-center gap-2">
          <img
            src={video.avatar}
            alt=""
            loading="lazy"
            className="size-8 rounded-full object-cover"
          />
          <span className="text-[14px] font-bold text-white drop-shadow">
            {video.creator}
          </span>
        </div>
        <h2 className="mt-1.5 text-[14px] font-semibold text-white drop-shadow">
          {video.title}
        </h2>
        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-zinc-200">
          {video.desc}
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-white/80">
          <Music className="size-3.5 shrink-0" />
          <span className="truncate">Original Sound — {video.creator}</span>
        </p>
      </div>

      {/* Right-side actions */}
      <div
        className="absolute right-3 flex flex-col items-center gap-5"
        style={{ bottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {/* Avatar — tap goes to profile; + badge follows */}
        <div className="relative">
          <Link
            to="/profile/$handle"
            params={{ handle: creatorHandle }}
            aria-label={`View ${video.creator}'s profile`}
          >
            <img
              src={video.avatar}
              alt=""
              loading="lazy"
              className="size-10 rounded-full border-2 border-white object-cover"
            />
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
          aria-label={likedLocal ? "Unlike" : "Like"}
          aria-pressed={likedLocal}
          onClick={() => { setLikedLocal((v) => !v); store.toggleLike(video.id); }}
          className="flex flex-col items-center gap-1"
        >
          <Heart className={cn("size-7 drop-shadow", likedLocal ? "fill-red-500 text-red-500" : "text-white")} />
          <span className="text-[11px] text-white drop-shadow">{video.likes}</span>
        </button>

        {/* Comment */}
        <button type="button" aria-label="Comments" className="flex flex-col items-center gap-1">
          <MessageCircle className="size-7 text-white drop-shadow" />
          <span className="text-[11px] text-white drop-shadow">{video.comments}</span>
        </button>

        {/* Save */}
        <button
          type="button"
          aria-label={savedLocal ? "Unsave" : "Save"}
          aria-pressed={savedLocal}
          onClick={() => { setSavedLocal((v) => !v); store.toggleSave(video.id); }}
          className="flex flex-col items-center gap-1"
        >
          <Bookmark className={cn("size-7 drop-shadow", savedLocal ? "fill-yellow-400 text-yellow-400" : "text-white")} />
        </button>

        {/* Share */}
        <button type="button" aria-label="Share" className="flex flex-col items-center gap-1">
          <Share2 className="size-7 text-white drop-shadow" />
        </button>
      </div>
    </section>
  );
}

function Home() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate brief load then show feed
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="relative bg-black" style={{ height: "100svh" }}>
        <div className="relative mx-auto bg-black" style={{ height: "100svh", maxWidth: 430 }}>
          <FeedSkeleton />
          <BottomNav />
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-black" style={{ height: "100svh" }}>
      <div className="relative mx-auto bg-black" style={{ height: "100svh", maxWidth: 430 }}>
        <div
          className="snap-y snap-mandatory overflow-y-scroll overscroll-none"
          style={{ height: "100svh" }}
        >
          {AI_VIDEOS.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
        <BottomNav />
      </div>
    </div>
  );
}
