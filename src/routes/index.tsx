import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Heart, MessageCircle, Music, Plus, Share2 } from "lucide-react";
import { useState } from "react";

import { BottomNav } from "@/components/reelmark";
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

const CATEGORIES = ["All", "Art", "Music", "Science", "Gaming", "Tech"] as const;
type Category = (typeof CATEGORIES)[number];

function ActionButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} className="flex flex-col items-center gap-1 text-white">
      {children}
    </button>
  );
}

function VideoCard({ video }: { video: Video }) {
  const store = useStore();
  const [likedLocal, setLikedLocal] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const creatorHandle = video.creator.replace("@", "");
  const isFollowing = store.following.includes(creatorHandle);

  return (
    <section className="relative snap-start h-screen w-full overflow-hidden bg-black">
      <img src={video.thumb} alt={video.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
      <div className="absolute top-0 right-0 h-40 w-40 bg-gradient-to-b from-transparent to-black/60" />

      <div className="absolute bottom-24 left-4 right-16">
        <div className="flex items-center gap-2">
          <img src={video.avatar} alt="" loading="lazy" className="size-8 rounded-full object-cover" />
          <span className="text-[15px] font-bold text-white">{video.creator}</span>
        </div>
        <h2 className="mt-2 text-[15px] font-semibold text-white">{video.title}</h2>
        <p className="mt-1 line-clamp-2 text-[12px] text-zinc-300">{video.desc}</p>
        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-white">
          <Music className="size-3.5" />
          <span className="truncate">Original Sound — {video.creator}</span>
        </p>
      </div>

      <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5">
        <ActionButton label={likedLocal ? "Unlike" : "Like"}>
          <span
            role="button"
            tabIndex={0}
            aria-pressed={likedLocal}
            onClick={() => {
              setLikedLocal((v) => !v);
              store.toggleLike(video.id);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                setLikedLocal((v) => !v);
                store.toggleLike(video.id);
              }
            }}
          >
            <Heart className={cn("size-7", likedLocal ? "fill-red-600 text-red-600" : "text-white")} />
          </span>
          <span className="text-[11px] text-white">{video.likes}</span>
        </ActionButton>

        <ActionButton label="Comments">
          <MessageCircle className="size-7 text-white" />
          <span className="text-[11px] text-white">{video.comments}</span>
        </ActionButton>

        <ActionButton label={savedLocal ? "Remove from saved" : "Save"}>
          <span
            role="button"
            tabIndex={0}
            aria-pressed={savedLocal}
            onClick={() => {
              setSavedLocal((v) => !v);
              store.toggleSave(video.id);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                setSavedLocal((v) => !v);
                store.toggleSave(video.id);
              }
            }}
          >
            <Bookmark className={cn("size-7", savedLocal ? "fill-yellow-400 text-yellow-400" : "text-white")} />
          </span>
        </ActionButton>

        <ActionButton label="Share">
          <Share2 className="size-7 text-white" />
        </ActionButton>

        <button
          type="button"
          aria-label={isFollowing ? `Unfollow ${video.creator}` : `Follow ${video.creator}`}
          onClick={() => store.toggleFollow(creatorHandle)}
          className="relative"
        >
          <img src={video.avatar} alt="" loading="lazy" className="size-9 rounded-full object-cover" />
          {!isFollowing ? (
            <span className="absolute -bottom-1.5 left-1/2 flex size-4 -translate-x-1/2 items-center justify-center rounded-full bg-green-500 text-white">
              <Plus className="size-3" />
            </span>
          ) : null}
        </button>
      </div>
    </section>
  );
}

function Home() {
  const [activeCategory, setActiveCategory] = useState<Category>("All");
  const videos =
    activeCategory === "All" ? AI_VIDEOS : AI_VIDEOS.filter((v) => v.category === activeCategory);

  return (
    <div className="relative h-screen overflow-hidden bg-black">
      <div className="relative mx-auto h-screen w-full max-w-[430px] overflow-hidden">
        <span className="fixed top-3 left-4 z-50 text-[20px] font-extrabold text-red-600 select-none">AIVid</span>

        <div className="no-scrollbar fixed top-10 left-0 right-0 z-40 flex gap-2 overflow-x-auto bg-gradient-to-b from-black/80 to-transparent px-4 py-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-[13px] transition-colors",
                activeCategory === cat
                  ? "font-semibold text-white after:mt-1 after:block after:h-0.5 after:bg-white"
                  : "text-zinc-400 hover:text-white",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="h-screen snap-y snap-mandatory overflow-y-scroll">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>

        <BottomNav />
      </div>
    </div>
  );
}
