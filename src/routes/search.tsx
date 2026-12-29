import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, Play, Search as SearchIcon, X } from "lucide-react";
import { useEffect, useState } from "react";

import { BackButton, BottomNav, DiscoverSkeleton, HEADER_TOP_STYLE } from "@/components/reelmark";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Discover — Tiko" },
      { name: "description", content: "Browse AI video categories and real creators on Tiko." },
      { property: "og:title", content: "Discover — Tiko" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DiscoverPage,
});

const CATEGORIES = [
  { label: "Art", img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=70" },
  { label: "Music", img: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&q=70" },
  { label: "Science", img: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&q=70" },
  { label: "Gaming", img: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=400&q=70" },
  { label: "Tech", img: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=400&q=70" },
  { label: "Animals", img: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=400&q=70" },
  { label: "Space", img: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=400&q=70" },
  { label: "Comedy", img: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=400&q=70" },
];

type Creator = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  videos_count: number;
  followers_count: number;
};

type VideoItem = {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string;
  media_type?: "video" | "image";
  creator_handle: string;
  view_count: number;
};

function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [creators, setCreators] = useState<Creator[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      Promise.all([
        api.getCreators(query.trim()),
        api.feed({ q: query.trim(), category: selectedCategory }),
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
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, selectedCategory]);

  if (loading) return <DiscoverSkeleton />;

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-black pb-28">
      {/* Header */}
      <header
        className="flex items-center justify-between px-4 pb-4"
        style={HEADER_TOP_STYLE}
      >
        <BackButton className="text-white" />
        <h1 className="text-[18px] font-bold text-white">Discover</h1>
        <span className="size-10" />
      </header>

      {/* Search bar */}
      <div className="px-4 pb-5">
        <label className="flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-3">
          <SearchIcon className="size-5 shrink-0 text-zinc-500" />
          <input
            type="search"
            aria-label="Search videos and creators"
            placeholder="Search videos, creators..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="text-zinc-500">
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      {/* Category grid */}
      <div className="grid grid-cols-2 gap-3 px-4">
        {CATEGORIES.map(({ label, img }) => {
          const active = selectedCategory === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setSelectedCategory(active ? "" : label)}
              className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-2xl border-2 transition-colors",
                active ? "border-red-500" : "border-transparent",
              )}
            >
              <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
              <span className="absolute bottom-0 left-0 px-3 pb-3 text-[15px] font-bold text-white">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active filter chip */}
      {selectedCategory && (
        <div className="mt-4 flex items-center gap-2 px-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-[12px] font-medium text-white">
            {selectedCategory}
            <button type="button" onClick={() => setSelectedCategory("")}>
              <X className="size-3.5" />
            </button>
          </span>
        </div>
      )}

      {/* Real videos */}
      <section className="px-4 pt-7">
        <h2 className="pb-3 text-[16px] font-bold text-white">
          {selectedCategory ? `${selectedCategory} Posts` : query ? "Matching Posts" : "Latest Posts"}
        </h2>
        {videos.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-zinc-500">No posts found.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {videos.map((v) => {
              const isImg = v.media_type === "image";
              const validThumb =
                v.thumbnail_url &&
                !v.thumbnail_url.startsWith("blob:") &&
                !v.thumbnail_url.endsWith(".mp4") &&
                !v.thumbnail_url.endsWith(".webm");
              return (
                <Link key={v.id} to="/" search={{ v: v.id }} className="block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-zinc-950">
                    {validThumb ? (
                      <img src={v.thumbnail_url} alt={v.title} className="h-full w-full object-contain" />
                    ) : isImg ? (
                      <img src={v.video_url} alt={v.title} className="h-full w-full object-contain" />
                    ) : (
                      <video
                        src={`${v.video_url}#t=0.1`}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-contain"
                      />
                    )}
                    {!isImg && (
                      <Play className="pointer-events-none absolute top-2 right-2 size-4 fill-white/80 text-white/80" />
                    )}
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">
                      <Eye className="size-3" />
                      {v.view_count}
                    </span>
                  </div>
                  {v.title && !["untitled", "untitled video", "photo post"].includes(v.title.trim().toLowerCase()) ? (
                    <p className="mt-1.5 truncate text-[13px] font-medium text-white">{v.title}</p>
                  ) : null}
                  <p className="mt-1 truncate text-[11px] text-zinc-500">@{v.creator_handle}</p>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Real creators */}
      <section className="pt-8">
        <h2 className="px-4 pb-3 text-[16px] font-bold text-white">Creators</h2>
        {creators.length === 0 ? (
          <p className="px-4 text-[13px] text-zinc-500">No creators yet.</p>
        ) : (
          <div className="no-scrollbar flex gap-5 overflow-x-auto px-4">
            {creators.map((person) => (
              <Link
                key={person.id}
                to="/profile/$handle"
                params={{ handle: person.handle }}
                className="flex w-16 shrink-0 flex-col items-center gap-2"
              >
                {person.avatar ? (
                  <img
                    src={person.avatar}
                    alt={person.name}
                    loading="lazy"
                    className="size-14 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-14 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                    {(person.name || person.handle || "?").charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="w-full truncate text-center text-[12px] text-white">
                  @{person.handle}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <BottomNav />
    </div>
  );
}
