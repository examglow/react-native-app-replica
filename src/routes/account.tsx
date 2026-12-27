import { createFileRoute } from "@tanstack/react-router";

import { ProfileView } from "@/components/profile-view";
import { Missing } from "@/components/reelmark";
import { ME, personByHandle } from "@/lib/data";

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "Your account — Reelmark" },
      { name: "description", content: "Your Reelmark profile: the films you watched, saved and posted about." },
      { property: "og:title", content: "Your account — Reelmark" },
      { property: "og:description", content: "Your Reelmark profile: the films you watched, saved and posted about." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { tab } = Route.useSearch();
  const me = personByHandle(ME);
  return me ? <ProfileView person={me} tab={tab} self /> : <Missing what="profile" />;
}
