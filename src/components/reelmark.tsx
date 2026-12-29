import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, Bell, CircleUser, Compass, House, Plus, Star } from "lucide-react";
import type { ReactNode } from "react";

import { type Person } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Shared top padding matching Discover + 4px down, respecting safe-area once. */
export const HEADER_TOP_STYLE = {
  paddingTop: "calc(2.75rem + env(safe-area-inset-top, 0px))",
} as const;

export function LogoMark({ className }: { className?: string }) {
  return <img src="/logo.png?v=2" alt="Tiko" className={cn("size-7 rounded-md object-cover", className)} />;
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[22px] font-semibold tracking-tight">
      <LogoMark className="size-7" />
      Tiko
    </span>
  );
}

/** A screen at phone width; `nav` leaves room for the floating bottom bar. */
export function Screen({ children, nav = false }: { children: ReactNode; nav?: boolean }) {
  return (
    <div
      className={cn("relative mx-auto min-h-dvh w-full max-w-[430px]", nav && "pb-28")}
      style={{ backgroundColor: "var(--tiko-bg, #000000)" }}
    >
      {children}
      {nav ? <BottomNav /> : null}
    </div>
  );
}

const navItems = [
  { to: "/", label: "Home", icon: House, fill: true },
  { to: "/search", label: "Discover", icon: Compass, fill: false },
  { to: "/post", label: "Post", icon: Plus, fill: false },
  { to: "/notifications", label: "Inbox", icon: Bell, fill: true },
  { to: "/account", label: "Me", icon: CircleUser, fill: false },
] as const;

export function BottomNav() {
  const { unread } = useStore();
  return (
    <nav
      aria-label="Main"
      className="z-40"
      style={{
        position: "fixed",
        left: "50%",
        bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
        transform: "translate3d(-50%, 0, 0)",
        WebkitTransform: "translate3d(-50%, 0, 0)",
        willChange: "transform",
        maxWidth: "calc(100vw - 1.5rem)",
      }}
    >
      <div
        className="flex items-center gap-1 rounded-full border border-white/10 bg-black/65 px-2 py-2 shadow-2xl backdrop-blur-2xl"
        style={{
          WebkitBackdropFilter: "blur(24px)",
        }}
      >
        {navItems.map(({ to, label, icon: Icon, fill }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true, includeSearch: false }}
            activeProps={{ className: "text-white bg-white/15" }}
            inactiveProps={{ className: "text-zinc-400 hover:text-white" }}
            className="relative flex flex-col items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-medium transition-all"
          >
            <span className="relative">
              <Icon className="size-5" {...(fill ? { fill: "currentColor" } : {})} />
              {to === "/notifications" && unread > 0 ? (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] rounded-full bg-red-500 px-1 text-center text-[9px] leading-4 font-semibold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              ) : null}
            </span>
            <span>{label}</span>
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

export const tabClass = (active: boolean) =>
  cn(
    "relative shrink-0 pb-3 text-[17px] whitespace-nowrap transition-colors",
    active
      ? "font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
      : "text-muted-foreground hover:text-foreground",
  );

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header
      className="flex items-center justify-between px-5 pb-4"
      style={HEADER_TOP_STYLE}
    >
      <h1 className="text-[22px] font-semibold tracking-tight text-white">{title}</h1>
      {children}
    </header>
  );
}

export function Missing({ what }: { what: string }) {
  return (
    <Screen>
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="text-lg font-medium text-white">We couldn't find that {what}.</p>
        <Link to="/" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          Back to Home
        </Link>
      </div>
    </Screen>
  );
}

/** Shimmer skeleton block */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn("animate-pulse rounded-md bg-zinc-800", className)} style={style} />;
}

/** Full profile page skeleton */
export function ProfileSkeleton() {
  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-black">
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="px-4 pt-3">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="-mt-10 size-20 rounded-full" />
        </div>
        <div className="mt-4 flex gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <Skeleton className="h-5 w-8" />
              <Skeleton className="h-3 w-10" />
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-3">
          <Skeleton className="h-9 w-32 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
        <div className="mt-6 flex gap-8 border-b border-zinc-800 pb-2.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-12" />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-0.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="rounded-sm" style={{ aspectRatio: "9/16" }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Feed skeleton — single card placeholder */
export function FeedSkeleton() {
  return (
    <div className="mx-auto max-w-[430px] bg-black" style={{ height: "100dvh" }}>
      <Skeleton className="h-full w-full rounded-none" />
    </div>
  );
}

/** Notifications skeleton */
export function NotificationsSkeleton() {
  return (
    <div className="mx-auto min-h-screen max-w-[430px] space-y-3 bg-black px-5" style={HEADER_TOP_STYLE}>
      <Skeleton className="mb-4 h-6 w-36" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-zinc-800 py-3">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-12 w-9 rounded-sm" />
        </div>
      ))}
    </div>
  );
}

/** Discover skeleton */
export function DiscoverSkeleton() {
  return (
    <div className="mx-auto min-h-screen max-w-[430px] space-y-4 bg-black px-4" style={HEADER_TOP_STYLE}>
      <Skeleton className="h-11 w-full rounded-full" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="rounded-2xl" style={{ aspectRatio: "4/3" }} />
        ))}
      </div>
    </div>
  );
}

/** Watchlist skeleton */
export function WatchlistSkeleton() {
  return (
    <div className="mx-auto min-h-screen max-w-[430px] space-y-4 bg-black px-4" style={HEADER_TOP_STYLE}>
      <Skeleton className="mb-4 h-6 w-32" />
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="rounded-lg" style={{ aspectRatio: "16/9" }} />
        ))}
      </div>
    </div>
  );
}
