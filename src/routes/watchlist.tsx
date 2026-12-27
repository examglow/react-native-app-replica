import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Screen, WatchlistSkeleton } from "@/components/reelmark";
import { videoById } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/watchlist")({
  head: () => ({
    meta: [
      { title: "Saved Videos — AIVid" },
      { name: "description", content: "The AI videos you saved and watched on AIVid." },
      { property: "og:title", content: "Saved Videos — AIVid" },
      { property: "og:description", content: "The AI videos you saved and watched on AIVid." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WatchlistPage,
});

const TABS = [
  ["saved", "Saved"],
  ["history", "Watch History"],
] as const;

function WatchlistPage() {
  const store = useStore();
  const [tab, setTab] = useState<"saved" | "history">("saved");
  const [history, setHistory] = useState<string[]>(store.watchHistory);
  const [loading, setLoading] = useState(true);
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, []);
  if (loading) return <WatchlistSkeleton />;

  const savedIds = store.saved.filter((id) => videoById(id));
  const savedList = (savedIds.length > 0 ? savedIds : ["v1", "v3", "v6"])
    .flatMap((id) => videoById(id) ?? []);

  return (
    <Screen nav>
      <header className="px-5 pt-6 pb-3">
        <h1 className="text-[20px] font-semibold text-white">Saved Videos</h1>
      </header>

      <nav aria-label="Saved sections" className="flex border-b border-zinc-800">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              "flex-1 pb-2.5 text-center text-[14px] font-medium transition-colors",
              tab === key
                ? "border-b-2 border-white text-white"
                : "border-b-2 border-transparent text-zinc-400 hover:text-white",
            )}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "saved" ? (
        <div className="grid grid-cols-2 gap-3 px-4 pt-4">
          {savedList.map((video) => (
            <div key={video.id}>
              <div className="aspect-video overflow-hidden rounded-lg">
                <img src={video.thumb} alt={video.title} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <p className="mt-1.5 line-clamp-2 text-[12px] text-white">{video.title}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4">
          <div className="flex items-center justify-end py-3">
            <button
              type="button"
              onClick={() => setHistory([])}
              className="text-[13px] font-medium text-red-500 hover:text-red-400"
            >
              Clear History
            </button>
          </div>
          {history.length > 0 ? (
            <ul>
              {history.flatMap((id) => videoById(id) ?? []).map((video) => (
                <li key={video.id} className="flex items-center gap-3 border-b border-zinc-800 py-3">
                  <div className="w-28 shrink-0 overflow-hidden rounded-md">
                    <img src={video.thumb} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[14px] font-medium text-white">{video.title}</p>
                    <p className="mt-1 text-[12px] text-zinc-400">{video.creator}</p>
                    <p className="text-[12px] text-zinc-500">{video.views} views</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-10 text-center text-[14px] text-zinc-500">Nothing watched yet.</p>
          )}
        </div>
      )}
    </Screen>
  );
}
