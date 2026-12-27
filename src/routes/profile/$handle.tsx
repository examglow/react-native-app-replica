import { createFileRoute, notFound, type ErrorComponentProps } from "@tanstack/react-router";

import { ProfileView } from "@/components/profile-view";
import { Missing } from "@/components/reelmark";
import { personByHandle } from "@/lib/data";

export const Route = createFileRoute("/profile/$handle")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  loader: ({ params }) => {
    const person = personByHandle(params.handle);
    if (!person) throw notFound();
    return { person };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.person.name} (@${loaderData.person.handle}) — Reelmark` },
          { name: "description", content: `Films ${loaderData.person.name} has watched, saved and reviewed on Reelmark.` },
          { property: "og:title", content: `${loaderData.person.name} on Reelmark` },
          { property: "og:description", content: `Films ${loaderData.person.name} has watched, saved and reviewed.` },
          { property: "og:type", content: "profile" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Profile not found — Reelmark" }, { name: "robots", content: "noindex" }],
  }),
  component: ProfilePage,
  notFoundComponent: () => <Missing what="profile" />,
  errorComponent: ({ error }: ErrorComponentProps) => {
    console.error(error);
    return <Missing what="profile" />;
  },
});

function ProfilePage() {
  const { person } = Route.useLoaderData();
  const { tab } = Route.useSearch();
  return <ProfileView person={person} tab={tab} />;
}
