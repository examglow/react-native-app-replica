import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  ChevronDown,
  Eye,
  Film,
  Hash,
  Heart,
  Image,
  MessageCircle,
  RefreshCw,
  ScanSearch,
  Shield,
  Smartphone,
  Share2,
  Users,
  Video,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

export const Route = createFileRoute("/post")({
  head: () => ({
    meta: [
      { title: "New Post — AIVid" },
      { property: "og:title", content: "New Post — AIVid" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostPage,
});

// ── Reusable toggle ──────────────────────────────────────────────────────────
function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
        on ? "bg-red-500" : "bg-zinc-700",
      )}
    >
      <span
        className={cn(
          "absolute top-1 size-5 rounded-full bg-white shadow transition-all duration-200",
          on ? "left-[26px]" : "left-1",
        )}
      />
    </button>
  );
}

// ── Setting row ──────────────────────────────────────────────────────────────
function SettingRow({
  icon: Icon,
  label,
  desc,
  right,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  desc: string;
  right: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-zinc-800 py-4">
      <Icon className="mt-0.5 size-5 shrink-0 text-zinc-400" />
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-medium text-white">{label}</p>
        <p className="mt-0.5 text-[12px] leading-snug text-zinc-500">{desc}</p>
      </div>
      <div className="shrink-0 mt-0.5">{right}</div>
    </div>
  );
}

// ── TikTok-style full-screen preview overlay ─────────────────────────────────
function PostPreview({
  media,
  isVideo,
  caption,
  tags,
  onClose,
}: {
  media: string[];
  isVideo: boolean;
  caption: string;
  tags: string[];
  onClose: () => void;
}) {
  const [likedLocal, setLikedLocal] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const primary = media[0];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-8 pb-4">
        <button type="button" aria-label="Close preview" onClick={onClose}>
          <X className="size-6 text-white" />
        </button>
        <span className="text-[16px] font-semibold text-white">Preview</span>
        <span className="size-6" />
      </div>

      {/* Media */}
      <div className="relative flex-1 overflow-hidden">
        {isVideo && primary ? (
          <video
            src={primary}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : primary ? (
          <img src={primary} alt="preview" className="absolute inset-0 h-full w-full object-cover" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />

        {/* Multi-image strip indicator */}
        {media.length > 1 ? (
          <div className="absolute top-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {media.map((_, i) => (
              <span key={i} className={cn("h-1.5 w-1.5 rounded-full", i === 0 ? "bg-white" : "bg-white/40")} />
            ))}
          </div>
        ) : null}

        {/* Bottom-left info */}
        <div className="absolute bottom-6 left-4 right-20 pointer-events-none">
          <div className="flex items-center gap-2">
            <img src="https://i.pravatar.cc/40?img=12" alt="" className="size-8 rounded-full object-cover" />
            <span className="text-[14px] font-bold text-white">@you</span>
          </div>
          {caption ? <p className="mt-1.5 text-[14px] text-white">{caption}</p> : null}
          {tags.length > 0 ? (
            <p className="mt-1 text-[13px] font-medium text-white/90">
              {tags.map((t) => `#${t}`).join(" ")}
            </p>
          ) : null}
        </div>

        {/* Right action column */}
        <div className="absolute right-3 bottom-6 flex flex-col items-center gap-5">
          <button
            type="button"
            aria-label={likedLocal ? "Unlike" : "Like"}
            aria-pressed={likedLocal}
            onClick={() => setLikedLocal((v) => !v)}
            className="flex flex-col items-center gap-1"
          >
            <Heart className={cn("size-7", likedLocal ? "fill-red-500 text-red-500" : "text-white")} />
            <span className="text-[11px] text-white">0 Likes</span>
          </button>
          <button type="button" aria-label="Comments" className="flex flex-col items-center gap-1">
            <MessageCircle className="size-7 text-white" />
            <span className="text-[11px] text-white">0 Comments</span>
          </button>
          <button
            type="button"
            aria-label={savedLocal ? "Unsave" : "Save"}
            aria-pressed={savedLocal}
            onClick={() => setSavedLocal((v) => !v)}
            className="flex flex-col items-center gap-1"
          >
            <Bookmark className={cn("size-7", savedLocal ? "fill-yellow-400 text-yellow-400" : "text-white")} />
          </button>
          <button type="button" aria-label="Share" className="flex flex-col items-center gap-1">
            <Share2 className="size-7 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Who can view slide-up ────────────────────────────────────────────────────
const VISIBILITY = ["Everyone", "Friends only"] as const;
type Visibility = (typeof VISIBILITY)[number];

function WhoCanViewSheet({
  value,
  onChange,
  onClose,
}: {
  value: Visibility;
  onChange: (v: Visibility) => void;
  onClose: () => void;
}) {
  return (
    <>
      {/* backdrop */}
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/60"
      />
      {/* sheet — ~25% of screen height */}
      <div className="fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-2xl bg-zinc-900 pb-8">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-700" />
        <p className="px-5 pt-4 pb-2 text-[15px] font-semibold text-white">Who can view this post</p>
        {VISIBILITY.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => { onChange(opt); onClose(); }}
            className="flex w-full items-center justify-between px-5 py-3.5 text-[14px] text-white hover:bg-white/5"
          >
            {opt}
            {value === opt && <span className="size-2 rounded-full bg-red-500" />}
          </button>
        ))}
      </div>
    </>
  );
}

