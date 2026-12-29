import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, MessageCircle, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { PageHeader, Screen } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { isPushSupported, subscribeToPush } from "@/lib/push";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [{ title: "Inbox — Tiko" }],
  }),
  component: InboxPage,
});

type Notice = {
  id: string;
  type: string;
  from_name: string;
  from_handle: string;
  from_avatar: string;
  from_user_id: string;
  video_id?: string;
  comment_id?: string;
  text?: string;
  read: boolean;
  created_at: string;
};

type Thread = {
  peer_id: string;
  peer_name: string;
  peer_handle: string;
  peer_avatar: string;
  last_text: string;
  last_sender_id: string;
  last_at: string;
  unread_count: number;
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
  if (type === "reply") return "replied to your comment";
  if (type === "comment_like") return "liked your comment";
  return "interacted with your content";
}

function InboxPage() {
  const auth = useAuth();
  const { clearUnread, refreshUnread } = useStore();
  const [tab, setTab] = useState<"messages" | "activity">("messages");
  const [threads, setThreads] = useState<Thread[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [pushPerm, setPushPerm] = useState<NotificationPermission | "unsupported">("granted");

  useEffect(() => {
    if (isPushSupported()) {
      setPushPerm(Notification.permission);
    }
  }, []);

  const enablePush = async () => {
    const res = await subscribeToPush(true);
    setPushPerm(res.permission);
  };

  useEffect(() => {
    if (!auth.user) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([api.getThreads(), api.getNotifications()])
      .then(([tData, nData]) => {
        if (!active) return;
        const threadList = Array.isArray(tData) ? tData : [];
        const noticeList = Array.isArray(nData) ? nData : [];
        setThreads(threadList);
        setNotices(noticeList);
        // If no messages yet but user has activity, show activity tab first
        if (threadList.length === 0 && noticeList.length > 0) {
          setTab("activity");
        }
        clearUnread();
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [auth.user?.userId, clearUnread]);

  const handleClear = async () => {
    await api.clearNotifications();
    setNotices([]);
    refreshUnread();
  };

  const unreadMsgCount = threads.reduce((s, t) => s + (t.unread_count ?? 0), 0);

  return (
    <Screen nav>
      <PageHeader title="Inbox">
        {tab === "activity" && notices.length > 0 && (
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

      {pushPerm === "default" && (
        <div className="mx-5 mb-3 flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Bell className="size-4 shrink-0 text-red-500" />
            <p className="truncate text-[12px] text-zinc-200">
              Get alerts for comments, likes &amp; messages
            </p>
          </div>
          <button
            type="button"
            onClick={enablePush}
            className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-black"
          >
            Enable
          </button>
        </div>
      )}

      {/* Tabs: Messages | Activity */}
      <div className="flex border-b border-zinc-800 px-5">
        <button
          type="button"
          onClick={() => setTab("messages")}
          className={cn(
            "relative flex-1 pb-3 text-center text-[14px] font-semibold transition-colors",
            tab === "messages"
              ? "border-b-2 border-white text-white"
              : "border-b-2 border-transparent text-zinc-400",
          )}
        >
          Messages
          {unreadMsgCount > 0 && (
            <span className="ml-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
              {unreadMsgCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab("activity")}
          className={cn(
            "flex-1 pb-3 text-center text-[14px] font-semibold transition-colors",
            tab === "activity"
              ? "border-b-2 border-white text-white"
              : "border-b-2 border-transparent text-zinc-400",
          )}
        >
          Activity
        </button>
      </div>

      {loading ? (
        <div className="space-y-3 px-5 pt-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 border-b border-zinc-800 py-3">
              <div className="size-11 shrink-0 animate-pulse rounded-full bg-zinc-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-44 animate-pulse rounded bg-zinc-800" />
                <div className="h-3 w-28 animate-pulse rounded bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : tab === "messages" ? (
        threads.length === 0 ? (
          <div className="px-8 pt-16 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-zinc-900">
              <MessageCircle className="size-6 text-zinc-400" />
            </div>
            <p className="text-[15px] font-semibold text-white">No messages yet</p>
            <p className="mt-1 text-[13px] text-zinc-500">
              Visit someone's profile and tap Message to start a chat.
            </p>
          </div>
        ) : (
          <ul className="px-5">
            {threads.map((t) => {
              const handle = t.peer_handle || t.peer_id;
              return (
                <li key={t.peer_id} className="border-b border-zinc-800">
                  <Link
                    to="/messages/$userId"
                    params={{ userId: t.peer_id }}
                    className="flex items-center gap-3 py-3.5"
                  >
                    {t.peer_avatar ? (
                      <img
                        src={t.peer_avatar}
                        alt=""
                        className="size-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                        {(t.peer_name || handle || "?").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-semibold text-white">
                          {t.peer_name || `@${handle}`}
                        </span>
                        <span className="shrink-0 text-[11px] text-zinc-500">
                          {timeAgo(t.last_at)}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-0.5 truncate text-[13px]",
                          t.unread_count > 0 ? "font-medium text-white" : "text-zinc-400",
                        )}
                      >
                        {t.last_sender_id === auth.user?.userId ? "You: " : ""}
                        {t.last_text}
                      </p>
                    </div>
                    {t.unread_count > 0 && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                        {t.unread_count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )
      ) : notices.length === 0 ? (
        <p className="px-5 pt-16 text-center text-[14px] text-zinc-500">No activity yet.</p>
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
                    {notice.text ? (
                      <span className="mt-0.5 block truncate text-[12px] text-zinc-400">
                        "{notice.text}"
                      </span>
                    ) : null}
                    <span className="mt-0.5 block text-[11px] text-zinc-500">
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
