import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, Play, Search, Sparkles, TrendingUp } from "lucide-react";
import { useState } from "react";

import { Screen } from "@/components/reelmark";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AIVid — Watch AI-generated videos" },
      { name: "description", content: "Discover and watch the best AI-generated videos, tutorials, and experiments." },
      { property: "og:title", content: "AIVid — Watch AI-generated videos" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const CATEGORIES = ["All", "Trending", "Art", "Music", "Science", "Gaming", "Tech"] as const;
type Category = (typeof CATEGORIES)[number];

const AI_VIDEOS = [
  {
    id: "v1",
    title: "AI Generates a Cinematic Universe",
    creator: "SynthStudio",
    views: "2.4M",
    duration: "12:38",
    category: "Art",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=12",
  },
  {
    id: "v2",
    title: "Suno AI Composes an Entire Album in Minutes",
    creator: "AIBeats",
    views: "1.1M",
    duration: "8:14",
    category: "Music",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=20",
  },
  {
    id: "v3",
    title: "Neural Network Dreams in 4K",
    creator: "DeepDream Lab",
    views: "876K",
    duration: "5:52",
    category: "Art",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=33",
  },
  {
    id: "v4",
    title: "GPT-5 Plays Chess Against Magnus Carlsen",
    creator: "ChessAI",
    views: "3.8M",
    duration: "22:05",
    category: "Gaming",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=44",
  },
  {
    id: "v5",
    title: "AI Explains Quantum Computing Visually",
    creator: "ScienceAI",
    views: "540K",
    duration: "14:20",
    category: "Science",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=55",
  },
  {
    id: "v6",
    title: "Runway Gen-3 Creates a Full Short Film",
    creator: "RunwayML",
    views: "4.2M",
    duration: "7:33",
    category: "Art",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=60",
  },
  {
    id: "v7",
    title: "Sora Builds a Photorealistic City from Scratch",
    creator: "OpenAI Demos",
    views: "9.1M",
    duration: "3:47",
    category: "Tech",
    trending: true,
    thumb: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=66",
  },
  {
    id: "v8",
    title: "AI Recreates Extinct Animals in Motion",
    creator: "PaleoAI",
    views: "1.7M",
    duration: "10:11",
    category: "Science",
    trending: false,
    thumb: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=600&q=80",
    avatar: "https://i.pravatar.cc/40?img=7",
  },
];

function VideoCard({ video }: { video: (typeof AI_VIDEOS)[number] }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-zinc-900 cursor-pointer">
      {/* Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden">
        <img
          src={video.thumb}
          alt={video.title}
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="flex size-14 items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30">
            <Play className="size-6 fill-white text-white ml-0.5" />
          </div>
        </div>
        {/* Duration badge */}
        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white">
          {video.duration}
        </span>
        {/* Trending badge */}
        {video.trending && (
          <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-rose-500/90 px-2 py-0.5 text-[10px] font-semibold text-white">
            <TrendingUp className="size-3" />
            Trending
          </span>
        )}
      </div>
      {/* Info */}
      <div className="flex gap-3 p-3">
        <img
          src={video.avatar}
          alt={video.creator}
          className="size-9 shrink-0 rounded-full object-cover mt-0.5"
        />
        <div className="min-w-0">
          <p className="line-clamp-2 text-[13px] font-medium leading-snug text-white">{video.title}</p>
          <p className="mt-1 text-[12px] text-zinc-400">{video.creator}</p>
          <p className="text-[11px] text-zinc-500">{video.views} views</p>
        </div>
      </div>
    </div>
  );
}

function FeaturedCard({ video }: { video: (typeof AI_VIDEOS)[number] }) {
  return (
    <div className="relative h-56 w-72 shrink-0 overflow-hidden rounded-2xl cursor-pointer group">
      <img
        src={video.thumb}
        alt={video.title}
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex size-12 items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30">
          <Play className="size-5 fill-white text-white ml-0.5" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <span className="mb-1 inline-block rounded-full bg-violet-500/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {video.category}
        </span>
        <p className="line-clamp-2 text-[13px] font-semibold text-white leading-snug">{video.title}</p>
        <p className="mt-1 text-[11px] text-zinc-300">{video.views} views · {video.duration}</p>
      </div>
    </div>
  );
}

function Home() {
  const [activeCategory, setActiveCategory] = useState<Category>("All");

  const filtered =
    activeCategory === "All"
      ? AI_VIDEOS
      : AI_VIDEOS.filter((v) => v.category === activeCategory);

  const featured = AI_VIDEOS.filter((v) => v.trending).slice(0, 4);

  return (
    <Screen nav>
      {/* Header */}
      <header className="flex items-center justify-between px-5 pt-8 pb-4">
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="size-5 text-violet-400" />
            <span className="text-[22px] font-bold text-white tracking-tight">AIVid</span>
          </div>
          <p className="text-[12px] text-zinc-500 mt-0.5">AI-generated videos only</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/notifications"
            aria-label="Notifications"
            className="flex size-10 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
          >
            <Bell className="size-5" />
          </Link>
          <Link
            to="/search"
            aria-label="Search"
            className="flex size-10 items-center justify-center rounded-full bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
          >
            <Search className="size-5" />
          </Link>
        </div>
      </header>

      {/* Featured horizontal scroll */}
      <section aria-label="Featured">
        <h2 className="px-5 mb-3 text-[13px] font-semibold uppercase tracking-widest text-zinc-500">
          🔥 Featured
        </h2>
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-2">
          {featured.map((v) => (
            <FeaturedCard key={v.id} video={v} />
          ))}
        </div>
      </section>

      {/* Category pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-4">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all",
              activeCategory === cat
                ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
                : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white",
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Video grid */}
      <section aria-label="Videos" className="grid grid-cols-1 gap-4 px-5 pb-4">
        {filtered.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </section>
    </Screen>
  );
}
