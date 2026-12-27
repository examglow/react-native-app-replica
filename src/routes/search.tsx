import { createFileRoute } from "@tanstack/react-router";
import { Search as SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { BackButton, DiscoverSkeleton } from "@/components/reelmark";
import { friends } from "@/lib/data";

export const Route = createFileRoute("/search")({
  head: () => ({
    meta: [
      { title: "Discover — AIVid" },
      { name: "description", content: "Browse AI video categories and popular creators." },
      { property: "og:title", content: "Discover — AIVid" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DiscoverPage,
});

const CATEGORIES = [
  { label: "Trending", color: "from-red-600", img: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&q=70" },
  { label: "Art & Design", color: "from-purple-600", img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=70" },
  { label: "Music", color: "from-blue-600", img: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&q=70" },
  { label: "Science", color: "from-green-600", img: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&q=70" },
  { label: "Gaming", color: "from-orange-600", img: "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=400&q=70" },
  { label: "Tech", color: "from-cyan-600", img: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=400&q=70" },
  { label: "Animals", color: "from-yellow-600", img: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=400&q=70" },
  { label: "Space", color: "from-indigo-600", img: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=400&q=70" },
];

function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);
  if (loading) return <DiscoverSkeleton />;

  return (
    <div className="min-h-screen bg-black pb-28">
      {/* Header */}
      <header className="flex items-center justify-between px-4 pt-10 pb-4">
        <BackButton className="text-white" />
        <h1 className="text-[18px] font-bold text-white">Discover</h1>
        <span />
      </header>

      {/* Search bar */}
      <div className="px-4 pb-6">
        <label className="flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-3">
          <SearchIcon className="size-5 shrink-0 text-zinc-500" />
          <input
            type="search"
            aria-label="Search AI videos and creators"
            placeholder="Search AI videos, creators..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
          />
        </label>
      </div>

      {/* Category grid */}
      <div className="grid grid-cols-2 gap-3 px-4">
        {CATEGORIES.map(({ label, img }) => (
          <button
            key={label}
            type="button"
            onClick={() => toast(`Opening ${label} category`)}
            className="aspect-[4/3] relative overflow-hidden rounded-2xl"
          >
            <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <span className="absolute bottom-0 left-0 px-3 pb-3 text-[15px] font-bold text-white">
              {label}
            </span>
          </button>
        ))}
      </div>

      {/* Popular creators */}
      <section className="pt-8">
        <h2 className="px-4 pb-3 text-[16px] font-bold text-white">Popular Creators</h2>
        <div className="no-scrollbar flex gap-5 overflow-x-auto px-4">
          {friends.map((person) => (
            <div key={person.handle} className="flex w-16 shrink-0 flex-col items-center gap-2">
              {person.avatar ? (
                <img
                  src={person.avatar}
                  alt={person.name}
                  loading="lazy"
                  className="size-14 rounded-full object-cover"
                />
              ) : (
                <span className="flex size-14 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                  {person.name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2)}
                </span>
              )}
              <span className="truncate text-[12px] text-white">@{person.handle}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
