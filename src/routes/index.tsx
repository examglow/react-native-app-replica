import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { PostCard } from "@/components/post-card";
import { Avatar, Logo, PosterTile, Screen, Stars, tabClass } from "@/components/reelmark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ME, friends, movies } from "@/lib/data";
import { useStore } from "@/lib/store";

const TABS = [
  ["for-you", "For You"],
  ["friends", "Friends"],
  ["following", "Following"],
  ["trending", "Trending"],
  ["explore", "Explore"],
] as const;

// No og:image here, so hosting can supply the project's social preview.
export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "Reelmark — See what your friends are watching" },
      { name: "description", content: "Your Reelmark feed: films your friends logged, watchlists they built and what's trending." },
      { property: "og:title", content: "Reelmark — See what your friends are watching" },
      { property: "og:description", content: "Films your friends logged, watchlists they built and what's trending." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const search = Route.useSearch();
  const tab = TABS.some(([key]) => key === search.tab) ? search.tab : "friends";
  const { posts, following } = useStore();
  const [kind, setKind] = useState("all");

  const visible = posts.filter((post) => {
    if (kind !== "all" && post.kind !== kind) return false;
    if (tab === "following") return post.user === ME || following.includes(post.user);
    return post.user === ME || post.tabs.includes(tab ?? "friends");
  });
  const ranked = [...movies].sort((a, b) => b.rating - a.rating);

  return (
    <Screen nav>
      <header className="flex items-center justify-between px-5 pt-6 pb-5">
        <h1>
          <Logo />
        </h1>
        <Link to="/search" aria-label="Search" className="flex size-10 items-center justify-center">
          <Search className="size-6" />
        </Link>
      </header>

      <div className="flex items-start gap-5 border-b border-border pl-5">
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Filter feed" className="shrink-0 pt-0.5">
            <SlidersHorizontal className="size-6" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={kind} onValueChange={setKind}>
              <DropdownMenuRadioItem value="all">All activity</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="logged">Logged films</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="watchlist">Watchlists</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <nav aria-label="Feed" className="no-scrollbar flex min-w-0 gap-6 overflow-x-auto pr-5">
          {TABS.map(([key, label]) => (
            <Link key={key} to="/" search={{ tab: key }} className={tabClass(tab === key)}>
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <section aria-label="Friends" className="no-scrollbar flex gap-4 overflow-x-auto px-5 pt-6 pb-2">
        <Link to="/post" className="flex shrink-0 flex-col items-center gap-2 text-[13px]">
          <span className="flex size-[62px] items-center justify-center rounded-full border border-foreground/70 bg-card">
            <Plus className="size-6" />
          </span>
          Add
        </Link>
        {friends.map((person) => (
          <Link
            key={person.handle}
            to="/profile/$handle"
            params={{ handle: person.handle }}
            className="flex shrink-0 flex-col items-center gap-2 text-[13px]"
          >
            <Avatar person={person} size={62} ring />
            {person.short}
          </Link>
        ))}
      </section>

      <div className="space-y-4 px-5 pt-4">
        {tab === "trending" ? (
          <ol className="space-y-3">
            {ranked.map((movie, i) => (
              <li key={movie.id}>
                <Link
                  to="/movie/$id"
                  params={{ id: movie.id }}
                  className="flex items-center gap-4 rounded-lg border border-border bg-card p-3"
                >
                  <span className="w-6 text-center text-xl font-semibold text-muted-foreground">{i + 1}</span>
                  <img src={movie.poster} alt="" loading="lazy" className="aspect-2/3 w-14 rounded-sm object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">
                      {movie.title} ({movie.year})
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">{movie.genres.join(" • ")}</span>
                  </span>
                  <Stars value={movie.rating} />
                </Link>
              </li>
            ))}
          </ol>
        ) : tab === "explore" ? (
          <div className="grid grid-cols-3 gap-x-3 gap-y-5">
            {movies.map((movie) => (
              <PosterTile key={movie.id} movie={movie} />
            ))}
          </div>
        ) : visible.length > 0 ? (
          visible.map((post) => <PostCard key={post.id} post={post} />)
        ) : (
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-[15px]">Nothing here yet.</p>
            <Link to="/search" className="mt-3 inline-block text-[14px] font-medium text-primary">
              Find people to follow
            </Link>
          </div>
        )}
      </div>
    </Screen>
  );
}
