import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { ProfileView } from "@/components/profile-view";
import { Missing, ProfileSkeleton } from "@/components/reelmark";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "My Account — Tiko" },
      { property: "og:title", content: "My Account — Tiko" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { tab } = Route.useSearch();

  useEffect(() => {
    if (!auth.loading && !auth.user) void navigate({ to: "/signup" });
  }, [auth.loading, auth.user]);

  if (auth.loading) return <ProfileSkeleton />;
  if (!auth.user) return null;

  // Build a person-shaped object from real auth user — no hardcoded data
  const me = {
    handle: auth.user.handle || "",
    name: auth.user.name || "",
    short: (auth.user.name || "").split(" ")[0] || "You",
    ...(auth.user.avatar ? { avatar: auth.user.avatar } : {}),
    ...(auth.user.bio ? { bio: auth.user.bio } : {}),
    verified: false,
    films: 0,
    following: 0,
    followers: 0,
    taste: [] as never[],
    watched: [] as string[],
    watchlist: [] as string[],
  };

  return <ProfileView person={me} tab={tab} self />;
}
