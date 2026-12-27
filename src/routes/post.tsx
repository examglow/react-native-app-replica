import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronRight, Video } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { BackButton, Screen } from "@/components/reelmark";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/post")({
  head: () => ({
    meta: [
      { title: "New Video — AIVid" },
      { name: "description", content: "Upload a video and share it with your followers." },
      { property: "og:title", content: "New Video — AIVid" },
      { property: "og:description", content: "Upload a video and share it with your followers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostPage,
});

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "relative h-6 w-10 rounded-full transition-colors",
        on ? "bg-red-600" : "bg-zinc-700",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-5 rounded-full bg-white transition-all",
          on ? "left-[18px]" : "left-0.5",
        )}
      />
    </button>
  );
}

function PostPage() {
  const navigate = useNavigate();
  const [caption, setCaption] = useState("");
  const [allowComments, setAllowComments] = useState(true);
  const [saveToDevice, setSaveToDevice] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Video posted!");
    void navigate({ to: "/" });
  };

  return (
    <Screen nav>
      <form onSubmit={submit} className="flex min-h-[calc(100dvh-7rem)] flex-col">
        <header className="flex items-center justify-between px-4 pt-6 pb-4">
          <BackButton />
          <h1 className="text-[16px] font-semibold text-white">New Video</h1>
          <button type="submit" className="text-[15px] font-semibold text-red-500">
            Post
          </button>
        </header>

        <div className="flex-1 px-5">
          <button
            type="button"
            onClick={() => toast("Video upload isn't available yet.", { description: "Pick a file in the mobile app." })}
            className="flex h-56 w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-zinc-700"
          >
            <Video className="size-12 text-zinc-500" />
            <span className="text-[14px] text-zinc-400">Tap to upload video</span>
          </button>

          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={150}
            rows={3}
            placeholder="Add a caption..."
            className="mt-4 w-full resize-none bg-transparent text-[15px] text-white outline-hidden placeholder:text-zinc-500"
          />

          <div className="mt-2">
            <div className="flex items-center justify-between border-b border-zinc-800 py-3">
              <span className="text-[15px] text-white">Who can watch</span>
              <span className="flex items-center gap-1 text-[13px] text-zinc-400">
                Everyone
                <ChevronRight className="size-4" />
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-zinc-800 py-3">
              <span className="text-[15px] text-white">Allow comments</span>
              <Toggle on={allowComments} onClick={() => setAllowComments((v) => !v)} label="Allow comments" />
            </div>
            <div className="flex items-center justify-between border-b border-zinc-800 py-3">
              <span className="text-[15px] text-white">Save to device</span>
              <Toggle on={saveToDevice} onClick={() => setSaveToDevice((v) => !v)} label="Save to device" />
            </div>
          </div>
        </div>

        <div className="px-5 pt-6 pb-6">
          <button
            type="submit"
            className="h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white"
          >
            Post
          </button>
        </div>
      </form>
    </Screen>
  );
}
