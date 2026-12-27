import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { CircleCheck, Clapperboard, EllipsisVertical, Plus, Check, Share, Star, ThumbsUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Avatar, BackButton, Missing, Screen, tabClass } from "@/components/reelmark";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ME, friends, movieById, personByHandle, reviews } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const SECTIONS = [
  ["cast", "Top Cast & Crew"],
  ["media", "Media"],
  ["reviews", "User Reviews"],
] as const;

const PLATFORM_LINKS: Record<string, { href: string; className: string }> = {
  Netflix: { href: "https://www.netflix.com", className: "font-extrabold tracking-wide text-primary uppercase" },
  "Prime Video": { href: "https://www.primevideo.com", className: "font-semibold text-verified lowercase" },
  "Apple TV": { href: "https://tv.apple.com", className: "font-semibold text-background" },
};

export const Route = createFileRoute("/movie/$id")({
  validateSearch: (search: Record<string, unknown>): { section?: string } =>
    typeof search["section"] === "string" ? { section: search["section"] } : {},
  loader: ({ params }) => {
    const movie = movieById(params.id);
    if (!movie) throw notFound();
    return { movie };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.movie.title} (${loaderData.movie.year}) — Reelmark` },
          { name: "description", content: loaderData.movie.synopsis.slice(0, 155) },
          { property: "og:title", content: `${loaderData.movie.title} (${loaderData.movie.year}) — Reelmark` },
          { property: "og:description", content: loaderData.movie.synopsis.slice(0, 155) },
          { property: "og:type", content: "video.movie" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Film not found — Reelmark" }, { name: "robots", content: "noindex" }],
  }),
  component: MoviePage,
  notFoundComponent: () => <Missing what="film" />,
  errorComponent: ({ error }: ErrorComponentProps) => {
    console.error(error);
    return <Missing what="film" />;
  },
});

function MoviePage() {
  const { movie } = Route.useLoaderData();
  const search = Route.useSearch();
  const section = SECTIONS.some(([key]) => key === search.section) ? search.section : "cast";
  const store = useStore();
  const [expanded, setExpanded] = useState(false);
  const [rating, setRating] = useState(false);

  const inList = store.myList.includes(movie.id);
  const watched = store.watched.includes(movie.id);
  const myStars = store.ratings[movie.id] ?? 0;
  const movieReviews = reviews.filter((r) => r.movieId === movie.id);
  const me = personByHandle(ME);
  const watchers = friends.filter((p) => p.watched.includes(movie.id));
  const share = () => toast("Link copied", { description: `${movie.title} is ready to share.` });
  const action = "flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-secondary text-[16px] font-medium";

  return (
    <Screen>
      <div className="relative">
        <img
          src={movie.poster}
          alt={`${movie.title} artwork`}
          fetchPriority="high"
          className="h-[460px] w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/40 via-transparent via-50% to-background" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-5">
          <BackButton />
          <div className="flex items-center">
            <button type="button" aria-label="Share" onClick={share} className="flex size-10 items-center justify-center">
              <Share className="size-6" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="More options" className="flex size-10 items-center justify-center">
                <EllipsisVertical className="size-6" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to="/post" search={{ film: movie.id }}>Post about this film</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/watchlist">Open my watchlist</Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={share}>Copy link</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <div className="relative -mt-28 px-5 pb-12">
        <h1 className="text-[32px] leading-tight font-medium tracking-tight">
          {movie.title} ({movie.year})
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[14px]">
          <span className="rounded-xs bg-star px-1 text-[11px] leading-4 font-extrabold text-background">IMDb</span>
          {movie.rating.toFixed(1)} / 10 • {movie.runtime} • {movie.cert} • {movie.year}
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-[14px]">
          <span className="rounded-sm border border-border px-2 py-0.5 text-[12px]">{movie.age}</span>
          {movie.genres.join(" • ")}
        </p>
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[14px]">
          Available on:
          {movie.platforms.map((name) => {
            const link = PLATFORM_LINKS[name];
            return link ? (
              <a
                key={name}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className={cn("rounded-full bg-foreground px-2.5 py-0.5 text-[11px]", link.className)}
              >
                {name}
              </a>
            ) : null;
          })}
        </p>

        <a
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.title} ${movie.year} trailer`)}`}
          target="_blank"
          rel="noreferrer"
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-md bg-linear-to-b from-primary to-primary-glow text-[16px] font-medium text-primary-foreground"
        >
          <Clapperboard className="size-5" />
          Trailer
        </a>
        <div className="mt-2.5 grid grid-cols-3 gap-2.5">
          <button type="button" aria-pressed={inList} onClick={() => store.toggleMyList(movie.id)} className={action}>
            {inList ? <Check className="size-5 text-primary" /> : <Plus className="size-5" />}
            My List
          </button>
          <button type="button" aria-pressed={watched} onClick={() => store.toggleWatched(movie.id)} className={action}>
            <CircleCheck className={cn("size-5", watched && "text-primary")} />
            Watched
          </button>
          <button type="button" onClick={() => setRating(true)} className={action}>
            <ThumbsUp className={cn("size-5", myStars > 0 && "fill-primary text-primary")} />
            {myStars > 0 ? `${myStars}/5` : "Rate"}
          </button>
        </div>

        <p className={cn("mt-4 text-[14.5px] leading-[1.5]", !expanded && "line-clamp-3")}>{movie.synopsis}</p>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 ml-auto block text-[14px] font-medium"
        >
          {expanded ? "Show Less" : "Read More"}
        </button>
        <p className="mt-3 text-[14.5px]">Director: {movie.director}</p>

        <nav aria-label="Film sections" className="no-scrollbar mt-6 flex gap-6 overflow-x-auto">
          {SECTIONS.map(([key, label]) => (
            <Link
              key={key}
              to="/movie/$id"
              params={{ id: movie.id }}
              search={{ section: key }}
              replace
              resetScroll={false}
              className={tabClass(section === key)}
            >
              {label}
            </Link>
          ))}
        </nav>

        {section === "cast" ? (
          <ul className="mt-4 grid grid-cols-3 gap-2">
            {movie.cast.map((member) => (
              <li key={member.name} className="rounded-md border border-border bg-card px-1.5 py-3 text-center">
                {member.photo ? (
                  <img src={member.photo} alt="" loading="lazy" className="mx-auto size-14 rounded-full object-cover" />
                ) : (
                  <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-surface text-sm font-semibold">
                    {member.name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2)}
                  </span>
                )}
                <p className="mt-2 truncate text-[13px] font-medium">{member.name}</p>
                <p className="truncate text-[11.5px] text-muted-foreground">{member.role}</p>
              </li>
            ))}
          </ul>
        ) : section === "media" ? (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <img src={movie.poster} alt={`${movie.title} still`} loading="lazy" className="aspect-video w-full rounded-md object-cover object-top" />
            <img src={movie.poster} alt={`${movie.title} still`} loading="lazy" className="aspect-video w-full rounded-md object-cover object-bottom" />
            <img src={movie.poster} alt={`${movie.title} poster`} loading="lazy" className="col-span-2 aspect-video w-full rounded-md object-cover" />
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {myStars > 0 && me ? (
              <li className="rounded-md border border-border bg-card p-3">
                <ReviewHead name="You" stars={myStars} avatar={<Avatar person={me} size={32} />} />
              </li>
            ) : null}
            {movieReviews.map((review) => {
              const person = personByHandle(review.user);
              if (!person) return null;
              return (
                <li key={review.user} className="rounded-md border border-border bg-card p-3">
                  <Link to="/profile/$handle" params={{ handle: person.handle }}>
                    <ReviewHead name={person.name} stars={review.stars} avatar={<Avatar person={person} size={32} />} />
                  </Link>
                  <p className="mt-2 text-[14px] leading-[1.45]">{review.text}</p>
                </li>
              );
            })}
            {movieReviews.length === 0 && myStars === 0 ? (
              <li className="rounded-md border border-border bg-card p-4 text-center text-[14px] text-muted-foreground">
                No reviews yet. Tap Rate to add the first one.
              </li>
            ) : null}
          </ul>
        )}

        <h2 className="mt-7 text-[17px] font-medium">Friends Who Watched</h2>
        {watchers.length > 0 ? (
          <ul className="no-scrollbar mt-3 flex gap-4 overflow-x-auto">
            {watchers.map((person) => (
              <li key={person.handle}>
                <Link
                  to="/profile/$handle"
                  params={{ handle: person.handle }}
                  className="flex flex-col items-center gap-1.5 text-[12.5px]"
                >
                  <Avatar person={person} size={52} ring />
                  {person.short}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[14px] text-muted-foreground">None of your friends have logged this yet.</p>
        )}
      </div>

      <Dialog open={rating} onOpenChange={setRating}>
        <DialogContent className="max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Rate {movie.title}</DialogTitle>
            <DialogDescription>Tap a star to save your rating.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => {
                  store.rate(movie.id, n);
                  setRating(false);
                  toast(`You rated ${movie.title} ${n}/5`);
                }}
              >
                <Star className={cn("size-9", n <= myStars ? "fill-star text-star" : "text-muted-foreground")} />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </Screen>
  );
}

function ReviewHead({ name, stars, avatar }: { name: string; stars: number; avatar: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2.5">
      {avatar}
      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{name}</span>
      <span className="flex shrink-0 gap-0.5" aria-label={`${stars} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} className={cn("size-3.5", n <= stars ? "fill-star text-star" : "text-muted-foreground")} />
        ))}
      </span>
    </span>
  );
}
