import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader, Screen } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [{ title: "Notifications — Tiko" }],
  }),
  component: NotificationsPage,
});

type Notice = {
  id: string;
  type: string;
  from_name: string;
  from_handle: string;
  from_avatar: string;
  from_user_id: string;
  video_id?: string;
  read: boolean;
  created_at: string;
};

function timeAgo(ts: string) {
  const diff = Date.now() - new Date(ts).getTime();
  const s = Math.max(0, Math.floor(diff / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

function typeText(type: string) {
  if (type === "follow") return "started following you";
  if (type === "like") return "liked your video";
  if (type === "comment") return "commented on your video";
  return "interacted with your content";
}

function NotificationsPage() {
  const auth = useAuth();
  const { clearUnread } = useStore();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clearUnread();
    if (!auth.user) {
      setLoading(false);
      return;
    }
    api
      .getNotifications()
      .then((data: Notice[]) => {
        setNotices(Array.isArray(data) ? data : []);
        clearUnread();
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [auth.user?.userId, clearUnread]);

  const handleClear = async () => {
    await api.clearNotifications();
    setNotices([]);
    clearUnread();
    toast("Notifications cleared");
  };

  return (
    <Screen nav>
      <PageHeader title="Notifications">
        {notices.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1 rounded-full bg-zinc-900 px-3 py-1.5 text-[12px] text-zinc-400 hover:text-white"
          >
            <Trash2 className="size-3.5" />
            Clear
          </button>
        )}
      </PageHeader>
      {loading ? (
        <div className="space-y-3 px-5 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 border-b border-zinc-800 py-3">
              <div className="size-11 shrink-0 animate-pulse rounded-full bg-zinc-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-48 animate-pulse rounded bg-zinc-800" />
                <div className="h-3 w-24 animate-pulse rounded bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : !auth.user ? (
        <div className="px-5 pt-12 text-center">
          <p className="text-[14px] text-zinc-400">Sign in to see your notifications.</p>
          <Link
            to="/signin"
            className="mt-4 inline-block rounded-full bg-red-600 px-6 py-2 text-[14px] font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      ) : notices.length === 0 ? (
        <p className="px-5 pt-12 text-center text-[14px] text-zinc-500">No notifications yet.</p>
      ) : (
        <ul className="px-5">
          {notices.map((notice) => {
            const handle = notice.from_handle || notice.from_user_id;
            return (
              <li key={notice.id} className="flex items-center gap-3 border-b border-zinc-800 py-3">
                <Link
                  to="/profile/$handle"
                  params={{ handle }}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  {notice.from_avatar ? (
                    <img
                      src={notice.from_avatar}
                      alt=""
                      className="size-11 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                      {(notice.from_name || handle || "?").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 text-[14px]">
                    <b className="font-medium text-white">
                      {notice.from_name || notice.from_handle || "Someone"}
                    </b>{" "}
                    <span className="text-zinc-300">{typeText(notice.type)}</span>
                    <span className="mt-0.5 block text-[12px] text-zinc-500">
                      {timeAgo(notice.created_at)}
                    </span>
                  </span>
                </Link>
                {notice.video_id && (
                  <Link
                    to="/"
                    search={{ v: notice.video_id }}
                    className="shrink-0 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-medium text-zinc-300"
                  >
                    View
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Screen>
  );
}
