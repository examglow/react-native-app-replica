import { Link, useNavigate } from "@tanstack/react-router";
import {
  Camera,
  Eye,
  MessageCircle,
  Pencil,
  Play,
  Settings,
  Share2,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { BackButton, ProfileSkeleton, Screen, Verified } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { deleteDraft, listDrafts, type PostDraft } from "@/lib/drafts";
import { useUpload, type UploadJob } from "@/lib/upload";
import { cn } from "@/lib/utils";

const fmt = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(1)}K`
      : String(n);

type FeedVideo = {
  id: string;
  title: string;
  video_url: string;
  thumbnail_url: string;
  media_type?: "video" | "image";
  view_count: number;
  like_count: number;
  liked_by_user?: number;
};

type DBUser = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  cover: string;
  bio: string;
  is_private?: boolean;
  is_following?: boolean;
  is_blocked?: boolean;
  following_count?: number;
  followers_count?: number;
  videos_count?: number;
  total_likes?: number;
  total_views?: number;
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

const TABS = [
  ["videos", "Videos"],
  ["drafts", "Drafts"],
  ["liked", "Liked"],
] as const;

type ProfileTab = "videos" | "drafts" | "liked";

function VideoGrid({
  videos,
  loading,
  uploadJobs = [],
  onRetryUpload,
  onDismissUpload,
}: {
  videos: FeedVideo[];
  loading: boolean;
  uploadJobs?: UploadJob[];
  onRetryUpload?: (id: string) => void;
  onDismissUpload?: (id: string) => void;
}) {
  if (loading && uploadJobs.length === 0) {
    return (
      <div className="mt-1 grid grid-cols-3 gap-1">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="animate-pulse rounded-sm bg-zinc-800" style={{ aspectRatio: "9/16" }} />
        ))}
      </div>
    );
  }
  if (videos.length === 0 && uploadJobs.length === 0) {
    return <p className="py-16 text-center text-[14px] text-zinc-500">Nothing here yet.</p>;
  }
  return (
    <div className="grid grid-cols-3 gap-1">
      {uploadJobs.map((job) => {
        const thumb = job.input.coverPreviewUrl || job.input.previewUrl;
        const isImg = job.input.mediaType === "image";
        return (
          <div
            key={job.id}
            className="relative overflow-hidden rounded-sm bg-zinc-950"
            style={{ aspectRatio: "9/16" }}
          >
            {thumb && (isImg || job.input.coverPreviewUrl) ? (
              <img src={thumb} alt="" className="h-full w-full object-contain opacity-60" />
            ) : (
              <video src={job.input.previewUrl} muted playsInline className="h-full w-full object-contain opacity-60" />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 px-2 text-center">
              {job.status === "error" ? (
                <>
                  <p className="text-[11px] font-semibold text-red-400">Failed</p>
                  <button
                    type="button"
                    onClick={() => onRetryUpload?.(job.id)}
                    className="mt-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-semibold text-white"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissUpload?.(job.id)}
                    className="mt-1 text-[10px] text-zinc-400"
                  >
                    Dismiss
                  </button>
                </>
              ) : (
                <>
                  <span className="text-[14px] font-bold text-white">{job.progress}%</span>
                  <span className="mt-0.5 text-[10px] text-zinc-200">
                    {job.status === "done"
                      ? "Posted!"
                      : job.status === "processing"
                        ? "Processing…"
                        : job.status === "publishing"
                          ? "Publishing…"
                          : "Uploading…"}
                  </span>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-200",
                        job.status === "done" ? "bg-green-500" : "bg-red-500",
                      )}
                      style={{ width: `${job.progress}%` }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}
      {videos.map((video) => {
        const isImg = video.media_type === "image";
        const hasValidThumb =
          video.thumbnail_url &&
          !video.thumbnail_url.startsWith("blob:") &&
          !video.thumbnail_url.endsWith(".mp4") &&
          !video.thumbnail_url.endsWith(".webm");

        return (
          <Link
            key={video.id}
            to="/"
            search={{ v: video.id }}
            className="relative overflow-hidden rounded-sm bg-zinc-950"
            style={{ aspectRatio: "9/16" }}
          >
            {hasValidThumb ? (
              <img
                src={video.thumbnail_url}
                alt={video.title}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            ) : isImg ? (
              <img
                src={video.video_url}
                alt={video.title}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            ) : (
              <video
                src={`${video.video_url}#t=0.1`}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-contain"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            {!isImg && (
              <Play className="pointer-events-none absolute top-1.5 right-1.5 size-3.5 fill-white/80 text-white/80" />
            )}
            <div className="pointer-events-none absolute bottom-1.5 left-1.5 flex items-center gap-1">
              <Eye className="size-3 text-white" />
              <span className="text-[10px] font-medium text-white">{fmt(video.view_count)}</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function DraftsGrid({
  drafts,
  onDelete,
}: {
  drafts: PostDraft[];
  onDelete: (id: string) => void;
}) {
  if (drafts.length === 0) {
    return <p className="py-16 text-center text-[14px] text-zinc-500">No drafts saved yet.</p>;
  }
  return (
    <div className="grid grid-cols-3 gap-1">
      {drafts.map((d) => (
        <div
          key={d.id}
          className="relative overflow-hidden rounded-sm bg-zinc-950"
          style={{ aspectRatio: "9/16" }}
        >
          <Link to="/post" search={{ draft: d.id }} className="block size-full">
            {d.coverDataUrl ? (
              <img src={d.coverDataUrl} alt="" className="size-full object-contain opacity-85" />
            ) : (
              <div className="flex size-full items-center justify-center bg-zinc-900 text-[11px] text-zinc-400">
                {d.mediaType === "video" ? "Video Draft" : "Photo Draft"}
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
              DRAFT
            </span>
            {d.caption && (
              <span className="absolute right-1.5 bottom-1.5 left-1.5 truncate text-[10px] text-white">
                {d.caption}
              </span>
            )}
          </Link>
          <button
            type="button"
            aria-label="Delete draft"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(d.id);
            }}
            className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-black/70 text-zinc-300 hover:text-red-400"
          >
            <Trash2 className="size-3" />
          </button>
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
  const upload = useUpload();
  const navigate = useNavigate();

  const initialTab: ProfileTab =
    rawTab === "liked" ? "liked" : rawTab === "drafts" ? "drafts" : "videos";

  const [loading, setLoading] = useState(true);
  const [notFoundUser, setNotFoundUser] = useState(false);
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [editing, setEditing] = useState(rawTab === "edit");

  const [dbUser, setDbUser] = useState<DBUser | null>(null);
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [likedVideos, setLikedVideos] = useState<FeedVideo[]>([]);
  const [drafts, setDrafts] = useState<PostDraft[]>([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit profile state
  const [editName, setEditName] = useState("");
  const [editHandle, setEditHandle] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [editCover, setEditCover] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const isActualSelf =
    self || Boolean(auth.user && dbUser && auth.user.userId === dbUser.id);

  useEffect(() => {
    if (rawTab === "drafts") setTab("drafts");
    else if (rawTab === "liked") setTab("liked");
    else if (rawTab === "edit" && isActualSelf) openEdit();
  }, [rawTab]);

  // Load real user profile from PostgreSQL
  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFoundUser(false);

    if (self && auth.user) {
      api
        .getMe()
        .then((u: DBUser | null) => {
          if (!active) return;
          if (u && u.id && !(u as any).error) {
            setDbUser(u);
          }
          setLoading(false);
        })
        .catch(() => {
          if (active) setLoading(false);
        });
    } else if (!self) {
      api
        .getUserByHandle(person.handle)
        .then((u: DBUser | null) => {
          if (!active) return;
          if (u && u.id && !(u as any).error) {
            setDbUser(u);
            setFollowing(Boolean(u.is_following));
            setBlocked(Boolean(u.is_blocked));
          } else {
            setNotFoundUser(true);
          }
          setLoading(false);
        })
        .catch(() => {
          if (active) {
            setNotFoundUser(true);
            setLoading(false);
          }
        });
    } else {
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [self, auth.user?.userId, person.handle]);

  // Load real videos, liked videos, and drafts
  useEffect(() => {
    const targetId = self ? auth.user?.userId ?? "" : dbUser?.id ?? "";
    if (!targetId) {
      if (!loading) setVideosLoading(false);
      return;
    }

    let active = true;
    setVideosLoading(true);

    api
      .feed({ creatorId: targetId })
      .then((data: FeedVideo[]) => {
        if (!active) return;
        setVideos(Array.isArray(data) ? data : []);
        setVideosLoading(false);
      })
      .catch(() => {
        if (active) setVideosLoading(false);
      });

    if (tab === "liked" && isActualSelf) {
      api
        .feed()
        .then((all: FeedVideo[]) => {
          if (!active) return;
          setLikedVideos(Array.isArray(all) ? all.filter((v) => v.liked_by_user === 1) : []);
        })
        .catch(() => {});
    }

    if (isActualSelf && auth.user?.userId) {
      listDrafts(auth.user.userId).then((items) => {
        if (active) setDrafts(items);
      });
    }

    return () => {
      active = false;
    };
  }, [self, auth.user?.userId, dbUser?.id, tab, isActualSelf, loading, upload.completedVersion]);

  if (loading) return <ProfileSkeleton />;

  if (notFoundUser) {
    return (
      <Screen nav>
        <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">
          <p className="text-lg font-medium text-white">We couldn't find @{person.handle}.</p>
          <Link to="/" className="rounded-md bg-red-600 px-5 py-2 text-sm font-medium text-white">
            Back to Home
          </Link>
        </div>
      </Screen>
    );
  }

  const displayName = dbUser?.name ?? (self ? auth.user?.name : person.name) ?? person.name;
  const displayHandle = dbUser?.handle ?? (self ? auth.user?.handle : person.handle) ?? person.handle;
  const displayBio = dbUser?.bio ?? (self ? auth.user?.bio : person.bio) ?? "";
  const displayAvatar = dbUser?.avatar || (self ? auth.user?.avatar : person.avatar) || "";
  const displayCover = dbUser?.cover || (self ? auth.user?.cover : "") || "";
  const videoCount = videos.length;
  const followerCount = dbUser?.followers_count ?? 0;
  const followingCount = dbUser?.following_count ?? 0;
  const totalLikes = dbUser?.total_likes ?? videos.reduce((s, v) => s + (v.like_count ?? 0), 0);

  function openEdit() {
    setEditName(displayName);
    setEditHandle(displayHandle);
    setEditBio(displayBio);
    setEditAvatar(displayAvatar);
    setEditCover(displayCover);
    setAvatarFile(null);
    setCoverFile(null);
    setEditing(true);
  }

  const saveProfile = async () => {
    setSaving(true);
    try {
      let nextAvatar = editAvatar;
      let nextCover = editCover;

      if (avatarFile) {
        const up = await api.uploadMedia(avatarFile);
        nextAvatar = up.url;
      }
      if (coverFile) {
        const up = await api.uploadMedia(coverFile);
        nextCover = up.url;
      }

      const cleanedHandle = editHandle
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");

      const res = await auth.updateUser({
        name: editName.trim(),
        handle: cleanedHandle || displayHandle,
        bio: editBio.trim(),
        avatar: nextAvatar,
        cover: nextCover,
      });

      if (!res.ok) {
        toast.error(res.error || "Could not update profile");
        setSaving(false);
        return;
      }

      setDbUser((prev) =>
        prev
          ? {
              ...prev,
              name: editName.trim(),
              handle: cleanedHandle || prev.handle,
              bio: editBio.trim(),
              avatar: nextAvatar,
              cover: nextCover,
            }
          : prev,
      );
      setEditing(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const copyProfileLink = async () => {
    const url = `${window.location.origin}/profile/${encodeURIComponent(displayHandle)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `@${displayHandle} on Tiko`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      } catch {
        // ignore
      }
    }
  };

  const handleDeleteDraft = async (id: string) => {
    await deleteDraft(id);
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <Screen nav={self}>
      {/* Small breathing space at top so banner sits cleanly below status bar */}
      <div style={{ paddingTop: "calc(1.25rem + env(safe-area-inset-top, 0px))" }}>
        {/* Cover + avatar */}
        <div className="relative">
          {displayCover ? (
            <img src={displayCover} alt="" fetchPriority="high" className="h-40 w-full object-cover" />
          ) : (
            <div className="h-40 w-full bg-zinc-900" />
          )}

          {/* Top bar over banner: Settings (left) + Pencil edit (right) on own profile */}
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-3 pt-3">
            {isActualSelf ? (
              <Link
                to="/settings"
                aria-label="Settings and privacy"
                className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
              >
                <Settings className="size-5" />
              </Link>
            ) : (
              <BackButton className="bg-black/45 text-white backdrop-blur-sm" />
            )}

            {isActualSelf ? (
              <button
                type="button"
                aria-label="Edit profile"
                onClick={openEdit}
                className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
              >
                <Pencil className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Share profile"
                onClick={copyProfileLink}
                className="flex size-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
              >
                <Share2 className="size-4" />
              </button>
            )}
          </div>

          <div className="absolute right-4 -bottom-10">
            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={displayName}
                className="size-20 rounded-full border-2 border-white object-cover"
              />
            ) : (
              <span className="flex size-20 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xl font-semibold text-white">
                {(displayName || displayHandle || "?").charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Profile info */}
      <div className="px-4 pt-3">
        <div className="min-h-[3rem]">
          <h1 className="flex items-center gap-1.5 text-[18px] leading-tight font-bold text-white">
            {displayName || displayHandle}
            {person.verified && <Verified />}
          </h1>
          <p className="text-[13px] text-zinc-400">@{displayHandle}</p>
          {displayBio ? (
            <p className="mt-1 max-w-[74%] text-[13px] text-zinc-300">{displayBio}</p>
          ) : null}
        </div>

        {/* Stats row + Share icon tucked cleanly on the right for own profile */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-5">
            {[
              { label: "Videos", val: videoCount },
              { label: "Followers", val: followerCount },
              { label: "Following", val: followingCount },
              { label: "Likes", val: totalLikes },
            ].map((s) => (
              <span key={s.label} className="flex flex-col items-center">
                <b className="text-[15px] font-bold text-white">{fmt(s.val)}</b>
                <span className="text-[11px] text-zinc-400">{s.label}</span>
              </span>
            ))}
          </div>

          {isActualSelf && (
            <button
              type="button"
              aria-label="Share profile"
              onClick={copyProfileLink}
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-white hover:bg-zinc-800"
            >
              <Share2 className="size-4" />
            </button>
          )}
        </div>

        {/* Follow + Message buttons — spectators only */}
        {!isActualSelf && dbUser && !blocked && (
          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={async () => {
                if (!auth.user) {
                  void navigate({ to: "/signin" });
                  return;
                }
                const res = await api.toggleFollow(dbUser.id);
                if (typeof res?.following === "boolean") {
                  setFollowing(res.following);
                  setDbUser((prev) =>
                    prev
                      ? {
                          ...prev,
                          followers_count: Math.max(
                            0,
                            (prev.followers_count ?? 0) + (res.following ? 1 : -1),
                          ),
                        }
                      : prev,
                  );
                }
              }}
              className={cn(
                "flex-1 rounded-full py-2.5 text-[14px] font-semibold",
                following ? "border border-zinc-700 bg-zinc-900 text-white" : "bg-red-600 text-white",
              )}
            >
              {following ? "Following" : "Follow"}
            </button>
            <Link
              to="/messages/$userId"
              params={{ userId: dbUser.id }}
              className="flex flex-1 items-center justify-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 py-2.5 text-[14px] font-semibold text-white"
            >
              <MessageCircle className="size-4" />
              Message
            </Link>
          </div>
        )}

        {blocked && (
          <p className="mt-3 text-[13px] text-red-400">
            You have blocked this account.
          </p>
        )}
      </div>

      {/* Tabs */}
      <div className="px-4">
        <nav className="mt-6 flex border-b border-zinc-800">
          {TABS.filter(([key]) => key === "videos" || isActualSelf).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "flex-1 border-b-2 pb-2.5 text-center text-[14px]",
                tab === key
                  ? "border-white font-semibold text-white"
                  : "border-transparent text-zinc-400",
              )}
            >
              {key === "drafts" && drafts.length > 0 ? `${label} (${drafts.length})` : label}
            </button>
          ))}
        </nav>
        <div className="pt-2 pb-6">
          {tab === "drafts" ? (
            <DraftsGrid drafts={drafts} onDelete={handleDeleteDraft} />
          ) : (
            <VideoGrid
              videos={tab === "videos" ? videos : likedVideos}
              loading={videosLoading}
              uploadJobs={tab === "videos" && isActualSelf ? upload.jobs : []}
              onRetryUpload={upload.retryUpload}
              onDismissUpload={upload.dismissUpload}
            />
          )}
        </div>
      </div>

      {/* Edit Profile overlay */}
      {editing && isActualSelf && (
        <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
          <header
            className="flex items-center justify-between px-4 pb-4"
            style={{ paddingTop: "calc(2.25rem + env(safe-area-inset-top, 0px))" }}
          >
            <button
              type="button"
              disabled={saving}
              onClick={() => setEditing(false)}
              className="text-[15px] text-white"
            >
              Cancel
            </button>
            <h2 className="text-[16px] font-semibold text-white">Edit profile</h2>
            <button
              type="button"
              disabled={saving}
              onClick={saveProfile}
              className="text-[15px] font-semibold text-red-500 disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </header>

          {/* Cover */}
          <div className="relative h-32 w-full bg-zinc-900">
            {editCover && (
              <img src={editCover} alt="" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="absolute inset-0 flex items-center justify-center bg-black/40"
            >
              <Camera className="size-7 text-white" />
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setCoverFile(f);
                setEditCover(URL.createObjectURL(f));
              }}
            />
          </div>

          {/* Avatar */}
          <div className="flex justify-center">
            <div className="relative -mt-8">
              {editAvatar ? (
                <img
                  src={editAvatar}
                  alt=""
                  className="size-20 rounded-full border-2 border-white object-cover"
                />
              ) : (
                <span className="flex size-20 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xl font-semibold text-white">
                  {(editName || displayName || "?").charAt(0).toUpperCase()}
                </span>
              )}
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute -bottom-1 left-1/2 flex size-7 -translate-x-1/2 items-center justify-center rounded-full border-2 border-black bg-red-600"
              >
                <Camera className="size-4 text-white" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setAvatarFile(f);
                  setEditAvatar(URL.createObjectURL(f));
                }}
              />
            </div>
          </div>

          <div className="mt-6 space-y-5 px-5">
            <label className="block border-b border-zinc-800 pb-2">
              <span className="text-[12px] text-zinc-400">Name</span>
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 w-full bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
                placeholder="Your name"
              />
            </label>
            <label className="block border-b border-zinc-800 pb-2">
              <span className="text-[12px] text-zinc-400">Username</span>
              <div className="mt-1 flex items-center">
                <span className="text-[15px] text-zinc-500">@</span>
                <input
                  value={editHandle}
                  onChange={(e) =>
                    setEditHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                  }
                  className="ml-0.5 w-full bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
                  placeholder="username"
                />
              </div>
            </label>
            <label className="block border-b border-zinc-800 pb-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-zinc-400">Bio</span>
                <span className="text-[11px] text-zinc-500">{editBio.length}/80</span>
              </div>
              <textarea
                value={editBio}
                onChange={(e) => setEditBio(e.target.value.slice(0, 80))}
                maxLength={80}
                rows={3}
                placeholder="Bio"
                className="mt-1 w-full resize-none bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
              />
            </label>
          </div>
        </div>
      )}
    </Screen>
  );
}
