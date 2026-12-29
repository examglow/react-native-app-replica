import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";

import { ProfileView } from "@/components/profile-view";
import { Missing } from "@/components/reelmark";

export const Route = createFileRoute("/profile/$handle")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: ({ params }) => ({
    meta: [
      { title: `@${params.handle} — Tiko` },
      { property: "og:title", content: `@${params.handle} on Tiko` },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: ProfilePage,
  notFoundComponent: () => <Missing what="profile" />,
  errorComponent: ({ error }: ErrorComponentProps) => {
    console.error(error);
    return <Missing what="profile" />;
  },
});

function ProfilePage() {
  const { handle } = Route.useParams();
  const { tab } = Route.useSearch();

  // Real data is loaded directly from PostgreSQL inside ProfileView
  const placeholder = {
    handle,
    name: handle,
    short: handle,
    verified: false,
    films: 0,
    following: 0,
    followers: 0,
    taste: [] as never[],
    watched: [] as string[],
    watchlist: [] as string[],
  };

  return <ProfileView person={placeholder} tab={tab} />;
}
