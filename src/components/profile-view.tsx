import { Link } from "@tanstack/react-router";
import { ChevronRight, EllipsisVertical, Search, Star } from "lucide-react";
import { toast } from "sonner";

import { PostCard } from "@/components/post-card";
import { Avatar, BackButton, PosterTile, Screen, Verified, tabClass } from "@/components/reelmark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { coverImage, movieById, reviews, type Person } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TABS = [
  ["post", "Post"],
  ["watched", "Watched"],
  ["watchlist", "Watchlist"],
  ["reviews", "Reviews"],
] as const;

const tone = { primary: "bg-primary", verified: "bg-verified", star: "bg-star" } as const;

export function ProfileView({ person, tab: rawTab, self = false }: { person: Person; tab: string | undefined; self?: boolean }) {
  const store = useStore();
  const tab = TABS.some(([key]) => key === rawTab) ? rawTab : "watched";
  const isFollowing = store.following.includes(person.handle);
  const ids = (list: string[]) => list.flatMap((id) => movieById(id) ?? []);
  const watched = ids(self ? store.watched : person.watched);
  const watchlist = ids(self ? store.myList : person.watchlist);
  const posts = store.posts.filter((p) => p.user === person.handle);
  const theirReviews = reviews.filter((r) => r.user === person.handle);

  const tabLink = (key: string, label: string, className: string, children?: React.ReactNode) =>
    self ? (
      <Link key={key} to="/account" search={{ tab: key }} replace resetScroll={false} className={className} aria-label={label}>
        {children ?? label}
      </Link>
    ) : (
      <Link
        key={key}
        to="/profile/$handle"
        params={{ handle: person.handle }}
        search={{ tab: key }}
        replace
        resetScroll={false}
        className={className}
        aria-label={label}
      >
        {children ?? label}
      </Link>
    );

  const grid = (films: typeof watched, empty: string) =>
    films.length > 0 ? (
      <div className="grid grid-cols-3 gap-x-3 gap-y-5 rounded-lg border border-border bg-card p-3">
        {films.map((movie) => (
          <PosterTile key={movie.id} movie={movie} />
        ))}
      </div>
    ) : (
      <p className="rounded-lg border border-border bg-card p-5 text-center text-[14px] text-muted-foreground">{empty}</p>
    );

  return (
    <Screen nav={self}>
      <div className="relative">
        <img src={coverImage} alt="" fetchPriority="high" className="h-[170px] w-full object-cover" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-5">
          <BackButton />
          <div className="flex items-center">
            <Link to="/search" aria-label="Search" className="flex size-10 items-center justify-center">
              <Search className="size-6" />
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="More options" className="flex size-10 items-center justify-center">
                <EllipsisVertical className="size-6" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => toast("Profile link copied")}>Copy profile link</DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/">Back to Home</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="px-5">
        <div className="-mt-7 flex items-end justify-between">
          <span className="relative rounded-full bg-background p-0.5">
            <Avatar person={person} size={58} ring />
          </span>
          <div className="flex gap-2 pb-1">
            {self ? (
              <Link to="/post" className="rounded-md bg-primary px-5 py-2 text-[15px] font-medium text-primary-foreground">
                New Post
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  aria-pressed={isFollowing}
                  onClick={() => store.toggleFollow(person.handle)}
                  className={cn(
                    "rounded-md px-5 py-2 text-[15px] font-medium",
                    isFollowing ? "border border-border bg-secondary" : "bg-primary text-primary-foreground",
                  )}
                >
                  {isFollowing ? "Following" : "Follow"}
                </button>
                <button
                  type="button"
                  onClick={() => toast(`Message to ${person.short}`, { description: "Messaging isn't available yet." })}
                  className="rounded-md border border-border bg-secondary px-4 py-2 text-[15px] font-medium"
                >
                  Message
                </button>
              </>
            )}
          </div>
        </div>

        <h1 className="mt-2 flex items-center gap-1.5 text-[20px] font-medium">
          {person.name}
          {person.verified ? <Verified /> : null}
        </h1>
        <p className="text-[13px] text-muted-foreground">@{person.handle}</p>

        <p className="mt-5 flex flex-wrap items-center gap-x-3 text-[16px] text-muted-foreground">
          <span><b className="font-semibold text-foreground">{person.films}</b> Films</span>
          <span className="h-4 w-px bg-border" />
          <span><b className="font-semibold text-foreground">{person.following}</b> Following</span>
          <span className="h-4 w-px bg-border" />
          <span>
            <b className="font-semibold text-foreground">{person.followers + (isFollowing ? 1 : 0)}</b> Follower
          </span>
        </p>

        <nav aria-label="Profile sections" className="no-scrollbar -mx-5 mt-6 flex gap-8 overflow-x-auto border-b border-border px-5">
          {TABS.map(([key, label]) => tabLink(key, label, tabClass(tab === key)))}
        </nav>

        <div className="space-y-4 py-6">
          {tab === "post" ? (
            posts.length > 0 ? (
              posts.map((post) => <PostCard key={post.id} post={post} />)
            ) : (
              <p className="rounded-lg border border-border bg-card p-5 text-center text-[14px] text-muted-foreground">No posts yet.</p>
            )
          ) : tab === "watchlist" ? (
            grid(watchlist, "This watchlist is empty.")
          ) : tab === "reviews" ? (
            theirReviews.length > 0 ? (
              theirReviews.map((review) => {
                const movie = movieById(review.movieId);
                if (!movie) return null;
                return (
                  <Link
                    key={review.movieId}
                    to="/movie/$id"
                    params={{ id: movie.id }}
                    search={{ section: "reviews" }}
                    className="flex gap-3 rounded-lg border border-border bg-card p-3"
                  >
                    <img src={movie.poster} alt="" loading="lazy" className="aspect-2/3 w-16 shrink-0 rounded-sm object-cover" />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium">{movie.title} ({movie.year})</span>
                      <span className="mt-1 flex gap-0.5" aria-label={`${review.stars} out of 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={cn("size-3.5", n <= review.stars ? "fill-star text-star" : "text-muted-foreground")} />
                        ))}
                      </span>
                      <span className="mt-2 block text-[14px] leading-[1.45]">{review.text}</span>
                    </span>
                  </Link>
                );
              })
            ) : (
              <p className="rounded-lg border border-border bg-card p-5 text-center text-[14px] text-muted-foreground">No reviews yet.</p>
            )
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-medium">Taste Profile</h2>
                {tabLink("reviews", "See reviews", "flex size-8 items-center justify-end", <ChevronRight className="size-6" />)}
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-card p-3">
                {person.taste.map((t) => (
                  <div key={t.label} className="rounded-md border border-border bg-surface/50 p-3">
                    <p className="truncate text-[14px]">{t.emoji} {t.label}</p>
                    <p className="mt-3 text-[12px]">{t.pct}%</p>
                    <div className="mt-1.5 h-1 rounded-full bg-secondary">
                      <div className={cn("h-full rounded-full", tone[t.tone])} style={{ width: `${t.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2">
                <h2 className="text-[17px] font-medium">Recently Watched</h2>
                {tabLink("watchlist", "See watchlist", "flex size-8 items-center justify-end", <ChevronRight className="size-6" />)}
              </div>
              {grid(watched, "Nothing watched yet.")}
            </>
          )}
        </div>
      </div>
    </Screen>
  );
}
