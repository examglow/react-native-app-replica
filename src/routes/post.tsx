import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  Eye,
  Film,
  FolderOpen,
  Hash,
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Play,
  Plus,
  RefreshCw,
  ScanSearch,
  Shield,
  Smartphone,
  Share2,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { HEADER_TOP_STYLE } from "@/components/reelmark";
import { useAuth } from "@/lib/auth";
import { deleteDraft, getDraft, listDrafts, saveDraft, type PostDraft } from "@/lib/drafts";
import {
  addFilesToGallery,
  deleteGalleryItem,
  listGalleryItems,
  type GalleryItem,
} from "@/lib/gallery";
import { useUpload } from "@/lib/upload";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/post")({
  validateSearch: (search: Record<string, unknown>): { draft?: string } =>
    typeof search["draft"] === "string" ? { draft: search["draft"] } : {},
  head: () => ({
    meta: [
      { title: "New Post — Tiko" },
      { property: "og:title", content: "New Post — Tiko" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PostPage,
});

const CATEGORIES = ["Art", "Music", "Science", "Gaming", "Tech", "Animals", "Space", "Comedy", "Action", "Documentary"];
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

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
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium text-white">{label}</p>
        <p className="mt-0.5 text-[12px] leading-snug text-zinc-500">{desc}</p>
      </div>
      <div className="mt-0.5 shrink-0">{right}</div>
    </div>
  );
}

// Helper: capture current frame of a <video> element to a JPEG Blob
function captureVideoFrame(video: HTMLVideoElement, maxWidth = 960): Promise<{ blob: Blob; dataUrl: string } | null> {
  return new Promise((resolve) => {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) {
      resolve(null);
      return;
    }
    const scale = vw > maxWidth ? maxWidth / vw : 1;
    const w = Math.max(1, Math.round(vw * scale));
    const h = Math.max(1, Math.round(vh * scale));
    try {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(video, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve({ blob, dataUrl });
          else resolve(null);
        },
        "image/jpeg",
        0.85,
      );
    } catch {
      resolve(null);
    }
  });
}