// ── Shared tag input block ────────────────────────────────────────────────────
function TagInput({
  tags,
  setTags,
}: {
  tags: string[];
  setTags: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const [tagInput, setTagInput] = useState("");

  const addTag = () => {
    const t = tagInput.trim().replace(/^#+/, "");
    if (t && tags.length < 6 && !tags.includes(t)) setTags((p) => [...p, t]);
    setTagInput("");
  };

  return (
    <div className="border-b border-zinc-800 py-3">
      <div className="flex flex-wrap gap-2 mb-2">
        {tags.map((t) => (
          <span
            key={t}
            className="flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-1 text-[13px] text-white"
          >
            #{t}
            <button type="button" onClick={() => setTags((p) => p.filter((x) => x !== t))}>
              <X className="size-3 text-zinc-400" />
            </button>
          </span>
        ))}
      </div>
      {tags.length < 6 && (
        <div className="flex items-center gap-2">
          <Hash className="size-4 text-zinc-500" />
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addTag(); } }}
            onBlur={addTag}
            placeholder="Add hashtag"
            className="flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-zinc-500"
          />
        </div>
      )}
    </div>
  );
}

// ── Picture-post form ────────────────────────────────────────────────────────
function PictureForm({
  selected,
  onBack,
}: {
  selected: string[];
  onBack: () => void;
}) {
  const navigate = useNavigate();
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<Visibility>("Everyone");
  const [showSheet, setShowSheet] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowReuse, setAllowReuse] = useState(true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Post shared!");
    void navigate({ to: "/" });
  };

  return (
    <>
      {showPreview && (
        <PostPreview
          media={selected}
          isVideo={false}
          caption={caption}
          tags={tags}
          onClose={() => setShowPreview(false)}
        />
      )}
      {showSheet && (
        <WhoCanViewSheet value={visibility} onChange={setVisibility} onClose={() => setShowSheet(false)} />
      )}

      <form onSubmit={submit} className="flex min-h-screen flex-col bg-black pb-8">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-10 pb-4">
          <button type="button" onClick={onBack}>
            <X className="size-6 text-white" />
          </button>
          <span className="text-[16px] font-semibold text-white">New Post</span>
          <button type="button" onClick={() => setShowPreview(true)} className="text-[14px] font-semibold text-red-500">
            Preview
          </button>
        </div>

        {/* Selected images strip */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
          {selected.map((src, i) => (
            <img key={i} src={src} alt="" className="h-24 w-24 shrink-0 rounded-lg object-cover" />
          ))}
        </div>

        <div className="flex-1 px-4 space-y-1">
          {/* Caption */}
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Add a caption..."
            className="w-full resize-none bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500 border-b border-zinc-800 pb-3"
          />

          {/* Hashtags */}
          <TagInput tags={tags} setTags={setTags} />

          {/* Who can view */}
          <SettingRow
            icon={Users}
            label="Who can view this post"
            desc="Control who sees your post"
            right={
              <button type="button" onClick={() => setShowSheet(true)} className="flex items-center gap-1 text-[13px] text-zinc-400">
                {visibility}
                <ChevronDown className="size-4" />
              </button>
            }
          />

          <SettingRow
            icon={MessageCircle}
            label="Allow comments"
            desc="Let others comment on this post"
            right={<Toggle on={allowComments} onToggle={() => setAllowComments((v) => !v)} />}
          />

          <SettingRow
            icon={RefreshCw}
            label="Allow reuse of content"
            desc="Let others duet or stitch this post"
            right={<Toggle on={allowReuse} onToggle={() => setAllowReuse((v) => !v)} />}
          />

          <SettingRow
            icon={ScanSearch}
            label="Allow visual search"
            desc="Let this post appear in visual search results"
            right={<Toggle on={allowVisualSearch} onToggle={() => setAllowVisualSearch((v) => !v)} />}
          />
        </div>

        <div className="px-4 pt-6">
          <button type="submit" className="h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white">
            Post
          </button>
        </div>
      </form>
    </>
  );
}

