import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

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
  const s = Math.floor(diff / 1000);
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
    if (!auth.user) { setLoading(false); return; }
    api.getNotifications().then((data: Notice[]) => {
      setNotices(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, [auth.user]);

  return (
    <Screen nav>
      <PageHeader title="Notifications" />
      {loading ? (
        <div className="px-5 space-y-3 pt-2">
          {[1,2,3,4].map(i => (
            <div key={i} className="flex items-center gap-3 py-3 border-b border-zinc-800">
              <div className="size-11 rounded-full bg-zinc-800 animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-48 rounded bg-zinc-800 animate-pulse" />
                <div className="h-3 w-24 rounded bg-zinc-800 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : notices.length === 0 ? (
        <p className="px-5 pt-10 text-center text-[14px] text-zinc-500">No notifications yet.</p>
      ) : (
        <ul className="px-5">
          {notices.map(notice => (
            <li key={notice.id} className="flex items-center gap-3 py-3 border-b border-zinc-800">
              <Link to="/profile/$handle" params={{ handle: notice.from_handle || notice.from_user_id }}
                className="flex min-w-0 flex-1 items-center gap-3">
                <img
                  src={notice.from_avatar || `https://i.pravatar.cc/40?u=${notice.from_user_id}`}
                  alt="" className="size-11 rounded-full object-cover shrink-0" />
                <span className="min-w-0 text-[14px]">
                  <b className="font-medium text-white">{notice.from_name || notice.from_handle}</b>
                  {" "}<span className="text-zinc-300">{typeText(notice.type)}</span>
                  <span className="block text-[12px] text-zinc-500 mt-0.5">{timeAgo(notice.created_at)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  );
}