// ── Edit Cover modal (frame scrubber + custom image upload) ──────────────────
function CoverEditorModal({
  videoUrl,
  onSaveFrame,
  onUploadImage,
  onClose,
}: {
  videoUrl: string;
  onSaveFrame: (blob: Blob, previewUrl: string) => void;
  onUploadImage: (file: File, previewUrl: string) => void;
  onClose: () => void;
}) {
  const vidRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [thumbs, setThumbs] = useState<{ time: number; url: string }[]>([]);

  // Extract 6 evenly-spaced quick-select frames once metadata loads
  useEffect(() => {
    if (!videoUrl) return;
    let cancelled = false;
    const hidden = document.createElement("video");
    hidden.src = videoUrl;
    hidden.muted = true;
    hidden.playsInline = true;
    hidden.preload = "auto";

    const buildStrip = async () => {
      const dur = hidden.duration;
      if (!dur || !Number.isFinite(dur)) return;
      const count = 6;
      const results: { time: number; url: string }[] = [];
      for (let i = 0; i < count; i++) {
        if (cancelled) break;
        const t = Math.min(dur - 0.05, Math.max(0.05, (dur * i) / (count - 1)));
        await new Promise<void>((res) => {
          const onSeeked = () => {
            hidden.removeEventListener("seeked", onSeeked);
            res();
          };
          hidden.addEventListener("seeked", onSeeked);
          hidden.currentTime = t;
          setTimeout(res, 1200);
        });
        if (cancelled) break;
        const shot = await captureVideoFrame(hidden, 200);
        if (shot) results.push({ time: t, url: shot.dataUrl });
      }
      if (!cancelled) setThumbs(results);
    };

    hidden.addEventListener("loadeddata", () => {
      void buildStrip();
    });

    return () => {
      cancelled = true;
      hidden.src = "";
    };
  }, [videoUrl]);

  const handleSeek = (val: number) => {
    setCurrentTime(val);
    const el = vidRef.current;
    if (el && Number.isFinite(val)) {
      el.currentTime = val;
    }
  };

  const handleUseFrame = async () => {
    const el = vidRef.current;
    if (!el) return;
    setCapturing(true);
    const shot = await captureVideoFrame(el, 960);
    setCapturing(false);
    if (!shot) {
      toast.error("Could not capture this frame. Try another moment or upload an image.");
      return;
    }
    onSaveFrame(shot.blob, shot.dataUrl);
    onClose();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onUploadImage(f, reader.result as string);
      onClose();
    };
    reader.readAsDataURL(f);
  };

  const fmtTime = (t: number) => {
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col bg-black">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 pb-3" style={HEADER_TOP_STYLE}>
        <button type="button" onClick={onClose} className="text-[14px] text-zinc-300">
          Cancel
        </button>
        <span className="text-[16px] font-semibold text-white">Edit Cover</span>
        <button
          type="button"
          disabled={!ready || capturing}
          onClick={handleUseFrame}
          className="text-[14px] font-semibold text-red-500 disabled:opacity-40"
        >
          {capturing ? "Saving…" : "Save"}
        </button>
      </div>

      {/* Natural-ratio live frame preview */}
      <div className="flex flex-1 items-center justify-center overflow-hidden bg-zinc-950 p-4">
        <video
          ref={vidRef}
          src={videoUrl}
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={(e) => {
            const dur = e.currentTarget.duration;
            if (Number.isFinite(dur)) setDuration(dur);
          }}
          onLoadedData={(e) => {
            setReady(true);
            if (e.currentTarget.currentTime === 0 && e.currentTarget.duration > 0.1) {
              e.currentTarget.currentTime = 0.1;
              setCurrentTime(0.1);
            }
          }}
          className="max-h-full max-w-full rounded-xl bg-black object-contain"
        />
      </div>

      {/* Scrubber + filmstrip */}
      <div
        className="space-y-4 border-t border-zinc-800 bg-zinc-950 px-4 pt-4 pb-6"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="flex items-center justify-between text-[12px] text-zinc-400">
          <span>Drag to select cover frame</span>
          <span>
            {fmtTime(currentTime)} / {fmtTime(duration)}
          </span>
        </div>

        {thumbs.length > 0 && (
          <div className="grid grid-cols-6 gap-1 overflow-hidden rounded-lg bg-black p-1">
            {thumbs.map((th, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSeek(th.time)}
                className={cn(
                  "overflow-hidden rounded border-2 transition-colors",
                  Math.abs(currentTime - th.time) < (duration / 6)
                    ? "border-red-500"
                    : "border-transparent",
                )}
                style={{ aspectRatio: "1/1" }}
              >
                <img src={th.url} alt="" className="size-full object-contain bg-black" />
              </button>
            ))}
          </div>
        )}

        <input
          type="range"
          min={0}
          max={Math.max(0.1, duration)}
          step={0.05}
          value={currentTime}
          onChange={(e) => handleSeek(parseFloat(e.target.value))}
          disabled={!ready}
          className="w-full accent-red-500"
        />

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 text-[14px] font-medium text-white"
          >
            <Upload className="size-4" />
            Upload Photo
          </button>
          <button
            type="button"
            disabled={!ready || capturing}
            onClick={handleUseFrame}
            className="h-11 flex-1 rounded-xl bg-red-600 text-[14px] font-semibold text-white disabled:opacity-50"
          >
            {capturing ? "Capturing…" : "Use This Frame"}
          </button>
        </div>

        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </div>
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
  const auth = useAuth();
  const [likedLocal, setLikedLocal] = useState(false);
  const [savedLocal, setSavedLocal] = useState(false);
  const primary = media[0];

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col bg-black" style={{ height: "100dvh" }}>
      {/* Top bar — pushed up slightly */}
      <div
        className="flex shrink-0 items-center justify-between px-4 pb-2"
        style={{ paddingTop: "calc(1.75rem + env(safe-area-inset-top, 0px))" }}
      >
        <button type="button" aria-label="Close preview" onClick={onClose}>
          <X className="size-6 text-white" />
        </button>
        <span className="text-[16px] font-semibold text-white">Preview</span>
        <span className="size-6" />
      </div>

      {/* Media centered cleanly in the middle of the screen */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {isVideo && primary ? (
          <video
            src={primary}
            autoPlay
            loop
            playsInline
            className="max-h-full max-w-full object-contain"
          />
        ) : primary ? (
          <img src={primary} alt="preview" className="max-h-full max-w-full object-contain" />
        ) : null}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

        {/* Bottom-left info — pushed up nicely */}
        <div
          className="pointer-events-none absolute right-20 left-4"
          style={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <div className="flex items-center gap-2">
            {auth.user?.avatar ? (
              <img src={auth.user.avatar} alt="" className="size-8 rounded-full object-cover" />
            ) : (
              <span className="flex size-8 items-center justify-center rounded-full bg-zinc-800 text-[12px] font-semibold text-white">
                {(auth.user?.name || auth.user?.handle || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-[14px] font-bold text-white">@{auth.user?.handle || "you"}</span>
          </div>
          {caption ? <p className="mt-1.5 text-[14px] text-white">{caption}</p> : null}
          {tags.length > 0 ? (
            <p className="mt-1 text-[13px] font-medium text-white/90">
              {tags.map((t) => `#${t}`).join(" ")}
            </p>
          ) : null}
        </div>

        {/* Right action column — pushed up nicely */}
        <div
          className="absolute right-3 flex flex-col items-center gap-5"
          style={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom, 0px))" }}
        >
          <button
            type="button"
            onClick={() => setLikedLocal((v) => !v)}
            className="flex flex-col items-center gap-1"
          >
            <Heart className={cn("size-7", likedLocal ? "fill-red-500 text-red-500" : "text-white")} />
            <span className="text-[11px] text-white">{likedLocal ? 1 : 0}</span>
          </button>
          <button type="button" className="flex flex-col items-center gap-1">
            <MessageCircle className="size-7 text-white" />
            <span className="text-[11px] text-white">0</span>
          </button>
          <button
            type="button"
            onClick={() => setSavedLocal((v) => !v)}
            className="flex flex-col items-center gap-1"
          >
            <Bookmark className={cn("size-7", savedLocal ? "fill-yellow-400 text-yellow-400" : "text-white")} />
          </button>
          <button type="button" className="flex flex-col items-center gap-1">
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
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/60"
      />
      <div className="fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-2xl bg-zinc-900 pb-8">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-zinc-700" />
        <p className="px-5 pt-4 pb-2 text-[15px] font-semibold text-white">Who can view this post</p>
        {VISIBILITY.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => {
              onChange(opt);
              onClose();
            }}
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
      {tags.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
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
      )}
      {tags.length < 6 && (
        <div className="flex items-center gap-2">
          <Hash className="size-4 text-zinc-500" />
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                addTag();
              }
            }}
            onBlur={addTag}
            placeholder="Add hashtag"
            className="flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-zinc-500"
          />
        </div>
      )}
    </div>
  );
}