// ── Video-post form ──────────────────────────────────────────────────────────
function VideoForm({
  cover,
  onBack,
}: {
  cover: string;
  onBack: () => void;
}) {
  const navigate = useNavigate();
  const [caption, setCaption] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<Visibility>("Everyone");
  const [showSheet, setShowSheet] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowReuse, setAllowReuse] = useState(true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(true);
  const [highQuality, setHighQuality] = useState(true);
  const [saveToDevice, setSaveToDevice] = useState(false);
  const [audienceControl, setAudienceControl] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cover) { toast.error("No video selected"); return; }
    setSubmitting(true);
    try {
      // cover is a blob URL — we can't upload a blob to DB directly.
      // Store the blob URL as video_url for now; in production this would go to object storage.
      const fullCaption = [caption, ...tags.map(t => `#${t}`)].filter(Boolean).join(" ");
      await api.createVideo({
        title: fullCaption || "Untitled Video",
        description: fullCaption,
        videoUrl: cover,
        thumbnailUrl: cover,
        category: "",
      });
      toast("Video posted!");
      void navigate({ to: "/" });
    } catch {
      toast.error("Failed to post. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {showPreview && (
        <PostPreview
          media={[cover]}
          isVideo
          caption={caption}
          tags={tags}
          onClose={() => setShowPreview(false)}
        />
      )}
      {showSheet && (
        <WhoCanViewSheet value={visibility} onChange={setVisibility} onClose={() => setShowSheet(false)} />
      )}

      <form onSubmit={submit} className="flex min-h-screen flex-col bg-black pb-8">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-10 pb-4">
          <button type="button" onClick={onBack}>
            <X className="size-6 text-white" />
          </button>
          <span className="text-[16px] font-semibold text-white">New Video</span>
          <span className="flex items-center gap-3">
            <button type="button" onClick={() => setShowPreview(true)} className="text-[14px] font-semibold text-red-500">
              Preview
            </button>
            <button type="submit" className="text-[14px] font-semibold text-red-500">Post</button>
          </span>
        </div>

        {/* Cover / edit cover */}
        <div className="relative mx-4 mb-4 aspect-video overflow-hidden rounded-xl">
          <video src={cover} muted playsInline loop className="size-full object-cover" />
          <button
            type="button"
            onClick={() => toast("Cover editing coming soon")}
            className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-[12px] text-white backdrop-blur-sm"
          >
            <Film className="size-3.5" />
            Edit cover
          </button>
        </div>

        <div className="flex-1 px-4 space-y-1">
          {/* Caption */}
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Add a description..."
            className="w-full resize-none bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500 border-b border-zinc-800 pb-3"
          />

          {/* Hashtags */}
          <TagInput tags={tags} setTags={setTags} />

          <SettingRow icon={Users} label="Who can view this post" desc="Control who sees your video"
            right={<button type="button" onClick={() => setShowSheet(true)} className="flex items-center gap-1 text-[13px] text-zinc-400">{visibility}<ChevronDown className="size-4" /></button>}
          />
          <SettingRow icon={MessageCircle} label="Allow comments" desc="Let others comment on your video"
            right={<Toggle on={allowComments} onToggle={() => setAllowComments((v) => !v)} />}
          />
          <SettingRow icon={RefreshCw} label="Allow reuse of content" desc="Let others duet or stitch your video"
            right={<Toggle on={allowReuse} onToggle={() => setAllowReuse((v) => !v)} />}
          />
          <SettingRow icon={ScanSearch} label="Allow visual search" desc="Let your video appear in visual search results"
            right={<Toggle on={allowVisualSearch} onToggle={() => setAllowVisualSearch((v) => !v)} />}
          />
          <SettingRow icon={Eye} label="High quality upload" desc="Upload at the highest resolution available"
            right={<Toggle on={highQuality} onToggle={() => setHighQuality((v) => !v)} />}
          />
          <SettingRow icon={Smartphone} label="Save to device" desc="Automatically save a copy to your camera roll"
            right={<Toggle on={saveToDevice} onToggle={() => setSaveToDevice((v) => !v)} />}
          />
          <SettingRow icon={Shield} label="Audience control" desc="Restrict this video from certain audiences"
            right={<Toggle on={audienceControl} onToggle={() => setAudienceControl((v) => !v)} />}
          />
        </div>

        <div className="px-4 pt-6">
          <button type="submit" className="h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white">
            Post
          </button>
        </div>
      </form>
    </>
  );
}

