import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, Bell, Check, CircleUser, Heart, House, Plus, SquarePlus, Star } from "lucide-react";
import type { ReactNode } from "react";

import { type Movie, type Person } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 20" className={className} aria-hidden="true" fill="currentColor">
      <path d="M0 0h6l3 4.5L12 0h6v20l-4.5-5.5L9 20l-4.5-5.5L0 20z" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[22px] font-semibold tracking-tight">
      <LogoMark className="h-6 w-auto" />
      Reelmark
    </span>
  );
}

/** A screen at phone width; `nav` leaves room for the floating bottom bar. */
export function Screen({ children, nav = false }: { children: ReactNode; nav?: boolean }) {
  return (
    <div className={cn("relative mx-auto min-h-dvh w-full max-w-[430px] bg-black", nav && "pb-28")}>
      {children}
      {nav ? <BottomNav /> : null}
    </div>
  );
}

const navItems = [
  { to: "/", label: "Home", icon: House, fill: true },
  { to: "/watchlist", label: "Watchlist", icon: Heart, fill: true },
  { to: "/post", label: "Post", icon: SquarePlus, fill: false },
  { to: "/notifications", label: "Notifications", icon: Bell, fill: true },
  { to: "/account", label: "Account", icon: CircleUser, fill: false },
] as const;

export function BottomNav() {
  const { unread } = useStore();
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2"
    >
      <div className="flex items-center gap-1 rounded-full border border-white/10 bg-zinc-900/90 px-3 py-2 shadow-2xl backdrop-blur-xl">
        {navItems.map(({ to, label, icon: Icon, fill }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true, includeSearch: false }}
            activeProps={{ className: "text-white bg-white/15 rounded-full" }}
            inactiveProps={{ className: "text-zinc-400 hover:text-white" }}
            className="relative flex flex-col items-center gap-0.5 rounded-full px-3.5 py-2 text-[10px] font-medium transition-all"
            aria-label={label}
          >
            <span className="relative">
              <Icon className="size-5" {...(fill ? { fill: "currentColor" } : {})} />
              {to === "/notifications" && unread > 0 ? (
                <span className="absolute -top-1.5 -right-2 rounded-full bg-primary px-1 text-[9px] leading-4 font-semibold text-primary-foreground">
                  {unread}
                </span>
              ) : null}
            </span>
            <span className="hidden sm:block">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function Verified({ className }: { className?: string }) {
  return (
    <BadgeCheck
      aria-label="Verified"
      className={cn("size-[18px] shrink-0 fill-verified text-background", className)}
    />
  );
}

export function Avatar({ person, size = 44, ring = false }: { person: Person; size?: number; ring?: boolean }) {
  const inner = person.avatar ? (
    <img src={person.avatar} alt={person.name} width={size} height={size} loading="lazy" className="size-full rounded-full object-cover" />
  ) : (
    <span className="flex size-full items-center justify-center rounded-full bg-surface text-sm font-semibold">
      {person.name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2)}
    </span>
  );
  return (
    <span
      style={{ width: size, height: size }}
      className={cn("block shrink-0 rounded-full", ring && "border-2 border-primary p-[2px]")}
    >
      {inner}
    </span>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px]">
      <Star className="size-3.5 fill-star text-star" />
      {value.toFixed(1)}
    </span>
  );
}

export function BackButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (router.history.canGoBack() ? router.history.back() : router.navigate({ to: "/" }))}
      className={cn("flex size-10 items-center justify-center rounded-full", className)}
    >
      <ArrowLeft className="size-6" />
    </button>
  );
}

/** A poster that opens its film, with an add-to-list button and the rating under it. */
export function PosterTile({ movie }: { movie: Movie }) {
  const { myList, toggleMyList } = useStore();
  const inList = myList.includes(movie.id);
  return (
    <div className="min-w-0">
      <div className="relative">
        <Link to="/movie/$id" params={{ id: movie.id }} aria-label={`${movie.title} (${movie.year})`}>
          <img src={movie.poster} alt="" loading="lazy" className="aspect-2/3 w-full rounded-md object-cover" />
        </Link>
        <button
          type="button"
          aria-label={inList ? `Remove ${movie.title} from My List` : `Add ${movie.title} to My List`}
          aria-pressed={inList}
          onClick={() => toggleMyList(movie.id)}
          className="absolute top-1.5 left-1.5 flex size-7 items-center justify-center rounded-full bg-background/50 backdrop-blur-sm"
        >
          {inList ? <Check className="size-4 text-primary" /> : <Plus className="size-4" />}
        </button>
      </div>
      <Link to="/movie/$id" params={{ id: movie.id }} className="mt-2 block">
        <Stars value={movie.rating} />
        <span className="mt-1 block truncate text-[13px] uppercase">
          {movie.title} ({movie.year})
        </span>
      </Link>
    </div>
  );
}

export const tabClass = (active: boolean) =>
  cn(
    "relative shrink-0 pb-3 text-[17px] whitespace-nowrap transition-colors",
    active
      ? "font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
      : "text-muted-foreground hover:text-foreground",
  );

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex items-center justify-between px-5 pt-6 pb-4">
      <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
      {children}
    </header>
  );
}

export function Missing({ what }: { what: string }) {
  return (
    <Screen>
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="text-lg font-medium">We couldn't find that {what}.</p>
        <Link to="/" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Back to Home
        </Link>
      </div>
    </Screen>
  );
}
