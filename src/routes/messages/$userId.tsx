import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Send } from "lucide-react";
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
    // Keep messages updated in near-real-time
    const timer = setInterval(() => loadChat(false), 5000);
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
      className="fixed inset-0 mx-auto flex max-w-[430px] flex-col bg-black"
      style={{ height: "100dvh" }}
    >
      {/* Header */}
      <header
        className="flex shrink-0 items-center gap-3 border-b border-zinc-800 bg-black/95 px-3 pb-3 backdrop-blur-sm"
        style={{ paddingTop: "calc(2rem + env(safe-area-inset-top, 0px))" }}
      >
        <button
          type="button"
          aria-label="Back"
          onClick={() => void navigate({ to: "/notifications" })}
          className="flex size-9 items-center justify-center rounded-full text-white hover:bg-zinc-900"
        >
          <ArrowLeft className="size-5" />
        </button>
        <Link
          to="/profile/$handle"
          params={{ handle: handle || peerParam }}
          className="flex min-w-0 flex-1 items-center gap-2.5"
        >
          {peer?.avatar ? (
            <img src={peer.avatar} alt="" className="size-9 rounded-full object-cover" />
          ) : (
            <span className="flex size-9 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-white">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-white leading-tight">
              {displayName}
            </p>
            {handle && <p className="truncate text-[11px] text-zinc-500">@{handle}</p>}
          </div>
        </Link>
      </header>

      {/* Messages */}
      <div
        ref={listRef}
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-4 py-4"
      >
        {loading ? (
          <p className="py-12 text-center text-[13px] text-zinc-500">Loading conversation…</p>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-[14px] text-zinc-400">No messages yet.</p>
            <p className="mt-1 text-[12px] text-zinc-600">Say hi to {displayName}!</p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === auth.user?.userId;
            return (
              <div
                key={m.id}
                className={cn("flex flex-col", mine ? "items-end" : "items-start")}
              >
                <div
                  className={cn(
                    "max-w-[78%] break-words rounded-2xl px-3.5 py-2 text-[14px] leading-snug",
                    mine
                      ? "rounded-br-sm bg-red-600 text-white"
                      : "rounded-bl-sm bg-zinc-800 text-zinc-100",
                  )}
                >
                  {m.text}
                </div>
                <span className="mt-0.5 px-1 text-[10px] text-zinc-600">
                  {fmtTime(m.created_at)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={send}
        className="flex shrink-0 items-center gap-2 border-t border-zinc-800 bg-black px-3 pt-2.5"
        style={{ paddingBottom: "calc(0.85rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message…"
          className="min-w-0 flex-1 rounded-full bg-zinc-900 px-4 py-2.5 text-[14px] text-white outline-none placeholder:text-zinc-500 focus:ring-1 focus:ring-zinc-700"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Send message"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white disabled:bg-zinc-800 disabled:text-zinc-500"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
