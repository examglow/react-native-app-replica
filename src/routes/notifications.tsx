import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Avatar, NotificationsSkeleton, PageHeader, Screen } from "@/components/reelmark";
import { movieById, notices, personByHandle } from "@/lib/data";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Reelmark" },
      { name: "description", content: "Likes, follows and comments from your friends on Reelmark." },
      { property: "og:title", content: "Notifications — Reelmark" },
      { property: "og:description", content: "Likes, follows and comments from your friends on Reelmark." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { clearUnread } = useStore();
  const [loading, setLoading] = useState(true);
  useEffect(() => { clearUnread(); const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t); }, [clearUnread]);
  if (loading) return <NotificationsSkeleton />;
  return (
    <Screen nav>
      <PageHeader title="Notifications" />
      <ul className="space-y-2 px-5">
        {notices.map((notice) => {
          const person = personByHandle(notice.user);
          const movie = notice.movieId ? movieById(notice.movieId) : undefined;
          if (!person) return null;
          return (
            <li key={notice.id} className="flex items-center gap-3 border-b border-zinc-800 py-3">
              <Link to="/profile/$handle" params={{ handle: person.handle }} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar person={person} />
                <span className="min-w-0 text-[14px]">
                  <b className="font-medium">{person.name}</b> {notice.text}
                  <span className="block text-[12.5px] text-muted-foreground">{notice.time}</span>
                </span>
              </Link>
              {movie ? (
                <Link to="/movie/$id" params={{ id: movie.id }} aria-label={movie.title} className="shrink-0">
                  <img src={movie.poster} alt="" loading="lazy" className="aspect-2/3 w-10 rounded-sm object-cover" />
                </Link>
              ) : null}
            </li>
          );
        })}
      </ul>
    </Screen>
  );
}
