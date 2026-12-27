import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Screen } from "@/components/reelmark";
import { movieById, movies } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/post")({
  validateSearch: (search: Record<string, unknown>): { film?: string } =>
    typeof search["film"] === "string" ? { film: search["film"] } : {},
  head: () => ({
    meta: [
      { title: "New post — Reelmark" },
      { name: "description", content: "Log a film you watched or add one to your watchlist and share it with friends." },
      { property: "og:title", content: "New post — Reelmark" },
      { property: "og:description", content: "Log a film you watched or add one to your watchlist and share it with friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostPage,
});

function PostPage() {
  const { film } = Route.useSearch();
  const navigate = useNavigate();
  const { addPost } = useStore();
  const [movieId, setMovieId] = useState(film && movieById(film) ? film : "");
  const [kind, setKind] = useState<"logged" | "watchlist">("logged");
  const [note, setNote] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movieId) {
      toast("Pick a film first");
      return;
    }
    addPost(movieId, kind, note.trim());
    toast("Posted to your feed");
    void navigate({ to: "/", search: { tab: "friends" } });
  };

  return (
    <Screen nav>
      <PageHeader title="New Post" />
      <form onSubmit={submit} className="space-y-6 px-5">
        <fieldset>
          <legend className="mb-3 text-[15px] font-medium">Choose a film</legend>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5">
            {movies.map((movie) => (
              <button
                key={movie.id}
                type="button"
                aria-pressed={movieId === movie.id}
                aria-label={movie.title}
                onClick={() => setMovieId(movie.id)}
                className={cn(
                  "w-24 shrink-0 rounded-md border-2 p-0.5",
                  movieId === movie.id ? "border-primary" : "border-transparent opacity-70",
                )}
              >
                <img src={movie.poster} alt="" loading="lazy" className="aspect-2/3 w-full rounded-sm object-cover" />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-2.5">
          {(
            [
              ["logged", "I watched it"],
              ["watchlist", "Add to watchlist"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
              className={cn(
                "h-11 rounded-md border text-[15px] font-medium",
                kind === value ? "border-primary bg-primary/15" : "border-border bg-secondary",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="block text-[15px] font-medium">
          Your thoughts
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={280}
            rows={4}
            placeholder="What did you think?"
            className="mt-3 w-full rounded-md border border-border bg-card p-3 text-[15px] font-normal outline-hidden placeholder:text-muted-foreground focus:border-ring"
          />
        </label>

        <button type="submit" className="h-12 w-full rounded-md bg-primary text-[16px] font-medium text-primary-foreground">
          Post
        </button>
      </form>
    </Screen>
  );
}
