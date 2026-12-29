import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera } from "lucide-react";

import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { HEADER_TOP_STYLE } from "@/components/reelmark";

export const Route = createFileRoute("/setup-profile")({
  head: () => ({
    meta: [{ title: "Set Up Profile — Tiko" }],
  }),
  component: SetupProfilePage,
});

function generateHandle(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
}

function SetupProfilePage() {
  const auth = useAuth();
  const navigate = useNavigate();

  const [coverUrl, setCoverUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [nameVal, setNameVal] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");

  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!auth.loading && !auth.user) {
      void navigate({ to: "/signup" });
    }
  }, [auth.loading, auth.user]);

  // Pre-fill from auth user once loaded
  useEffect(() => {
    if (auth.user) {
      setNameVal(auth.user.name || "");
      setUsername(auth.user.handle || generateHandle(auth.user.name || ""));
      setBio(auth.user.bio || "");
      setAvatarUrl(auth.user.avatar || "");
      setCoverUrl(auth.user.cover || "");
    }
  }, [auth.user?.userId]);

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setCoverUrl(URL.createObjectURL(file));
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
  }

  async function handleFinish() {
    setSaving(true);
    try {
      let finalAvatar = avatarUrl;
      let finalCover = coverUrl;
      if (avatarFile) {
        const up = await api.uploadMedia(avatarFile);
        finalAvatar = up.url;
      }
      if (coverFile) {
        const up = await api.uploadMedia(coverFile);
        finalCover = up.url;
      }
      await auth.updateUser({
        name: nameVal.trim() || auth.user?.name || "",
        handle: username.trim() || auth.user?.handle || "",
        bio: bio.trim(),
        avatar: finalAvatar,
        cover: finalCover,
        onboarded: true,
      });
      void navigate({ to: "/" });
    } catch {
      await auth.updateUser({
        name: nameVal.trim() || auth.user?.name || "",
        handle: username.trim() || auth.user?.handle || "",
        bio: bio.trim(),
        onboarded: true,
      });
      void navigate({ to: "/" });
    } finally {
      setSaving(false);
    }
  }

  function handleSkip() {
    auth.updateUser({ onboarded: true });
    void navigate({ to: "/" });
  }

  if (auth.loading || !auth.user) return null;

  return (
    <div
      className="bg-black min-h-screen flex flex-col"
      style={{ maxWidth: 430, margin: "0 auto" }}
    >
      {/* Header */}
      <div className="relative flex items-center justify-center px-5 pb-4" style={HEADER_TOP_STYLE}>
        <button
          type="button"
          onClick={() => void navigate({ to: "/onboarding" })}
          className="absolute left-5 flex items-center justify-center text-white"
          aria-label="Go back"
        >
          <ArrowLeft className="size-6" />
        </button>
        <h1 className="text-white text-[17px] font-semibold">Set up your profile</h1>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto pb-10">
        {/* Cover photo */}
        <div
          className="relative w-full bg-zinc-800 flex items-center justify-center"
          style={{ height: 144 }}
        >
          {coverUrl ? (
            <img
              src={coverUrl}
              alt="Cover"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : null}
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50"
            aria-label="Change cover photo"
          >
            <Camera className="size-5 text-white" />
          </button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverChange}
          />
        </div>

        {/* Avatar */}
        <div className="flex justify-center" style={{ marginTop: -48 }}>
          <div className="relative">
            <div className="size-24 rounded-full bg-zinc-700 overflow-hidden border-4 border-black">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-zinc-700" />
              )}
            </div>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 border-2 border-black"
              aria-label="Change avatar"
            >
              <Camera className="size-4 text-white" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
        </div>

        {/* Form fields */}
        <div className="px-5 mt-6 space-y-4">
          {/* Name */}
          <div className="border-b border-zinc-800 pb-2">
            <label className="text-zinc-500 text-[12px] uppercase tracking-wide">Name</label>
            <input
              type="text"
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              className="w-full bg-transparent text-white text-[15px] outline-none mt-1 placeholder:text-zinc-600"
              placeholder="Your name"
              autoComplete="name"
            />
          </div>

          {/* Username */}
          <div className="border-b border-zinc-800 pb-2">
            <label className="text-zinc-500 text-[12px] uppercase tracking-wide">Username</label>
            <div className="flex items-center mt-1">
              <span className="text-zinc-500 text-[15px]">@</span>
              <input
                type="text"
                value={username}
                onChange={(e) =>
                  setUsername(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                  )
                }
                className="flex-1 bg-transparent text-white text-[15px] outline-none ml-0.5 placeholder:text-zinc-600"
                placeholder="username"
                autoComplete="username"
              />
            </div>
          </div>

          {/* Bio */}
          <div className="border-b border-zinc-800 pb-2">
            <div className="flex items-center justify-between">
              <label className="text-zinc-500 text-[12px] uppercase tracking-wide">Bio</label>
              <span className="text-zinc-600 text-[12px]">{bio.length}/80</span>
            </div>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 80))}
              rows={3}
              placeholder="Tell people about yourself..."
              className="w-full bg-transparent text-white text-[15px] outline-none mt-1 resize-none placeholder:text-zinc-600"
            />
          </div>
        </div>

        {/* Finish button */}
        <div className="px-5 mt-8">
          <button
            type="button"
            disabled={saving}
            onClick={handleFinish}
            className="h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Saving…" : "Finish Setup"}
          </button>
        </div>
      </div>
    </div>
  );
}
