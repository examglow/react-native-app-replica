import { createFileRoute, Link } from "@tanstack/react-router";

import { PageHeader, PosterTile, Screen } from "@/components/reelmark";
import { movieById } from "@/lib/data";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/watchlist")({
  head: () => ({
    meta: [
      { title: "Watchlist — Reelmark" },
      { name: "description", content: "The films you saved to watch next on Reelmark." },
      { property: "og:title", content: "Watchlist — Reelmark" },
      { property: "og:description", content: "The films you saved to watch next on Reelmark." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WatchlistPage,
});

function WatchlistPage() {
  const { myList } = useStore();
  const films = myList.flatMap((id) => movieById(id) ?? []);
  return (
    <Screen nav>
      <PageHeader title="Watchlist" />
      <div className="px-5">
        {films.length > 0 ? (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5">
            {films.map((movie) => (
              <PosterTile key={movie.id} movie={movie} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-[15px]">Your watchlist is empty.</p>
            <Link to="/search" className="mt-3 inline-block text-[14px] font-medium text-primary">
              Find a film to add
            </Link>
          </div>
        )}
      </div>
    </Screen>
  );
}
