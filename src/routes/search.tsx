import { createFileRoute, Link } from "@tanstack/react-router";
import { Search as SearchIcon } from "lucide-react";

import { Avatar, BackButton, Screen, Stars, Verified } from "@/components/reelmark";
import { friends, movies } from "@/lib/data";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  head: () => ({
    meta: [
      { title: "Search — Reelmark" },
      { name: "description", content: "Search Reelmark for films, shows and people to follow." },
      { property: "og:title", content: "Search — Reelmark" },
      { property: "og:description", content: "Search Reelmark for films, shows and people to follow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const term = q.trim().toLowerCase();
  const films = movies.filter((m) => `${m.title} ${m.genres.join(" ")}`.toLowerCase().includes(term));
  const folks = friends.filter((p) => `${p.name} ${p.handle}`.toLowerCase().includes(term));

  return (
    <Screen>
      <header className="flex items-center gap-1 px-3 pt-5 pb-4">
        <BackButton />
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-card px-3">
          <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            type="search"
            aria-label="Search films and people"
            placeholder="Search films and people"
            value={q}
            onChange={(e) => navigate({ to: ".", search: e.target.value ? { q: e.target.value } : {}, replace: true })}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-hidden placeholder:text-muted-foreground"
          />
        </label>
      </header>

      <div className="space-y-6 px-5 pb-10">
        {folks.length > 0 ? (
          <section>
            <h2 className="mb-3 text-[15px] font-medium text-muted-foreground">People</h2>
            <ul className="space-y-2">
              {folks.map((person) => (
                <li key={person.handle}>
                  <Link
                    to="/profile/$handle"
                    params={{ handle: person.handle }}
                    className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
                  >
                    <Avatar person={person} ring />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[15px] font-medium">
                        <span className="truncate">{person.name}</span>
                        {person.verified ? <Verified /> : null}
                      </span>
                      <span className="block text-[13px] text-muted-foreground">@{person.handle}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {films.length > 0 ? (
          <section>
            <h2 className="mb-3 text-[15px] font-medium text-muted-foreground">Films</h2>
            <ul className="space-y-2">
              {films.map((movie) => (
                <li key={movie.id}>
                  <Link
                    to="/movie/$id"
                    params={{ id: movie.id }}
                    className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
                  >
                    <img src={movie.poster} alt="" loading="lazy" className="aspect-2/3 w-12 shrink-0 rounded-sm object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{movie.title} ({movie.year})</span>
                      <span className="block truncate text-[13px] text-muted-foreground">{movie.genres.join(" • ")}</span>
                    </span>
                    <Stars value={movie.rating} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {films.length === 0 && folks.length === 0 ? (
          <p className="pt-10 text-center text-[15px] text-muted-foreground">No results for “{q}”.</p>
        ) : null}
      </div>
    </Screen>
  );
}
