import { Link } from "@tanstack/react-router";
import { Bookmark, EllipsisVertical, Heart, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";

import { Avatar, Stars, Verified } from "@/components/reelmark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { movieById, personByHandle, type Post } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function PostCard({ post }: { post: Post }) {
  const store = useStore();
  const person = personByHandle(post.user);
  const films = post.movieIds.flatMap((id) => movieById(id) ?? []);
  const first = films[0];
  if (!person || !first) return null;

  const liked = store.liked.includes(post.id);
  const saved = store.saved.includes(post.id);
  const shared = store.shared.includes(post.id);
  const share = () => {
    store.markShared(post.id);
    toast("Link copied", { description: `${first.title} is ready to share.` });
  };

  return (
    <article className="rounded-lg border border-border bg-card p-4">
      <header className="flex items-start gap-3">
        <Link to="/profile/$handle" params={{ handle: person.handle }} aria-label={`${person.name}'s profile`}>
          <Avatar person={person} ring />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to="/profile/$handle"
            params={{ handle: person.handle }}
            className="flex items-center gap-1.5 text-[17px] font-medium"
          >
            <span className="truncate">{person.name}</span>
            {person.verified ? <Verified /> : null}
          </Link>
          <p className="truncate text-[13px] text-muted-foreground">
            {post.kind === "logged" ? `Just logged ${first.title}` : "Just added watchlist"}
          </p>
        </div>
        <span className="shrink-0 text-[13px] text-muted-foreground">{post.time}</span>
      </header>

      {post.kind === "logged" ? (
        <Link to="/movie/$id" params={{ id: first.id }} className="mt-4 flex gap-3">
          <img src={first.poster} alt="" loading="lazy" className="aspect-2/3 w-[104px] shrink-0 rounded-sm object-cover" />
          <div className="min-w-0 text-[13px]">
            <h3 className="text-[14px]">
              {first.title} ({first.year})
            </h3>
            <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span className="rounded-sm border border-border px-2 py-0.5 text-[12px]">{first.age}</span>
              <Stars value={first.rating} />
              <span>• {first.cert} • {first.runtime}</span>
            </p>
            <p className="mt-2 text-muted-foreground">{first.genres.join(" • ")}</p>
            <p className="mt-2 line-clamp-3 leading-[1.45]">{post.note ?? first.synopsis}</p>
          </div>
        </Link>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-3">
          {films.slice(0, 2).map((film) => (
            <Link key={film.id} to="/movie/$id" params={{ id: film.id }} aria-label={film.title}>
              <img src={film.poster} alt="" loading="lazy" className="aspect-2/3 w-full rounded-sm object-cover" />
            </Link>
          ))}
          <Link
            to="/profile/$handle"
            params={{ handle: person.handle }}
            search={{ tab: "watchlist" }}
            className="flex aspect-2/3 items-end justify-center rounded-sm border border-dashed border-border pb-3 text-[13px] text-muted-foreground hover:text-foreground"
          >
            {post.more ? `${post.more}+ more films` : "See watchlist"}
          </Link>
        </div>
      )}

      <p className="mt-4 text-[13px] text-muted-foreground">
        {post.likes + (liked ? 1 : 0)} Likes&nbsp; {post.comments} Comments&nbsp; {post.shares + (shared ? 1 : 0)} Shared&nbsp;{" "}
        {post.saves + (saved ? 1 : 0)} Saved
      </p>

      <div className="mt-3 flex items-center gap-5">
        <button type="button" aria-label="Like" aria-pressed={liked} onClick={() => store.toggleLike(post.id)}>
          <Heart className={cn("size-6", liked && "fill-primary text-primary")} />
        </button>
        <Link to="/movie/$id" params={{ id: first.id }} search={{ section: "reviews" }} aria-label="Comments">
          <MessageSquare className="size-6" />
        </Link>
        <button type="button" aria-label="Share" onClick={share}>
          <Send className="size-6" />
        </button>
        <button type="button" aria-label="Save" aria-pressed={saved} onClick={() => store.toggleSave(post.id)}>
          <Bookmark className={cn("size-6", saved && "fill-foreground")} />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="More options" className="ml-auto">
            <EllipsisVertical className="size-6" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link to="/profile/$handle" params={{ handle: person.handle }}>View profile</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/movie/$id" params={{ id: first.id }}>View film</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={share}>Copy link</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>
  );
}
