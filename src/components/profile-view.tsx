import { Camera, EllipsisVertical } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

import { BackButton, Screen, Verified } from "@/components/reelmark";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AI_VIDEOS, coverImage, videoById, type Person } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const formatCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);

const TABS = [
  ["videos", "Videos"],
  ["liked", "Liked"],
] as const;

function VideoGrid({ ids, fallback }: { ids: string[]; fallback: string[] }) {
  const list = (ids.length > 0 ? ids : fallback).flatMap((id) => videoById(id) ?? []);
  if (list.length === 0) {
    return <p className="py-16 text-center text-[14px] text-zinc-500">Nothing here yet.</p>;
  }
  return (
    <div className="grid grid-cols-3 gap-1">
      {list.map((video) => (
        <div key={video.id} className="relative overflow-hidden">
          <img src={video.thumb} alt={video.title} loading="lazy" className="aspect-video w-full object-cover" />
        </div>
      ))}
    </div>
  );
}

export function ProfileView({ person, tab: rawTab, self = false }: { person: Person; tab: string | undefined; self?: boolean }) {
  const store = useStore();
  const navigate = useNavigate();
  const [tabPick, setTabPick] = useState<"videos" | "liked" | null>(null);
  const tab = tabPick ?? (rawTab === "liked" ? "liked" : "videos");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(store.profileName ?? person.name);
  const [username, setUsername] = useState(store.profileHandle ?? person.handle);
  const [bio, setBio] = useState(store.profileBio ?? store.bio ?? "");

  const displayName = self ? store.profileName ?? person.name : person.name;
  const displayHandle = self ? store.profileHandle ?? person.handle : person.handle;
  const displayBio = self ? store.profileBio ?? store.bio : person.bio ?? "";
  const displayAvatar = self ? store.profileAvatar ?? person.avatar : person.avatar;
  const displayCover = self ? store.profileCover ?? coverImage : coverImage;

  const isFollowing = store.following.includes(person.handle);

  const openEdit = () => {
    setName(store.profileName ?? person.name);
    setUsername(store.profileHandle ?? person.handle);
    setBio(store.profileBio ?? store.bio ?? "");
    setEditing(true);
  };

  const saveProfile = () => {
    store.updateProfile({
      name,
      handle: username,
      bio,
      avatar: store.profileAvatar ?? person.avatar,
      cover: store.profileCover ?? coverImage,
    });
    setEditing(false);
    toast("Profile updated");
  };

  const likedIds = store.liked.filter((id) => videoById(id));

  return (
    <Screen nav={self}>
      {/* Cover + avatar overlapping the banner */}
      <div className="relative">
        <img src={displayCover} alt="" fetchPriority="high" className="h-40 w-full object-cover" />
        {/* Top bar overlaid on banner */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-5">
          {self ? <span /> : <BackButton className="text-white" />}
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="More options" className="flex size-10 items-center justify-center text-white">
              <EllipsisVertical className="size-6" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {self ? (
                <>
                  <DropdownMenuItem onSelect={openEdit}>Edit Profile</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toast("Profile link copied")}>Share Profile</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toast("Profile link copied")}>Copy Profile Link</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void navigate({ to: "/settings" })}>Settings & Privacy</DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem onSelect={() => toast("Profile link copied")}>Copy profile link</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toast("Report submitted")}>Report</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => toast(`${person.short} blocked`)}>Block</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {/* Avatar centred on bottom edge of banner */}
        <div className="absolute -bottom-10 right-4">
          {displayAvatar ? (
            <img src={displayAvatar} alt={person.name} className="size-20 rounded-full border-2 border-white object-cover" />
          ) : (
            <span className="flex size-20 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xl font-semibold text-white">
              {person.name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2)}
            </span>
          )}
        </div>
      </div>

      {/* Content starts below banner + avatar overlap */}
      <div className="px-4 pt-12">
        <div className="flex flex-col items-center">
          <h1 className="mt-2 flex items-center gap-1.5 text-[18px] font-bold text-white">
            {displayName}
            {person.verified ? <Verified /> : null}
          </h1>
          <p className="text-[13px] text-zinc-400">@{displayHandle}</p>
          {displayBio ? <p className="mt-1 px-8 text-center text-[13px] text-zinc-300">{displayBio}</p> : null}

          <p className="mt-2 flex items-center gap-6">
            <span className="flex flex-col items-center">
              <b className="text-[16px] font-bold text-white">{person.films}</b>
              <span className="text-[11px] text-zinc-400">Videos</span>
            </span>
            <span className="flex flex-col items-center">
              <b className="text-[16px] font-bold text-white">{person.followers + (isFollowing ? 1 : 0)}</b>
              <span className="text-[11px] text-zinc-400">Followers</span>
            </span>
            <span className="flex flex-col items-center">
              <b className="text-[16px] font-bold text-white">{person.following}</b>
              <span className="text-[11px] text-zinc-400">Following</span>
            </span>
            <span className="flex flex-col items-center">
              <b className="text-[16px] font-bold text-white">{formatCount(person.films * 847)}</b>
              <span className="text-[11px] text-zinc-400">Likes</span>
            </span>
          </p>

          <div className="mt-4 flex items-center justify-center gap-3">
            {self ? (
              <>
                <button
                  type="button"
                  onClick={openEdit}
                  className="rounded-full border border-zinc-600 px-8 py-2 text-[14px] font-medium text-white"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => toast("Upload flow opens here")}
                  className="rounded-full bg-red-600 px-6 py-2 text-[14px] font-medium text-white"
                >
                  New Post
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  aria-pressed={isFollowing}
                  onClick={() => store.toggleFollow(person.handle)}
                  className={cn(
                    "rounded-full px-8 py-2 text-[14px] font-medium",
                    isFollowing
                      ? "border border-zinc-600 bg-transparent text-white"
                      : "bg-red-600 text-white",
                  )}
                >
                  {isFollowing ? "Following" : "Follow"}
                </button>
                <button
                  type="button"
                  onClick={() => toast(`Message to ${person.short}`, { description: "Messaging isn't available yet." })}
                  className="rounded-full border border-zinc-600 px-6 py-2 text-[14px] font-medium text-white"
                >
                  Message
                </button>
              </>
            )}
          </div>
        </div>

        <nav aria-label="Profile sections" className="mt-6 flex border-b border-zinc-800">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTabPick(key === "liked" ? "liked" : "videos")}
              data-active={tab === key}
              className={cn(
                "flex-1 pb-2.5 text-center text-[15px]",
                tab === key
                  ? "border-b-2 border-white font-semibold text-white"
                  : "border-b-2 border-transparent text-zinc-400",
              )}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="pt-2 pb-6">
          {tab === "videos" ? (
            <VideoGrid ids={AI_VIDEOS.slice(0, 6).map((v) => v.id)} fallback={["v2", "v4", "v7"]} />
          ) : (
            <VideoGrid ids={likedIds} fallback={["v2", "v4", "v7"]} />
          )}
        </div>
      </div>

      {editing && self ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
          <header className="flex items-center justify-between px-4 pt-6 pb-4">
            <button type="button" onClick={() => setEditing(false)} className="text-[15px] text-white">
              Cancel
            </button>
            <h2 className="text-[16px] font-semibold text-white">Edit profile</h2>
            <button type="button" onClick={saveProfile} className="text-[15px] font-semibold text-red-500">
              Save
            </button>
          </header>

          <div className="relative">
            <img src={displayCover} alt="" className="h-32 w-full object-cover" />
            <button
              type="button"
              aria-label="Change cover photo"
              onClick={() => toast("Cover changes aren't available yet.")}
              className="absolute inset-0 flex items-center justify-center bg-black/40"
            >
              <Camera className="size-7 text-white" />
            </button>
          </div>

          <div className="flex justify-center">
            <div className="relative -mt-8">
              {displayAvatar ? (
                <img src={displayAvatar} alt="" className="size-20 rounded-full border-2 border-white object-cover" />
              ) : (
                <span className="flex size-20 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xl font-semibold text-white">
                  {person.name.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2)}
                </span>
              )}
              <button
                type="button"
                aria-label="Change avatar"
                onClick={() => toast("Avatar changes aren't available yet.")}
                className="absolute -bottom-1 left-1/2 flex size-7 -translate-x-1/2 items-center justify-center rounded-full bg-zinc-800 text-white"
              >
                <Camera className="size-4" />
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-5 px-5">
            <label className="block border-b border-zinc-800 pb-2">
              <span className="text-[12px] text-zinc-400">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full bg-transparent text-[15px] text-white outline-hidden placeholder:text-zinc-500"
                placeholder="Name"
              />
            </label>
            <label className="block border-b border-zinc-800 pb-2">
              <span className="text-[12px] text-zinc-400">Username</span>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full bg-transparent text-[15px] text-white outline-hidden placeholder:text-zinc-500"
                placeholder="Username"
              />
            </label>
            <label className="block border-b border-zinc-800 pb-2">
              <span className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-400">Bio</span>
                <span className="text-[11px] text-zinc-500">{bio.length}/80</span>
              </span>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={80}
                rows={3}
                placeholder="Bio"
                className="mt-1 w-full resize-none bg-transparent text-[15px] text-white outline-hidden placeholder:text-zinc-500"
              />
            </label>
          </div>
        </div>
      ) : null}
    </Screen>
  );
}