// ── Main PostPage ────────────────────────────────────────────────────────────
type Step = "permission" | "picture-form" | "video-form";

const PERMISSION_KEY = "aivid_media_access_granted";

function PostPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  // Skip permission screen if user already granted access
  const alreadyGranted = typeof window !== "undefined" && localStorage.getItem(PERMISSION_KEY) === "1";
  const [step, setStep] = useState<Step>(alreadyGranted ? "permission" : "permission");
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  // Track if we should show picker immediately (already granted)
  const [autoOpen, setAutoOpen] = useState(alreadyGranted);

  const onFilesChosen = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const urls = Array.from(files).map((f) => URL.createObjectURL(f));
    const hasVideo = Array.from(files).some((f) => f.type.startsWith("video/"));
    if (hasVideo) {
      const videoUrl = urls.find((_, i) => files[i].type.startsWith("video/")) ?? urls[0];
      setSelectedVideo(videoUrl);
      setSelectedPhotos(urls);
      setStep("video-form");
    } else {
      setSelectedPhotos(urls);
      setSelectedVideo(null);
      setStep("picture-form");
    }
  };

  const handleAllow = () => {
    localStorage.setItem(PERMISSION_KEY, "1");
    fileRef.current?.click();
  };

  // If already granted, open picker immediately on mount
  if (autoOpen) {
    setAutoOpen(false);
    setTimeout(() => fileRef.current?.click(), 100);
  }

  // Hidden file input always rendered
  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept="image/*,video/*"
      multiple
      className="hidden"
      onChange={(e) => onFilesChosen(e.target.files)}
    />
  );

  // ── If already granted, skip straight to the picker (show minimal screen) ─
  if (alreadyGranted && step === "permission") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black gap-4">
        {fileInput}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="h-12 w-64 rounded-xl bg-red-600 text-[16px] font-semibold text-white"
        >
          Choose Photo / Video
        </button>
        <button type="button" onClick={() => void navigate({ to: "/" })} className="text-[14px] text-zinc-500">
          Cancel
        </button>
      </div>
    );
  }

  // ── Permission screen ───────────────────────────────────────────────────
  if (step === "permission") {
    return (
      <div className="relative flex min-h-screen flex-col bg-black">
        <div className="absolute inset-0 bg-black/70" />
        {fileInput}

        <div className="relative flex flex-col items-center justify-center flex-1 px-8 text-center">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-zinc-800">
              <Image className="size-7 text-white" />
            </div>
            <div className="flex size-14 items-center justify-center rounded-2xl bg-zinc-800">
              <Video className="size-7 text-white" />
            </div>
          </div>
          <h2 className="text-[20px] font-bold text-white">Allow Access</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-zinc-400">
            AIVid needs access to your photos and videos to let you create posts.
          </p>

          <button
            type="button"
            onClick={handleAllow}
            className="mt-8 h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white"
          >
            Allow Access
          </button>
          <button
            type="button"
            onClick={() => void navigate({ to: "/" })}
            className="mt-3 text-[14px] text-zinc-500"
          >
            Not now
          </button>
        </div>
      </div>
    );
  }

  // ── Picture form ────────────────────────────────────────────────────────
  if (step === "picture-form") {
    return (
      <PictureForm
        selected={selectedPhotos}
        onBack={() => setStep("permission")}
      />
    );
  }

  // ── Video form ──────────────────────────────────────────────────────────
  return (
    <VideoForm
      cover={selectedVideo ?? selectedPhotos[0] ?? ""}
      onBack={() => setStep("permission")}
    />
  );
}