// ── Category picker ──────────────────────────────────────────────────────────
function CategoryRow({
  value,
  onChange,
}: {
  value: string;
  onChange: (cat: string) => void;
}) {
  return (
    <div className="border-b border-zinc-800 py-3">
      <p className="mb-2 text-[12px] text-zinc-400">Category</p>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onChange(value === cat ? "" : cat)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors",
              value === cat ? "bg-red-600 text-white" : "bg-zinc-900 text-zinc-300",
            )}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Picture-post form ────────────────────────────────────────────────────────
function PictureForm({
  file,
  previewUrl,
  initialDraft,
  onHandOff,
  onBack,
}: {
  file: File;
  previewUrl: string;
  initialDraft?: PostDraft | null;
  onHandOff: () => void;
  onBack: () => void;
}) {
  const auth = useAuth();
  const upload = useUpload();
  const navigate = useNavigate();
  const [caption, setCaption] = useState(initialDraft?.caption ?? "");
  const [tags, setTags] = useState<string[]>(initialDraft?.tags ?? []);
  const [category, setCategory] = useState(initialDraft?.category ?? "");
  const [visibility, setVisibility] = useState<Visibility>(initialDraft?.visibility ?? "Everyone");
  const [showSheet, setShowSheet] = useState(false);
  const [allowComments, setAllowComments] = useState(initialDraft?.allowComments ?? true);
  const [allowReuse, setAllowReuse] = useState(initialDraft?.allowReuse ?? true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(initialDraft?.allowVisualSearch ?? true);
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  const handleSaveDraft = async () => {
    if (!auth.user || savingDraft) return;
    setSavingDraft(true);
    try {
      await saveDraft({
        id: initialDraft?.id || `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: auth.user.userId,
        fileBlob: file,
        fileName: file.name || "photo.jpg",
        fileType: file.type || "image/jpeg",
        caption: caption.trim(),
        tags,
        category,
        mediaType: "image",
        visibility,
        allowComments,
        allowReuse,
        allowVisualSearch,
        highQuality: true,
        audienceControl: false,
        updatedAt: Date.now(),
      });
      toast("Saved to Drafts");
      void navigate({ to: "/account", search: { tab: "drafts" } });
    } catch {
      toast.error("Could not save draft");
    } finally {
      setSavingDraft(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!auth.user) {
      toast("Please sign in to post");
      void navigate({ to: "/signin" });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image is too large (max 50 MB).");
      return;
    }
    setSubmitting(true);
    if (initialDraft?.id) void deleteDraft(initialDraft.id);
    const fullCaption = [caption.trim(), ...tags.map((t) => `#${t}`)].filter(Boolean).join(" ");
    onHandOff();
    upload.startUpload({
      file,
      previewUrl,
      coverPreviewUrl: previewUrl,
      title: caption.trim(),
      description: fullCaption,
      category,
      mediaType: "image",
      visibility: visibility === "Friends only" ? "friends" : "everyone",
      allowComments,
      allowReuse,
      allowVisualSearch,
    });
    void navigate({ to: "/" });
  };

  return (
    <>
      {showPreview && (
        <PostPreview
          media={[previewUrl]}
          isVideo={false}
          caption={caption}
          tags={tags}
          onClose={() => setShowPreview(false)}
        />
      )}
      {showSheet && (
        <WhoCanViewSheet value={visibility} onChange={setVisibility} onClose={() => setShowSheet(false)} />
      )}

      <form onSubmit={submit} className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-black pb-8">
        <div className="flex items-center justify-between px-4 pb-4" style={HEADER_TOP_STYLE}>
          <button type="button" onClick={onBack} disabled={submitting}>
            <X className="size-6 text-white" />
          </button>
          <span className="text-[16px] font-semibold text-white">New Post</span>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="text-[14px] font-semibold text-red-500"
          >
            Preview
          </button>
        </div>

        {/* Full natural image preview */}
        <div className="mx-4 mb-4 flex max-h-[42vh] min-h-[180px] items-center justify-center overflow-hidden rounded-xl bg-zinc-950">
          <img src={previewUrl} alt="Selected" className="max-h-[42vh] w-full object-contain" />
        </div>

        <div className="flex-1 space-y-1 px-4">
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Add a caption..."
            className="w-full resize-none border-b border-zinc-800 bg-transparent pb-3 text-[15px] text-white outline-none placeholder:text-zinc-500"
          />

          <TagInput tags={tags} setTags={setTags} />
          <CategoryRow value={category} onChange={setCategory} />

          <SettingRow
            icon={Users}
            label="Who can view this post"
            desc="Control who sees your post"
            right={
              <button
                type="button"
                onClick={() => setShowSheet(true)}
                className="flex items-center gap-1 text-[13px] text-zinc-400"
              >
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

        <div className="flex gap-3 px-4 pt-6">
          <button
            type="button"
            disabled={submitting || savingDraft}
            onClick={handleSaveDraft}
            className="flex h-12 flex-1 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 text-[15px] font-semibold text-white disabled:opacity-60"
          >
            {savingDraft ? "Saving…" : "Drafts"}
          </button>
          <button
            type="submit"
            disabled={submitting || savingDraft}
            className="flex h-12 flex-[1.5] items-center justify-center gap-2 rounded-xl bg-red-600 text-[16px] font-semibold text-white disabled:opacity-60"
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? "Uploading…" : "Post"}
          </button>
        </div>
      </form>
    </>
  );
}

// ── Video-post form ──────────────────────────────────────────────────────────
function VideoForm({
  file,
  videoPreviewUrl,
  initialDraft,
  onHandOff,
  onBack,
}: {
  file: File;
  videoPreviewUrl: string;
  initialDraft?: PostDraft | null;
  onHandOff: () => void;
  onBack: () => void;
}) {
  const auth = useAuth();
  const upload = useUpload();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [caption, setCaption] = useState(initialDraft?.caption ?? "");
  const [tags, setTags] = useState<string[]>(initialDraft?.tags ?? []);
  const [category, setCategory] = useState(initialDraft?.category ?? "");
  const [visibility, setVisibility] = useState<Visibility>(initialDraft?.visibility ?? "Everyone");
  const [showSheet, setShowSheet] = useState(false);
  const [allowComments, setAllowComments] = useState(initialDraft?.allowComments ?? true);
  const [allowReuse, setAllowReuse] = useState(initialDraft?.allowReuse ?? true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(initialDraft?.allowVisualSearch ?? true);
  const [highQuality, setHighQuality] = useState(initialDraft?.highQuality ?? true);
  const [saveToDevice, setSaveToDevice] = useState(false);
  const [audienceControl, setAudienceControl] = useState(initialDraft?.audienceControl ?? false);
  const [showPreview, setShowPreview] = useState(false);
  const [showCoverEditor, setShowCoverEditor] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  // Selected cover (frame blob or uploaded image file)
  const [coverBlob, setCoverBlob] = useState<Blob | null>(initialDraft?.coverBlob ?? null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState(initialDraft?.coverDataUrl ?? "");

  // Auto-capture a real default frame once video loads so card thumbnails are always sharp
  const handleAutoFrame = async () => {
    if (coverBlob || !videoRef.current) return;
    const shot = await captureVideoFrame(videoRef.current, 960);
    if (shot) {
      setCoverBlob(shot.blob);
      setCoverPreviewUrl(shot.dataUrl);
    }
  };

  const handleSaveDraft = async () => {
    if (!auth.user || savingDraft) return;
    setSavingDraft(true);
    try {
      let finalCoverBlob = coverBlob;
      let finalCoverDataUrl = coverPreviewUrl;
      if (!finalCoverBlob && videoRef.current) {
        const shot = await captureVideoFrame(videoRef.current, 640);
        if (shot) {
          finalCoverBlob = shot.blob;
          finalCoverDataUrl = shot.dataUrl;
        }
      }
      await saveDraft({
        id: initialDraft?.id || `draft_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId: auth.user.userId,
        fileBlob: file,
        fileName: file.name || "video.mp4",
        fileType: file.type || "video/mp4",
        coverBlob: finalCoverBlob,
        coverDataUrl: finalCoverDataUrl,
        caption: caption.trim(),
        tags,
        category,
        mediaType: "video",
        visibility,
        allowComments,
        allowReuse,
        allowVisualSearch,
        highQuality,
        audienceControl,
        updatedAt: Date.now(),
      });
      toast("Saved to Drafts");
      void navigate({ to: "/account", search: { tab: "drafts" } });
    } catch {
      toast.error("Could not save draft");
    } finally {
      setSavingDraft(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!auth.user) {
      toast("Please sign in to post");
      void navigate({ to: "/signin" });
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Video is too large (max 50 MB). Please trim or compress it.");
      return;
    }

    setSubmitting(true);
    if (initialDraft?.id) void deleteDraft(initialDraft.id);
    let finalCoverBlob = coverBlob;
    let finalCoverPreview = coverPreviewUrl;
    if (!finalCoverBlob && videoRef.current) {
      const shot = await captureVideoFrame(videoRef.current, 960);
      if (shot) {
        finalCoverBlob = shot.blob;
        finalCoverPreview = shot.dataUrl;
      }
    }

    const fullCaption = [caption.trim(), ...tags.map((t) => `#${t}`)].filter(Boolean).join(" ");
    onHandOff();
    upload.startUpload({
      file,
      coverBlob: finalCoverBlob,
      previewUrl: videoPreviewUrl,
      coverPreviewUrl: finalCoverPreview,
      title: caption.trim(),
      description: fullCaption,
      category,
      mediaType: "video",
      visibility: visibility === "Friends only" ? "friends" : "everyone",
      allowComments,
      allowReuse,
      allowVisualSearch,
      highQuality,
      audienceControl,
      saveToDevice,
    });
    // Navigate immediately — user watches live 0→100% progress card on Home or Profile!
    void navigate({ to: "/" });
  };

  return (
    <>
      {showPreview && (
        <PostPreview
          media={[videoPreviewUrl]}
          isVideo
          caption={caption}
          tags={tags}
          onClose={() => setShowPreview(false)}
        />
      )}
      {showCoverEditor && (
        <CoverEditorModal
          videoUrl={videoPreviewUrl}
          onSaveFrame={(blob, url) => {
            setCoverBlob(blob);
            setCoverPreviewUrl(url);
            toast("Cover frame updated");
          }}
          onUploadImage={(imgFile, url) => {
            setCoverBlob(imgFile);
            setCoverPreviewUrl(url);
            toast("Cover photo updated");
          }}
          onClose={() => setShowCoverEditor(false)}
        />
      )}
      {showSheet && (
        <WhoCanViewSheet value={visibility} onChange={setVisibility} onClose={() => setShowSheet(false)} />
      )}

      <form onSubmit={submit} className="mx-auto flex min-h-screen max-w-[430px] flex-col bg-black pb-8">
        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-4" style={HEADER_TOP_STYLE}>
          <button type="button" onClick={onBack} disabled={submitting}>
            <X className="size-6 text-white" />
          </button>
          <span className="text-[16px] font-semibold text-white">New Video</span>
          <span className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowPreview(true)}
              className="text-[14px] font-semibold text-zinc-300"
            >
              Preview
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="text-[14px] font-semibold text-red-500 disabled:opacity-50"
            >
              {submitting ? "…" : "Post"}
            </button>
          </span>
        </div>

        {/* Cover preview + Edit Cover button (full natural ratio!) */}
        <div className="relative mx-4 mb-4 flex max-h-[42vh] min-h-[200px] items-center justify-center overflow-hidden rounded-xl bg-zinc-950">
          {/* Keep video element mounted (hidden if custom cover shown) so auto-capture & frame fallback always work */}
          <video
            ref={videoRef}
            src={videoPreviewUrl}
            muted
            playsInline
            preload="auto"
            onLoadedData={() => {
              const el = videoRef.current;
              if (el && el.duration > 0.1 && el.currentTime === 0) {
                el.currentTime = 0.1;
              } else {
                void handleAutoFrame();
              }
            }}
            onSeeked={() => {
              void handleAutoFrame();
            }}
            className={cn(
              "max-h-[42vh] w-full object-contain",
              coverPreviewUrl && "hidden",
            )}
          />
          {coverPreviewUrl && (
            <img
              src={coverPreviewUrl}
              alt="Video cover"
              className="max-h-[42vh] w-full object-contain"
            />
          )}
          <button
            type="button"
            onClick={() => setShowCoverEditor(true)}
            className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-black/75 px-3.5 py-1.5 text-[12px] font-medium text-white backdrop-blur-sm"
          >
            <Film className="size-3.5" />
            Edit cover
          </button>
          {coverPreviewUrl && (
            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] text-zinc-300 backdrop-blur-sm">
              Card cover
            </span>
          )}
        </div>

        <div className="flex-1 space-y-1 px-4">
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Add a description..."
            className="w-full resize-none border-b border-zinc-800 bg-transparent pb-3 text-[15px] text-white outline-none placeholder:text-zinc-500"
          />

          <TagInput tags={tags} setTags={setTags} />
          <CategoryRow value={category} onChange={setCategory} />

          <SettingRow
            icon={Users}
            label="Who can view this post"
            desc="Control who sees your video"
            right={
              <button
                type="button"
                onClick={() => setShowSheet(true)}
                className="flex items-center gap-1 text-[13px] text-zinc-400"
              >
                {visibility}
                <ChevronDown className="size-4" />
              </button>
            }
          />
          <SettingRow
            icon={MessageCircle}
            label="Allow comments"
            desc="Let others comment on your video"
            right={<Toggle on={allowComments} onToggle={() => setAllowComments((v) => !v)} />}
          />
          <SettingRow
            icon={RefreshCw}
            label="Allow reuse of content"
            desc="Let others duet or stitch your video"
            right={<Toggle on={allowReuse} onToggle={() => setAllowReuse((v) => !v)} />}
          />
          <SettingRow
            icon={ScanSearch}
            label="Allow visual search"
            desc="Let your video appear in visual search results"
            right={<Toggle on={allowVisualSearch} onToggle={() => setAllowVisualSearch((v) => !v)} />}
          />
          <SettingRow
            icon={Eye}
            label="High quality upload"
            desc="Upload at the highest resolution available"
            right={<Toggle on={highQuality} onToggle={() => setHighQuality((v) => !v)} />}
          />
          <SettingRow
            icon={Smartphone}
            label="Save to device"
            desc="Automatically save a copy to your device"
            right={<Toggle on={saveToDevice} onToggle={() => setSaveToDevice((v) => !v)} />}
          />
          <SettingRow
            icon={Shield}
            label="Audience control"
            desc="Mark this video as 18+ / sensitive audience"
            right={<Toggle on={audienceControl} onToggle={() => setAudienceControl((v) => !v)} />}
          />
        </div>

        <div className="flex gap-3 px-4 pt-6">
          <button
            type="button"
            disabled={submitting || savingDraft}
            onClick={handleSaveDraft}
            className="flex h-12 flex-1 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 text-[15px] font-semibold text-white disabled:opacity-60"
          >
            {savingDraft ? "Saving…" : "Drafts"}
          </button>
          <button
            type="submit"
            disabled={submitting || savingDraft}
            className="flex h-12 flex-[1.5] items-center justify-center gap-2 rounded-xl bg-red-600 text-[16px] font-semibold text-white disabled:opacity-60"
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? "Starting…" : "Post"}
          </button>
        </div>
      </form>
    </>
  );
}

// ── Gallery thumbnail tile (falls back to live <video>/<img> on iOS Safari) ─
function GalleryThumb({
  item,
  dimmed,
}: {
  item: GalleryItem;
  dimmed: boolean;
}) {
  const [fallbackUrl, setFallbackUrl] = useState<string>("");

  useEffect(() => {
    if (item.thumbUrl) return;
    const url = URL.createObjectURL(item.blob);
    setFallbackUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [item.thumbUrl, item.blob]);

  const cls = cn("size-full object-cover transition-opacity", dimmed && "opacity-75");

  if (item.thumbUrl) {
    return <img src={item.thumbUrl} alt={item.name} className={cls} />;
  }
  if (fallbackUrl) {
    return item.mediaType === "video" ? (
      <video
        src={`${fallbackUrl}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        className={cls}
      />
    ) : (
      <img src={fallbackUrl} alt={item.name} className={cls} />
    );
  }
  return (
    <span className="flex size-full items-center justify-center bg-zinc-900 text-zinc-500">
      {item.mediaType === "video" ? <Video className="size-6" /> : <ImageIcon className="size-6" />}
    </span>
  );
}

// ── Main PostPage (One-time Allow Access → Full In-App Gallery) ──────────────
type Step = "permission" | "gallery" | "picture-form" | "video-form";
type GalleryFilter = "all" | "videos" | "photos" | "drafts";

const PERMISSION_KEY = "tiko_media_access_granted";

function fmtDuration(sec?: number): string {
  if (!sec || !Number.isFinite(sec) || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function PostPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { draft: draftId } = Route.useSearch();
  const fileRef = useRef<HTMLInputElement>(null);

  const [permissionGranted, setPermissionGranted] = useState<boolean>(() =>
    typeof window !== "undefined" ? localStorage.getItem(PERMISSION_KEY) === "1" : false,
  );
  const [step, setStep] = useState<Step>(() => {
    if (typeof window !== "undefined" && localStorage.getItem(PERMISSION_KEY) === "1") {
      return "gallery";
    }
    return "permission";
  });

  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [drafts, setDrafts] = useState<PostDraft[]>([]);
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [selectMultiple, setSelectMultiple] = useState(false);
  const [multiIds, setMultiIds] = useState<string[]>([]);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [activeDraft, setActiveDraft] = useState<PostDraft | null>(null);
  const [importing, setImporting] = useState(false);
  const [loadingGallery, setLoadingGallery] = useState(true);
  const handedOffRef = useRef(false);

  const supportsFolderPicker =
    typeof window !== "undefined" && "showDirectoryPicker" in window;

  useEffect(() => {
    if (!auth.loading && !auth.user) {
      void navigate({ to: "/signin" });
    }
  }, [auth.loading, auth.user, navigate]);

  // Load persisted in-app gallery + drafts immediately
  useEffect(() => {
    if (!auth.user?.userId) return;
    let active = true;
    setLoadingGallery(true);
    Promise.all([listGalleryItems(auth.user.userId), listDrafts(auth.user.userId)])
      .then(([gItems, dItems]) => {
        if (!active) return;
        setGalleryItems(gItems);
        setDrafts(dItems);
        // Auto-select the most recent gallery item so live preview is immediately visible
        if (gItems.length > 0 && !selectedItemId && !draftId) {
          const first = gItems[0]!;
          setSelectedItemId(first.id);
          const f = new File([first.blob], first.name, { type: first.type });
          setSelectedFile(f);
          setPreviewUrl(URL.createObjectURL(f));
        }
        setLoadingGallery(false);
      })
      .catch(() => {
        if (active) setLoadingGallery(false);
      });
    return () => {
      active = false;
    };
  }, [auth.user?.userId]);

  // Refresh drafts whenever returning to gallery
  useEffect(() => {
    if (step !== "gallery" || !auth.user?.userId) return;
    listDrafts(auth.user.userId).then(setDrafts);
  }, [step, auth.user?.userId]);

  // Load specific draft when navigated from Profile Drafts tab (/post?draft=...)
  useEffect(() => {
    if (!draftId) return;
    getDraft(draftId).then((d) => {
      if (!d) return;
      const reconstructed = new File([d.fileBlob], d.fileName, { type: d.fileType });
      const url = URL.createObjectURL(reconstructed);
      setActiveDraft(d);
      setSelectedFile(reconstructed);
      setPreviewUrl(url);
      setStep(d.mediaType === "video" ? "video-form" : "picture-form");
    });
  }, [draftId]);

  // Revoke object URL on unmount only if NOT handed off to background upload manager
  useEffect(() => {
    return () => {
      if (previewUrl && !handedOffRef.current) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectGalleryItem = (item: GalleryItem) => {
    if (previewUrl && !handedOffRef.current) URL.revokeObjectURL(previewUrl);
    handedOffRef.current = false;
    setActiveDraft(null);
    const f = new File([item.blob], item.name, { type: item.type });
    setSelectedItemId(item.id);
    setSelectedFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const openDraftItem = (d: PostDraft) => {
    const reconstructed = new File([d.fileBlob], d.fileName, { type: d.fileType });
    if (previewUrl && !handedOffRef.current) URL.revokeObjectURL(previewUrl);
    handedOffRef.current = false;
    setActiveDraft(d);
    setSelectedFile(reconstructed);
    setPreviewUrl(URL.createObjectURL(reconstructed));
    setStep(d.mediaType === "video" ? "video-form" : "picture-form");
  };

  const importFiles = async (fileList: File[]) => {
    if (fileList.length === 0) return;
    const valid = fileList.filter(
      (f) =>
        (f.type.startsWith("video/") || f.type.startsWith("image/")) &&
        f.size <= MAX_UPLOAD_BYTES,
    );
    const tooLarge = fileList.some((f) => f.size > MAX_UPLOAD_BYTES);
    if (tooLarge) {
      toast.error("Some files exceeded 50 MB and were skipped.");
    }
    if (valid.length === 0) return;

    setImporting(true);
    const uid = auth.user?.userId || "";
    const added = await addFilesToGallery(uid, valid);
    setImporting(false);

    if (added.length > 0) {
      setGalleryItems((prev) => [...added, ...prev]);
      selectGalleryItem(added[0]!);
      setStep("gallery");
      if (filter === "drafts") setFilter("all");
    }
  };

  const onFilesChosen = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    void importFiles(Array.from(files));
  };

  const handleConnectFolder = async () => {
    try {
      const picker = (window as unknown as {
        showDirectoryPicker: () => Promise<FileSystemDirectoryHandle>;
      }).showDirectoryPicker;
      const dirHandle = await picker();
      const collected: File[] = [];
      for await (const [, handle] of (dirHandle as unknown as {
        entries: () => AsyncIterable<[string, FileSystemHandle]>;
      }).entries()) {
        if (handle.kind === "file") {
          const file = await (handle as FileSystemFileHandle).getFile();
          if (file.type.startsWith("video/") || file.type.startsWith("image/")) {
            collected.push(file);
            if (collected.length >= 60) break;
          }
        }
      }
      if (collected.length > 0) {
        await importFiles(collected);
      } else {
        toast("No photos or videos found in that folder");
      }
    } catch {
      // User cancelled picker
    }
  };

  const handleAllow = () => {
    localStorage.setItem(PERMISSION_KEY, "1");
    setPermissionGranted(true);
    setStep("gallery");
    fileRef.current?.click();
  };

  const handleDeleteGalleryItem = async (id: string) => {
    await deleteGalleryItem(id);
    setGalleryItems((prev) => {
      const next = prev.filter((x) => x.id !== id);
      if (selectedItemId === id) {
        if (next[0]) selectGalleryItem(next[0]);
        else {
          setSelectedItemId(null);
          setSelectedFile(null);
          setPreviewUrl("");
        }
      }
      return next;
    });
  };

  const handleNext = () => {
    if (!selectedFile) {
      fileRef.current?.click();
      return;
    }
    setStep(selectedFile.type.startsWith("video/") ? "video-form" : "picture-form");
  };

  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept="video/*,image/*"
      multiple
      className="hidden"
      onChange={(e) => {
        onFilesChosen(e.target.files);
        e.target.value = "";
      }}
    />
  );

  if (step === "picture-form" && selectedFile) {
    return (
      <PictureForm
        file={selectedFile}
        previewUrl={previewUrl}
        initialDraft={activeDraft}
        onHandOff={() => { handedOffRef.current = true; }}
        onBack={() => { setActiveDraft(null); setStep(permissionGranted ? "gallery" : "permission"); }}
      />
    );
  }

  if (step === "video-form" && selectedFile) {
    return (
      <VideoForm
        file={selectedFile}
        videoPreviewUrl={previewUrl}
        initialDraft={activeDraft}
        onHandOff={() => { handedOffRef.current = true; }}
        onBack={() => { setActiveDraft(null); setStep(permissionGranted ? "gallery" : "permission"); }}
      />
    );
  }

  // First time ONLY — ask once, never again!
  if (step === "permission" && !permissionGranted) {
    return (
      <div className="relative mx-auto flex min-h-screen max-w-[430px] flex-col bg-black">
        {fileInput}
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="mb-6 flex items-center justify-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-zinc-800">
              <ImageIcon className="size-7 text-white" />
            </div>
            <div className="flex size-14 items-center justify-center rounded-2xl bg-zinc-800">
              <Video className="size-7 text-white" />
            </div>
          </div>
          <h2 className="text-[20px] font-bold text-white">Allow Gallery Access</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-zinc-400">
            Allow once to open your in-app gallery. You can select photos and videos anytime without being asked again.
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

  const visibleGallery =
    filter === "videos"
      ? galleryItems.filter((i) => i.mediaType === "video")
      : filter === "photos"
        ? galleryItems.filter((i) => i.mediaType === "image")
        : galleryItems;

  const toggleSelectItem = (item: GalleryItem) => {
    if (selectMultiple) {
      setMultiIds((prev) => {
        const exists = prev.includes(item.id);
        const next = exists ? prev.filter((x) => x !== item.id) : [...prev, item.id];
        if (!exists) selectGalleryItem(item);
        return next;
      });
    } else {
      if (selectedItemId === item.id) {
        setSelectedItemId(null);
        setSelectedFile(null);
        setPreviewUrl("");
      } else {
        selectGalleryItem(item);
      }
    }
  };

  const hasSelection = selectMultiple ? multiIds.length > 0 : Boolean(selectedFile);

  const filterLabel =
    filter === "videos" ? "Videos" : filter === "photos" ? "Photos" : filter === "drafts" ? "Drafts" : "Recents";

  // Full-screen TikTok-style Gallery Sheet
  return (
    <div
      className="fixed inset-0 mx-auto flex max-w-[430px] flex-col bg-[#09090b]"
      style={{ height: "100dvh" }}
    >
      {fileInput}

      {/* Top Header: X | Recents ▾ | + Add */}
      <header
        className="relative flex shrink-0 items-center justify-between px-4 pb-2.5"
        style={{ paddingTop: "calc(0.65rem + env(safe-area-inset-top, 0px))" }}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={() => void navigate({ to: "/" })}
          className="flex size-9 items-center justify-center rounded-full text-white"
        >
          <X className="size-6" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setRecentsOpen((v) => !v)}
            className="flex items-center gap-1 rounded-full bg-zinc-800/90 px-4 py-1.5 text-[14px] font-semibold text-white"
          >
            <span>{filterLabel}</span>
            <ChevronDown className={cn("size-4 transition-transform", recentsOpen && "rotate-180")} />
          </button>
          {recentsOpen && (
            <div className="absolute top-11 left-1/2 z-30 w-44 -translate-x-1/2 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
              {(
                [
                  ["all", "Recents"],
                  ["videos", "Videos"],
                  ["photos", "Photos"],
                  ["drafts", `Drafts (${drafts.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => { setFilter(key); setRecentsOpen(false); }}
                  className={cn(
                    "flex w-full items-center justify-between px-4 py-3 text-[13px]",
                    filter === key ? "bg-zinc-900 font-semibold text-white" : "text-zinc-300 hover:bg-zinc-900/60",
                  )}
                >
                  <span>{label}</span>
                  {filter === key && <Check className="size-3.5 text-red-500" />}
                </button>
              ))}
              {supportsFolderPicker && (
                <button
                  type="button"
                  onClick={() => { setRecentsOpen(false); void handleConnectFolder(); }}
                  className="flex w-full items-center gap-2 border-t border-zinc-800 px-4 py-3 text-[13px] text-zinc-300 hover:bg-zinc-900/60"
                >
                  <FolderOpen className="size-3.5" />
                  Import folder
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-full bg-zinc-800/90 px-3 py-1.5 text-[13px] font-semibold text-white"
        >
          <Plus className="size-4" />
          Add
        </button>
      </header>

      {/* Underline Tab Strip (matches TikTok: All | Videos | Photos | Drafts) */}
      <div className="flex shrink-0 border-b border-zinc-800/80 px-2">
        {(
          [
            ["all", "All"],
            ["videos", "Videos"],
            ["photos", "Photos"],
            ["drafts", drafts.length > 0 ? `Drafts (${drafts.length})` : "Drafts"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={cn(
              "relative flex-1 py-2.5 text-center text-[14px] font-semibold transition-colors",
              filter === key ? "text-white" : "text-zinc-500 hover:text-zinc-300",
            )}
          >
            {label}
            {filter === key && (
              <span className="absolute inset-x-4 bottom-0 h-[2.5px] rounded-full bg-white" />
            )}
          </button>
        ))}
      </div>

      {/* Full-height 3-column gallery grid */}
      <div className="min-h-0 flex-1 overflow-y-auto bg-black p-[1px]">
        {importing && (
          <div className="flex items-center justify-center gap-2 bg-zinc-900 py-2.5 text-[12px] text-zinc-200">
            <Loader2 className="size-3.5 animate-spin" />
            Loading media into gallery…
          </div>
        )}

        {filter === "drafts" ? (
          drafts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center">
              <p className="text-[14px] font-medium text-zinc-300">No drafts yet</p>
              <p className="mt-1 text-[12px] text-zinc-500">Save any post as a draft to finish it later.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-[2px]">
              {drafts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => openDraftItem(d)}
                  className="relative aspect-[3/4] overflow-hidden bg-zinc-950"
                >
                  {d.coverDataUrl ? (
                    <img src={d.coverDataUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-[11px] text-zinc-400">
                      {d.mediaType === "video" ? "Video" : "Photo"}
                    </span>
                  )}
                  <span className="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                    DRAFT
                  </span>
                  {d.caption && (
                    <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1.5 py-1 text-[10px] text-white">
                      {d.caption}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-3 gap-[2px]">
            {/* First tile: Add media from device */}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-[3/4] flex-col items-center justify-center gap-1.5 bg-zinc-900 text-zinc-200 active:bg-zinc-800"
            >
              <Camera className="size-7 text-zinc-300" />
              <span className="text-[11px] font-medium">Add media</span>
            </button>

            {loadingGallery ? (
              Array.from({ length: 11 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse bg-zinc-900" />
              ))
            ) : (
              visibleGallery.map((item) => {
                const multiIndex = multiIds.indexOf(item.id);
                const isSelected = selectMultiple ? multiIndex !== -1 : selectedItemId === item.id;
                const dur = fmtDuration(item.durationSec);
                return (
                  <div key={item.id} className="relative aspect-[3/4] overflow-hidden bg-zinc-950">
                    <button
                      type="button"
                      onClick={() => toggleSelectItem(item)}
                      className="block size-full"
                    >
                      <GalleryThumb item={item} dimmed={isSelected} />

                      {/* Top-right circular selection ring (TikTok style) */}
                      <span
                        className={cn(
                          "pointer-events-none absolute top-2 right-2 flex size-6 items-center justify-center rounded-full border-2 text-[11px] font-bold transition-colors",
                          isSelected
                            ? "border-red-500 bg-red-500 text-white"
                            : "border-white/90 bg-black/25 text-transparent",
                        )}
                      >
                        {selectMultiple && multiIndex !== -1 ? multiIndex + 1 : <Check className="size-3.5" strokeWidth={3} />}
                      </span>

                      {/* Video duration badge */}
                      {item.mediaType === "video" && dur && (
                        <span className="pointer-events-none absolute right-2 bottom-1.5 text-[11px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                          {dur}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      aria-label="Remove from gallery"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDeleteGalleryItem(item.id);
                      }}
                      className="absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full bg-black/60 text-zinc-300 opacity-75 hover:text-red-400"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Bar: Select multiple (left) + Next pill button (right) */}
      <div
        className="flex shrink-0 items-center justify-between gap-4 border-t border-zinc-800/80 bg-[#09090b] px-4 pt-3"
        style={{ paddingBottom: "calc(0.85rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <button
          type="button"
          onClick={() => {
            setSelectMultiple((v) => {
              if (v) setMultiIds([]);
              return !v;
            });
          }}
          className="flex items-center gap-2 text-[14px] font-medium text-white"
        >
          <span
            className={cn(
              "flex size-5 items-center justify-center rounded-full border-2 transition-colors",
              selectMultiple ? "border-red-500 bg-red-500 text-white" : "border-zinc-500 text-transparent",
            )}
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          <span>Select multiple</span>
        </button>

        <button
          type="button"
          disabled={!hasSelection && galleryItems.length > 0}
          onClick={handleNext}
          className={cn(
            "h-10 min-w-[132px] rounded-lg px-6 text-[14px] font-semibold transition-colors",
            hasSelection
              ? "bg-red-600 text-white"
              : galleryItems.length === 0
                ? "bg-red-600 text-white"
                : "bg-zinc-800 text-zinc-500",
          )}
        >
          {galleryItems.length === 0
            ? "Add media"
            : selectMultiple && multiIds.length > 0
              ? `Next (${multiIds.length})`
              : "Next"}
        </button>
      </div>
    </div>
  );
}
