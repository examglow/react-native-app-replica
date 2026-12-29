import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Camera, ChevronLeft, ChevronRight, Image as ImageIcon, Send, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/messages/$userId")({
  head: () => ({
    meta: [{ title: "Chat — Tiko" }],
  }),
  component: ChatPage,
});

type Peer = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
};

type ChatMessage = {
  id: string;
  sender_id: string;
  recipient_id: string;
  text: string;
  read: boolean;
  created_at: string;
};

function fmtTime(ts: string) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function ChatPage() {
  const { userId: peerParam } = Route.useParams();
  const auth = useAuth();
  const { refreshUnread } = useStore();
  const navigate = useNavigate();

  const [peer, setPeer] = useState<Peer | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const loadChat = (showLoading = false) => {
    if (showLoading) setLoading(true);
    api
      .getMessages(peerParam)
      .then((res: { peer?: Peer | null; messages?: ChatMessage[] }) => {
        if (res?.peer) setPeer(res.peer);
        if (Array.isArray(res?.messages)) setMessages(res.messages);
        setLoading(false);
        refreshUnread();
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    if (!auth.user) return;
    loadChat(true);
    const timer = setInterval(() => loadChat(false), 4000);
    return () => clearInterval(timer);
  }, [peerParam, auth.user?.userId]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || sending || !auth.user) return;
    setSending(true);
    try {
      const targetId = peer?.id || peerParam;
      const msg = await api.sendMessage(targetId, clean);
      if (msg?.id) {
        setMessages((prev) => [...prev, msg]);
        setText("");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setSending(false);
    }
  };

  const displayName = peer?.name || peer?.handle || "Chat";
  const handle = peer?.handle || "";

  return (
    <div
      className="fixed inset-0 mx-auto flex max-w-[430px] flex-col bg-[#08080b]"
      style={{ height: "100dvh" }}
    >
      {/* Floating frosted header (inspired by modern IG DM) */}
      <header
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-3.5"
        style={{ paddingTop: "calc(0.65rem + env(safe-area-inset-top, 0px))" }}
      >
        <button
          type="button"
          aria-label="Back"
          onClick={() => void navigate({ to: "/notifications" })}
          className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-white/10 bg-zinc-900/70 text-white backdrop-blur-xl"
        >
          <ChevronLeft className="size-6" />
        </button>

        {/* Centered avatar overlapping rounded profile pill */}
        <Link
          to="/profile/$handle"
          params={{ handle: handle || peerParam }}
          className="pointer-events-auto flex flex-col items-center"
        >
          {peer?.avatar ? (
            <img
              src={peer.avatar}
              alt=""
              className="z-10 size-11 rounded-full border-2 border-black object-cover shadow-lg"
            />
          ) : (
            <span className="z-10 flex size-11 items-center justify-center rounded-full border-2 border-black bg-zinc-800 text-sm font-semibold text-white shadow-lg">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="-mt-2.5 flex flex-col items-center rounded-full border border-white/10 bg-zinc-900/80 px-4 pt-2.5 pb-1.5 backdrop-blur-xl">
            <span className="flex items-center gap-1 text-[13px] font-bold leading-none text-white">
              <span className="max-w-[150px] truncate">{handle ? `${handle}` : displayName}</span>
              <ChevronRight className="size-3.5 text-zinc-400" />
            </span>
            {displayName && handle && displayName.toLowerCase() !== handle.toLowerCase() && (
              <span className="mt-0.5 text-[10px] leading-none text-zinc-400">{displayName}</span>
            )}
          </div>
        </Link>

        <Link
          to="/profile/$handle"
          params={{ handle: handle || peerParam }}
          aria-label="View profile"
          className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-white/10 bg-zinc-900/70 text-white backdrop-blur-xl"
        >
          <UserRound className="size-5" />
        </Link>
      </header>

      {/* Messages area */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-4"
        style={{ paddingTop: "calc(6.4rem + env(safe-area-inset-top, 0px))" }}
      >
        {loading ? (
          <p className="py-16 text-center text-[13px] text-zinc-500">Loading messages…</p>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-center">
            {peer?.avatar ? (
              <img src={peer.avatar} alt="" className="mb-3 size-16 rounded-full object-cover" />
            ) : (
              <span className="mb-3 flex size-16 items-center justify-center rounded-full bg-zinc-800 text-xl font-semibold text-white">
                {displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <p className="text-[16px] font-semibold text-white">{displayName}</p>
            {handle && <p className="text-[12px] text-zinc-500">@{handle}</p>}
            <p className="mt-4 text-[13px] text-zinc-400">Say hi to start the conversation.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((m, i) => {
              const mine = m.sender_id === auth.user?.userId;
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const samePrev = prev?.sender_id === m.sender_id;
              const sameNext = next?.sender_id === m.sender_id;
              const showTime =
                !next ||
                !sameNext ||
                new Date(next.created_at).getTime() - new Date(m.created_at).getTime() > 5 * 60_000;

              return (
                <div
                  key={m.id}
                  className={cn(
                    "flex flex-col",
                    mine ? "items-end" : "items-start",
                    !samePrev && i > 0 && "pt-2.5",
                  )}
                >
                  <div className={cn("flex max-w-[82%] items-end gap-2", mine && "flex-row-reverse")}>
                    {!mine && (
                      <div className="w-6 shrink-0">
                        {!sameNext &&
                          (peer?.avatar ? (
                            <img src={peer.avatar} alt="" className="size-6 rounded-full object-cover" />
                          ) : (
                            <span className="flex size-6 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-semibold text-white">
                              {displayName.charAt(0).toUpperCase()}
                            </span>
                          ))}
                      </div>
                    )}
                    <div
                      className={cn(
                        "break-words px-3.5 py-2.5 text-[14.5px] leading-[1.35]",
                        mine
                          ? "bg-gradient-to-br from-[#9333ea] via-[#7c3aed] to-[#4f46e5] text-white"
                          : "bg-[#222227] text-zinc-100",
                        mine
                          ? cn(
                              "rounded-[22px]",
                              samePrev && "rounded-tr-[6px]",
                              sameNext && "rounded-br-[6px]",
                            )
                          : cn(
                              "rounded-[22px]",
                              samePrev && "rounded-tl-[6px]",
                              sameNext && "rounded-bl-[6px]",
                            ),
                      )}
                    >
                      {m.text}
                    </div>
                  </div>
                  {showTime && (
                    <span className={cn("mt-1 text-[10px] text-zinc-600", !mine && "pl-8")}>
                      {fmtTime(m.created_at)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom floating pill input bar */}
      <form
        onSubmit={send}
        className="shrink-0 bg-[#08080b] px-3 pt-2"
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="flex items-center gap-2 rounded-full bg-[#1a1a1f] p-1.5 pl-1.5 pr-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7c3aed] to-[#4f46e5] text-white">
            <Camera className="size-4" />
          </span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Message…"
            className="min-w-0 flex-1 bg-transparent px-1.5 text-[15px] text-white outline-none placeholder:text-zinc-500"
          />
          {text.trim() ? (
            <button
              type="submit"
              disabled={sending}
              aria-label="Send message"
              className="flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-[#6d28d9] px-3.5 text-[13px] font-semibold text-white transition-opacity disabled:opacity-50"
            >
              <Send className="size-3.5" />
              <span>Send</span>
            </button>
          ) : (
            <Link
              to="/post"
              aria-label="Open gallery"
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:text-white"
            >
              <ImageIcon className="size-5" />
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}
