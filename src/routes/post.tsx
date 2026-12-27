import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  Film,
  Hash,
  Image,
  MessageCircle,
  RefreshCw,
  ScanSearch,
  Shield,
  Smartphone,
  Users,
  Video,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { BackButton } from "@/components/reelmark";
import { cn } from "@/lib/utils";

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

// ── Fake gallery images (Unsplash) ──────────────────────────────────────────
const GALLERY = [
  "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=300&q=70",
  "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=300&q=70",
  "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300&q=70",
  "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=300&q=70",
  "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=300&q=70",
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=300&q=70",
  "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=300&q=70",
  "https://images.unsplash.com/photo-1564349683136-77e08dba1ef7?w=300&q=70",
  "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=300&q=70",
  "https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=300&q=70",
  "https://images.unsplash.com/photo-1614729374746-01d5c9c4f9b9?w=300&q=70",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=70",
];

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

// ── Preview overlay ──────────────────────────────────────────────────────────
function PreviewOverlay({
  media,
  caption,
  onClose,
}: {
  media: string[];
  caption: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 pt-8 pb-4">
        <button type="button" onClick={onClose}>
          <X className="size-6 text-white" />
        </button>
        <span className="text-[16px] font-semibold text-white">Preview</span>
        <span />
      </div>
      <div className="flex-1 overflow-hidden">
        <img src={media[0]} alt="preview" className="h-full w-full object-cover" />
      </div>
      <div className="bg-gradient-to-t from-black to-transparent p-5">
        <p className="text-[14px] text-white">{caption || "No caption yet…"}</p>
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
  const [tagInput, setTagInput] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("Everyone");
  const [showSheet, setShowSheet] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowReuse, setAllowReuse] = useState(true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  const addTag = () => {
    const t = tagInput.trim().replace(/^#+/, "");
    if (t && tags.length < 6 && !tags.includes(t)) {
      setTags((p) => [...p, t]);
    }
    setTagInput("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Post shared!");
    void navigate({ to: "/" });
  };

  return (
    <>
      {showPreview && (
        <PreviewOverlay media={selected} caption={caption} onClose={() => setShowPreview(false)} />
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
  const [tagInput, setTagInput] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("Everyone");
  const [showSheet, setShowSheet] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowReuse, setAllowReuse] = useState(true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(true);
  const [highQuality, setHighQuality] = useState(true);
  const [saveToDevice, setSaveToDevice] = useState(false);
  const [audienceControl, setAudienceControl] = useState(false);

  const addTag = () => {
    const t = tagInput.trim().replace(/^#+/, "");
    if (t && tags.length < 6 && !tags.includes(t)) setTags((p) => [...p, t]);
    setTagInput("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    toast("Video posted!");
    void navigate({ to: "/" });
  };

  return (
    <>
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
          <button type="submit" className="text-[14px] font-semibold text-red-500">Post</button>
        </div>

        {/* Cover / edit cover */}
        <div className="relative mx-4 mb-4 aspect-video overflow-hidden rounded-xl">
          <img src={cover} alt="cover" className="size-full object-cover" />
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
          <div className="border-b border-zinc-800 py-3">
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((t) => (
                <span key={t} className="flex items-center gap-1 rounded-full bg-zinc-800 px-3 py-1 text-[13px] text-white">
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
type Step = "permission" | "gallery" | "picture-form" | "video-form";

function PostPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("permission");
  const [galleryTab, setGalleryTab] = useState<"photo" | "video">("photo");
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string>(GALLERY[0]);

  const togglePhoto = (src: string) => {
    setSelectedPhotos((prev) =>
      prev.includes(src) ? prev.filter((x) => x !== src) : prev.length < 10 ? [...prev, src] : prev,
    );
  };

  // ── Permission screen ───────────────────────────────────────────────────
  if (step === "permission") {
    return (
      <div className="relative flex min-h-screen flex-col bg-black">
        {/* dim bg with blurred gallery preview */}
        <div className="absolute inset-0 grid grid-cols-3 gap-0.5 opacity-20 pointer-events-none">
          {GALLERY.slice(0, 9).map((src, i) => (
            <img key={i} src={src} alt="" className="aspect-square w-full object-cover" />
          ))}
        </div>
        <div className="absolute inset-0 bg-black/70" />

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
            onClick={() => setStep("gallery")}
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

  // ── Gallery picker ──────────────────────────────────────────────────────
  if (step === "gallery") {
    const canContinue = galleryTab === "photo" ? selectedPhotos.length > 0 : true;
    return (
      <div className="flex min-h-screen flex-col bg-black">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-10 pb-3">
          <button type="button" onClick={() => setStep("permission")}>
            <X className="size-6 text-white" />
          </button>
          <div className="flex rounded-full bg-zinc-800 p-1">
            <button
              type="button"
              onClick={() => setGalleryTab("photo")}
              className={cn("flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                galleryTab === "photo" ? "bg-white text-black" : "text-zinc-400")}
            >
              <Image className="size-4" /> Photo
            </button>
            <button
              type="button"
              onClick={() => setGalleryTab("video")}
              className={cn("flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors",
                galleryTab === "video" ? "bg-white text-black" : "text-zinc-400")}
            >
              <Video className="size-4" /> Video
            </button>
          </div>
          <button
            type="button"
            disabled={!canContinue}
            onClick={() => galleryTab === "photo" ? setStep("picture-form") : setStep("video-form")}
            className={cn("text-[14px] font-semibold", canContinue ? "text-red-500" : "text-zinc-600")}
          >
            Next
          </button>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-3 gap-0.5 overflow-y-auto">
          {GALLERY.map((src, i) => {
            const isSelected = galleryTab === "photo"
              ? selectedPhotos.includes(src)
              : src === selectedVideo;
            const selIdx = selectedPhotos.indexOf(src);
            return (
              <button
                key={i}
                type="button"
                onClick={() => galleryTab === "photo" ? togglePhoto(src) : setSelectedVideo(src)}
                className="relative aspect-square overflow-hidden"
              >
                <img src={src} alt="" className="size-full object-cover" />
                {isSelected && (
                  <div className="absolute inset-0 bg-red-500/20" />
                )}
                {galleryTab === "photo" && isSelected && (
                  <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-red-500 text-[11px] font-bold text-white">
                    {selIdx + 1}
                  </span>
                )}
                {galleryTab === "video" && isSelected && (
                  <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-red-500">
                    <ChevronRight className="size-3 text-white" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Picture form ────────────────────────────────────────────────────────
  if (step === "picture-form") {
    return (
      <PictureForm
        selected={selectedPhotos}
        onBack={() => setStep("gallery")}
      />
    );
  }

  // ── Video form ──────────────────────────────────────────────────────────
  return (
    <VideoForm
      cover={selectedVideo}
      onBack={() => setStep("gallery")}
    />
  );
}
