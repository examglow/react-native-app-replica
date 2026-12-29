import { Camera, EllipsisVertical, Eye, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

import { BackButton, ProfileSkeleton, Screen, Verified } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
  : n >= 1000 ? `${(n / 1000).toFixed(1)}K`
  : String(n);

type FeedVideo = {
  id: string;
  title: string;
  thumbnail_url: string;
  view_count: number;
  like_count: number;
};

type DBUser = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  cover: string;
  bio: string;
  following_count?: number;
  followers_count?: number;
  videos_count?: number;
  total_likes?: number;
};

export type Person = {
  handle: string;
  name: string;
  short: string;
  avatar?: string;
  bio?: string;
  verified: boolean;
  films: number;
  following: number;
  followers: number;
  taste: never[];
  watched: string[];
  watchlist: string[];
};

const TABS = [["videos", "Videos"], ["liked", "Liked"]] as const;

function VideoGrid({ videos, loading }: { videos: FeedVideo[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-0.5 mt-1">
        {[1,2,3,4,5,6].map(i => (
          <div key={i} className="animate-pulse bg-zinc-800 rounded-sm" style={{ aspectRatio: "9/16" }} />
        ))}
      </div>
    );
  }
  if (videos.length === 0) {
    return <p className="py-16 text-center text-[14px] text-zinc-500">Nothing here yet.</p>;
  }
  return (
    <div className="grid grid-cols-3 gap-0.5">
      {videos.map(video => (
        <div key={video.id} className="relative overflow-hidden rounded-sm" style={{ aspectRatio: "9/16" }}>
          <img src={video.thumbnail_url} alt={video.title} loading="lazy"
            className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1">
            <Eye className="size-3 text-white" />
            <span className="text-[10px] font-medium text-white">{fmt(video.view_count)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileView({
  person,
  tab: rawTab,
  self = false,
}: {
  person: Person;
  tab: string | undefined;
  self?: boolean;
}) {
  const auth = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"videos" | "liked">(rawTab === "liked" ? "liked" : "videos");
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Real data from DB
  const [dbUser, setDbUser] = useState<DBUser | null>(null);
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [likedVideos, setLikedVideos] = useState<FeedVideo[]>([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [following, setFollowing] = useState(false);

  // Edit profile state
  const [editName, setEditName] = useState("");
  const [editHandle, setEditHandle] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [editCover, setEditCover] = useState("");
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Determine who we're viewing
  const viewingId = self
    ? auth.user?.userId ?? ""
    : person.handle; // for other profiles we'd need their userId — use handle as fallback

  useEffect(() => {
    setLoading(true);
    // Load user from DB if we have an ID
    if (self && auth.user) {
      api.getMe().then((u: DBUser | null) => {
        if (u && !u.id?.includes("error")) setDbUser(u);
        setLoading(false);
      }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [self, auth.user?.userId]);

  useEffect(() => {
    setVideosLoading(true);
    const userId = self ? (auth.user?.userId ?? "") : "";
    if (!userId) {
      setVideosLoading(false);
      return;
    }
    // Fetch videos posted by this user
    api.feed({ creatorId: userId }).then((data: FeedVideo[]) => {
      setVideos(Array.isArray(data) ? data : []);
      setVideosLoading(false);
    }).catch(() => setVideosLoading(false));

    // Fetch liked videos
    if (tab === "liked") {
      api.feed().then((all: FeedVideo[]) => {
        // Filter to liked — the feed returns liked_by_user flag
        const liked = (all as any[]).filter(v => v.liked_by_user === 1);
        setLikedVideos(liked);
      }).catch(() => {});
    }
  }, [self, auth.user?.userId, tab]);

  if (loading) return <ProfileSkeleton />;

  // Display values: DB takes priority, then auth session, then person prop
  const displayName    = dbUser?.name    ?? (self ? auth.user?.name    : person.name)   ?? person.name;
  const displayHandle  = dbUser?.handle  ?? (self ? auth.user?.handle  : person.handle) ?? person.handle;
  const displayBio     = dbUser?.bio     ?? (self ? auth.user?.bio     : person.bio)    ?? "";
  const displayAvatar  = editAvatar || dbUser?.avatar  || (self ? auth.user?.avatar  : person.avatar) || "";
  const displayCover   = editCover  || dbUser?.cover   || (self ? auth.user?.cover   : "")            || "";
  const videoCount     = videos.length;
  const followerCount  = dbUser?.followers_count  ?? person.followers;
  const followingCount = dbUser?.following_count  ?? person.following;
  const totalLikes     = videos.reduce((s, v) => s + (v.like_count ?? 0), 0);

  const openEdit = () => {
    setEditName(displayName);
    setEditHandle(displayHandle);
    setEditBio(displayBio);
    setEditAvatar(displayAvatar);
    setEditCover(displayCover);
    setMenuOpen(false);
    setEditing(true);
  };

  const saveProfile = async () => {
    auth.updateUser({
      name: editName.trim(),
      handle: editHandle.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
      bio: editBio.trim(),
      avatar: editAvatar,
      cover: editCover,
    });
    setEditing(false);
    toast("Profile updated");
  };

  async function readFile(file: File): Promise<string> {
    return new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result as string); r.readAsDataURL(file); });
  }

  const selfMenu = [
    { label: "Edit Profile", action: openEdit },
    { label: "Share Profile", action: () => { toast("Link copied"); setMenuOpen(false); } },
    { label: "Copy Profile Link", action: () => { toast("Link copied"); setMenuOpen(false); } },
    { label: "Settings & Privacy", action: () => { setMenuOpen(false); void navigate({ to: "/settings" }); } },
  ];
  const otherMenu = [
    { label: "Copy Profile Link", action: () => { toast("Link copied"); setMenuOpen(false); } },
    { label: "Report", action: () => { toast("Report submitted"); setMenuOpen(false); } },
    { label: "Block", action: () => { toast("Blocked"); setMenuOpen(false); }, danger: true },
  ];

  return (
    <Screen nav={self}>
      {/* Bottom-sheet menu */}
      {menuOpen && (
        <>
          <button type="button" aria-label="Close" onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/50" />
          <div className="fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-2xl bg-zinc-900 pb-8">
            <div className="mx-auto mt-3 mb-2 h-1 w-10 rounded-full bg-zinc-700" />
            {(self ? selfMenu : otherMenu).map(item => (
              <button key={item.label} type="button" onClick={item.action}
                className={cn("flex w-full items-center px-6 py-4 text-[16px] border-b border-zinc-800 last:border-0",
                  "danger" in item && item.danger ? "text-red-500" : "text-white")}>
                {item.label}
              </button>
            ))}
            <button type="button" onClick={() => setMenuOpen(false)}
              className="flex w-full items-center justify-center px-6 py-4 text-[16px] font-semibold text-zinc-400">
              Cancel
            </button>
          </div>
        </>
      )}

      {/* Cover + avatar */}
      <div className="relative">
        {displayCover
          ? <img src={displayCover} alt="" fetchPriority="high" className="h-40 w-full object-cover" />
          : <div className="h-40 w-full bg-zinc-900" />}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-5">
          {self ? <span /> : <BackButton className="text-white" />}
          {self && (
            <button type="button" onClick={() => setMenuOpen(true)}
              className="flex size-10 items-center justify-center text-white">
              <EllipsisVertical className="size-6" />
            </button>
          )}
        </div>
        <div className="absolute -bottom-10 right-4">
          {displayAvatar
            ? <img src={displayAvatar} alt={displayName} className="size-20 rounded-full border-2 border-white object-cover" />
            : <span className="flex size-20 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xl font-semibold text-white">
                {(displayName || "?").charAt(0).toUpperCase()}
              </span>}
        </div>
      </div>

      {/* Profile info */}
      <div className="px-4 pt-3">
        <div className="min-h-[3rem]">
          <h1 className="flex items-center gap-1.5 text-[18px] font-bold text-white leading-tight">
            {displayName || ""}
            {person.verified && <Verified />}
          </h1>
          <p className="text-[13px] text-zinc-400">@{displayHandle || ""}</p>
          {displayBio ? <p className="mt-1 text-[13px] text-zinc-300 max-w-[70%]">{displayBio}</p> : null}
        </div>

        {/* Stats */}
        <div className="mt-3 flex items-center gap-5">
          {[
            { label: "Videos", val: videoCount },
            { label: "Followers", val: followerCount },
            { label: "Following", val: followingCount },
            { label: "Likes", val: totalLikes },
          ].map(s => (
            <span key={s.label} className="flex flex-col items-center">
              <b className="text-[15px] font-bold text-white">{fmt(s.val)}</b>
              <span className="text-[11px] text-zinc-400">{s.label}</span>
            </span>
          ))}
        </div>

        {/* Follow / Message — spectators only */}
        {!self && (
          <div className="mt-3 flex items-center gap-3">
            <button type="button"
              onClick={async () => {
                const res = await api.toggleFollow(viewingId);
                setFollowing((res as any)?.following ?? !following);
              }}
              className={cn("rounded-full px-8 py-2 text-[14px] font-medium",
                following ? "border border-zinc-600 text-white" : "bg-red-600 text-white")}>
              {following ? "Following" : "Follow"}
            </button>
            <button type="button" onClick={() => toast("Messaging coming soon")}
              className="rounded-full border border-zinc-600 px-6 py-2 text-[14px] font-medium text-white">
              Message
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="px-4">
        <nav className="mt-6 flex border-b border-zinc-800">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" onClick={() => setTab(key as "videos" | "liked")}
              className={cn("flex-1 pb-2.5 text-center text-[15px]",
                tab === key ? "border-b-2 border-white font-semibold text-white" : "border-b-2 border-transparent text-zinc-400")}>
              {label}
            </button>
          ))}
        </nav>
        <div className="pt-2 pb-6">
          <VideoGrid videos={tab === "videos" ? videos : likedVideos} loading={videosLoading} />
        </div>
      </div>

      {/* Edit Profile overlay */}
      {editing && self && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
          <header className="flex items-center justify-between px-4 pt-8 pb-4">
            <button type="button" onClick={() => setEditing(false)} className="text-[15px] text-white">Cancel</button>
            <h2 className="text-[16px] font-semibold text-white">Edit profile</h2>
            <button type="button" onClick={saveProfile} className="text-[15px] font-semibold text-red-500">Save</button>
          </header>

          {/* Cover */}
          <div className="relative h-32 w-full bg-zinc-900">
            {editCover && <img src={editCover} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <button type="button" onClick={() => coverInputRef.current?.click()}
              className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Camera className="size-7 text-white" />
            </button>
            <input ref={coverInputRef} type="file" accept="image/*" className="hidden"
              onChange={async e => { const f = e.target.files?.[0]; if (f) setEditCover(await readFile(f)); }} />
          </div>

          {/* Avatar */}
          <div className="flex justify-center">
            <div className="relative -mt-8">
              {editAvatar
                ? <img src={editAvatar} alt="" className="size-20 rounded-full border-2 border-white object-cover" />
                : <span className="flex size-20 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xl font-semibold text-white">
                    {(editName || displayName || "?").charAt(0).toUpperCase()}
                  </span>}
              <button type="button" onClick={() => avatarInputRef.current?.click()}
                className="absolute -bottom-1 left-1/2 flex size-7 -translate-x-1/2 items-center justify-center rounded-full bg-red-600 border-2 border-black">
                <Camera className="size-4 text-white" />
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden"
                onChange={async e => { const f = e.target.files?.[0]; if (f) setEditAvatar(await readFile(f)); }} />
            </div>
          </div>

          <div className="mt-6 space-y-5 px-5">
            {[
              { label: "Name", val: editName, set: setEditName, type: "text" },
              { label: "Username", val: editHandle, set: setEditHandle, type: "text" },
            ].map(f => (
              <label key={f.label} className="block border-b border-zinc-800 pb-2">
                <span className="text-[12px] text-zinc-400">{f.label}</span>
                <input value={f.val} onChange={e => f.set(e.target.value)}
                  className="mt-1 w-full bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
                  placeholder={f.label} />
              </label>
            ))}
            <label className="block border-b border-zinc-800 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-400">Bio</span>
                <span className="text-[11px] text-zinc-500">{editBio.length}/80</span>
              </div>
              <textarea value={editBio} onChange={e => setEditBio(e.target.value.slice(0, 80))}
                maxLength={80} rows={3} placeholder="Bio"
                className="mt-1 w-full resize-none bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500" />
            </label>
          </div>
        </div>
      )}
    </Screen>
  );
}
