import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth/complete")({
  validateSearch: (s: Record<string, unknown>) =>
    typeof s["session"] === "string" ? { session: s["session"] } : {},
  component: AuthCompletePage,
});

function AuthCompletePage() {
  const { session } = Route.useSearch();
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!session) {
      void navigate({ to: "/signup" });
      return;
    }
    try {
      const data = JSON.parse(atob(decodeURIComponent(session)));
      // Check if this Google user already exists (has onboarded before)
      const existing = auth.getGoogleUser?.(data.userId);
      if (existing) {
        auth.setSession(existing);
        void navigate({ to: existing.onboarded ? "/" : "/onboarding" });
      } else {
        auth.setSession(data);
        void navigate({ to: "/onboarding" });
      }
    } catch {
      void navigate({ to: "/signup", search: { error: "google_failed" } });
    }
  }, [session]);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <img src="/logo.png?v=2" alt="Tiko" className="size-16 rounded-2xl object-cover" />
        <p className="text-white text-[16px]">Signing you in…</p>
      </div>
    </div>
  );
}
