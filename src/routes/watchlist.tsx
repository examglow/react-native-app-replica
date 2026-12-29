import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { PageHeader, Screen } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/watchlist")({
  head: () => ({
    meta: [{ title: "Library — Tiko" }],
  }),
  component: WatchlistPage,
});

type FeedVideo = {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string;
  media_type?: "video" | "image";
  view_count: number;
  creator_handle: string;
  saved_by_user: number;
  liked_by_user: number;
};

const TABS = [
  ["saved", "Saved"],
  ["liked", "Liked"],
] as const;

function WatchlistPage() {
  const auth = useAuth();
  const [tab, setTab] = useState<"saved" | "liked">("saved");
  const [saved, setSaved] = useState<FeedVideo[]>([]);
  const [liked, setLiked] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.user) {
      setLoading(false);
      return;
    }
    api
      .feed()
      .then((all: FeedVideo[]) => {
        if (!Array.isArray(all)) {
          setLoading(false);
          return;
        }
        setSaved(all.filter((v) => v.saved_by_user === 1));
        setLiked(all.filter((v) => v.liked_by_user === 1));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [auth.user?.userId]);

  const list = tab === "saved" ? saved : liked;

  return (
    <Screen nav>
      <PageHeader title="Library" />

      <nav className="flex border-b border-zinc-800">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as "saved" | "liked")}
            className={cn(
              "flex-1 border-b-2 pb-2.5 text-center text-[14px] font-medium transition-colors",
              tab === key
                ? "border-white text-white"
                : "border-transparent text-zinc-400 hover:text-white",
            )}
          >
            {label}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 px-4 pt-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-video rounded-lg bg-zinc-800" />
              <div className="mt-2 h-3 w-3/4 rounded bg-zinc-800" />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="pt-16 text-center text-[14px] text-zinc-500">
          {tab === "saved" ? "No saved videos yet." : "No liked videos yet."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4 pt-4 pb-8">
          {list.map((video) => {
            const validThumb =
              video.thumbnail_url &&
              !video.thumbnail_url.startsWith("blob:") &&
              !video.thumbnail_url.endsWith(".mp4") &&
              !video.thumbnail_url.endsWith(".webm");
            return (
              <Link key={video.id} to="/" search={{ v: video.id }} className="block">
                <div className="aspect-video overflow-hidden rounded-lg bg-zinc-950">
                  {validThumb ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : video.media_type === "image" ? (
                    <img
                      src={video.video_url}
                      alt={video.title}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <video
                      src={`${video.video_url}#t=0.1`}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
                {video.title && !["untitled", "untitled video", "photo post"].includes(video.title.trim().toLowerCase()) ? (
                  <p className="mt-1.5 line-clamp-2 text-[12px] text-white">{video.title}</p>
                ) : null}
                <p className="mt-1 text-[11px] text-zinc-500">@{video.creator_handle}</p>
              </Link>
            );
          })}
        </div>
      )}
    </Screen>
  );
}
