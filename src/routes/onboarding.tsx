import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";

import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [{ title: "Pick Your Interests — AIVid" }],
  }),
  component: OnboardingPage,
});

const CATEGORIES = [
  { id: "horror", label: "Horror", img: "https://images.unsplash.com/photo-1535016120720-40c646be5580?w=300&q=70" },
  { id: "comedy", label: "Comedy", img: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=300&q=70" },
  { id: "romance", label: "Romance", img: "https://images.unsplash.com/photo-1518621736915-f3b1c41bfd00?w=300&q=70" },
  { id: "survival", label: "Survival", img: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=300&q=70" },
  { id: "marriage", label: "Marriage", img: "https://images.unsplash.com/photo-1529636798458-92182e662485?w=300&q=70" },
  { id: "sci-fi", label: "Sci-Fi", img: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=300&q=70" },
  { id: "action", label: "Action", img: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=300&q=70" },
  { id: "documentary", label: "Documentary", img: "https://images.unsplash.com/photo-1492724441997-5dc865305da7?w=300&q=70" },
];

function OnboardingPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (!auth.loading && !auth.user) {
      void navigate({ to: "/signup" });
    } else if (!auth.loading && auth.user && auth.user.onboarded) {
      void navigate({ to: "/" });
    }
  }, [auth.loading, auth.user]);

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleContinue() {
    auth.updateUser({ preferences: selected, onboarded: false });
    void navigate({ to: "/setup-profile" });
  }

  return (
    <div className="bg-black min-h-screen flex flex-col" style={{ maxWidth: 430, margin: "0 auto" }}>
      {/* Header */}
      <div className="flex flex-col items-center mt-16 px-8">
        <h1 className="text-white text-[22px] font-bold text-center">What do you love?</h1>
        <p className="text-zinc-400 text-[13px] text-center mt-2">
          Pick your interests and we'll personalise your feed.
        </p>
      </div>

      {/* Grid */}
      <div
        className="grid gap-3 px-5 mt-8 pb-32"
        style={{ gridTemplateColumns: "1fr 1fr" }}
      >
        {CATEGORIES.map((cat) => {
          const isSelected = selected.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => toggle(cat.id)}
              className="relative overflow-hidden rounded-2xl"
              style={{ height: 120 }}
            >
              {/* Background image */}
              <img
                src={cat.img}
                alt={cat.label}
                className="absolute inset-0 w-full h-full object-cover"
              />
              {/* Dark overlay */}
              <div className="absolute inset-0 bg-black/50" />

              {/* Selected border */}
              {isSelected && (
                <div className="absolute inset-0 rounded-2xl border-2 border-red-500 pointer-events-none" />
              )}

              {/* Checkmark badge */}
              {isSelected && (
                <div className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500">
                  <Check className="size-4 text-white" strokeWidth={3} />
                </div>
              )}

              {/* Label */}
              <span className="absolute inset-0 flex items-center justify-center text-white font-bold text-[15px]">
                {cat.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Fixed Continue button */}
      <div
        className="fixed bottom-0 left-1/2 w-full px-5"
        style={{
          maxWidth: 430,
          transform: "translateX(-50%)",
          paddingBottom: "calc(2.5rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <button
          type="button"
          onClick={handleContinue}
          disabled={selected.length === 0}
          className="h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white disabled:opacity-50"
        >
          {selected.length > 0 ? `Continue (${selected.length} selected)` : "Continue"}
        </button>
      </div>
    </div>
  );
}
