import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Accessibility,
  Activity,
  ArrowLeft,
  Ban,
  Bell,
  Check,
  ChevronRight,
  CircleHelp,
  Copy,
  EyeOff,
  FileText,
  Globe,
  HeartOff,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Plus,
  Repeat2,
  Search as SearchIcon,
  Send,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { HEADER_TOP_STYLE } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth, type AuthUser } from "@/lib/auth";
import { readPreferences, savePreferences, type AppPreferences } from "@/lib/preferences";
import { isPushSupported, subscribeToPush, unsubscribeFromPush } from "@/lib/push";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings and privacy — Tiko" },
      { name: "description", content: "Manage your Tiko account, privacy, interactions and app settings." },
    ],
  }),
  component: SettingsPage,
});

type Page =
  | "settings"
  | "account"
  | "password"
  | "activity"
  | "notifications"
  | "private"
  | "blocked"
  | "messages"
  | "comments"
  | "sharing"
  | "hidden-words"
  | "display"
  | "accessibility"
  | "language"
  | "help"
  | "terms"
  | "switch";

function Toggle({ on, onToggle, disabled }: { on: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50",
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

function SubPageHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header
      className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-900 bg-black/95 px-4 pb-3.5 backdrop-blur-sm"
      style={HEADER_TOP_STYLE}
    >
      <button type="button" aria-label="Back" onClick={onBack}>
        <ArrowLeft className="size-6 text-white" />
      </button>
      <span className="text-[16px] font-semibold text-white">{title}</span>
      <span className="size-6" />
    </header>
  );
}

function SettingsRow({
  icon: Icon,
  label,
  desc,
  right,
  onClick,
  danger = false,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  desc?: string;
  right?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3.5 py-3.5 text-left transition-colors active:bg-zinc-900/70"
    >
      {Icon && <Icon className={cn("size-[22px] shrink-0", danger ? "text-red-500" : "text-zinc-200")} />}
      <span className="min-w-0 flex-1 pr-2">
        <span className={cn("block text-[15px] font-normal", danger ? "text-red-500" : "text-white")}>
          {label}
        </span>
        {desc && <span className="mt-0.5 block text-[12px] text-zinc-500">{desc}</span>}
      </span>
      {right ?? <ChevronRight className="size-5 shrink-0 text-zinc-600" />}
    </button>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="px-4 pt-5 pb-1 text-[13px] font-semibold text-zinc-400">{children}</h2>;
}

// ── Shared prefs helper ──────────────────────────────────────────────────────
function useAppPrefs() {
  const auth = useAuth();
  const [prefs, setPrefs] = useState<AppPreferences>(() => readPreferences());
  const update = (patch: Partial<AppPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePreferences(next);
    if (auth.user) void auth.updateUser({ settings: next });
  };
  return { prefs, update };
}

// ── Change / Set Password ────────────────────────────────────────────────────
function PasswordSubPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth();
  const hasPassword = Boolean(auth.user?.hasPassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (next !== confirmPw) {
      toast.error("Passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await api.changePassword(current, next);
      await auth.refreshUser();
      toast(hasPassword ? "Password updated" : "Password saved");
      onBack();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title={hasPassword ? "Change password" : "Set password"} onBack={onBack} />
      <form onSubmit={submit} className="space-y-4 px-4 pt-6">
        {hasPassword && (
          <label className="block">
            <span className="mb-1 block text-[12px] text-zinc-400">Current password</span>
            <input
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className="h-12 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-[15px] text-white outline-none focus:border-zinc-600"
              autoComplete="current-password"
            />
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-[12px] text-zinc-400">New password</span>
          <input
            type="password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="At least 6 characters"
            className="h-12 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-[15px] text-white outline-none placeholder:text-zinc-600 focus:border-zinc-600"
            autoComplete="new-password"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] text-zinc-400">Confirm new password</span>
          <input
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            className="h-12 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-[15px] text-white outline-none focus:border-zinc-600"
            autoComplete="new-password"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Saving…" : hasPassword ? "Update Password" : "Set Password"}
        </button>
      </form>
    </div>
  );
}

// ── Account SubPage ──────────────────────────────────────────────────────────
function AccountSubPage({ onBack, onOpenPassword }: { onBack: () => void; onOpenPassword: () => void }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  const handlePasskey = async () => {
    if (typeof window === "undefined" || !("PublicKeyCredential" in window)) {
      toast.error("Passkeys are not supported on this device.");
      return;
    }
    try {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!available) {
        toast.error("No biometric authenticator found.");
        return;
      }
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userIdBytes = new TextEncoder().encode(auth.user?.userId || "tiko-user");
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "Tiko" },
          user: {
            id: userIdBytes,
            name: auth.user?.email || "user@tiko.app",
            displayName: auth.user?.name || "Tiko User",
          },
          pubKeyCredParams: [{ alg: -7, type: "public-key" }, { alg: -257, type: "public-key" }],
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "preferred" },
          timeout: 60000,
        },
      });
      if (cred) {
        await api.updateMe({ passkey_id: cred.id });
        await auth.refreshUser();
        toast("Passkey enabled");
      }
    } catch {
      toast.error("Passkey setup cancelled");
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      await api.deactivateAccount();
      auth.signOut();
      void navigate({ to: "/signup" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not deactivate account");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (deleteText.trim().toUpperCase() !== "DELETE") return;
    setBusy(true);
    try {
      const uid = auth.user?.userId;
      await api.deleteAccount();
      if (uid) auth.removeSavedAccount(uid);
      auth.signOut();
      void navigate({ to: "/signup" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Tiko Account" onBack={onBack} />
      <div className="divide-y divide-zinc-900 px-4">
        <div className="py-4">
          <p className="text-[12px] text-zinc-500">Email</p>
          <p className="mt-0.5 text-[15px] text-white">{auth.user?.email || "—"}</p>
        </div>
        <SettingsRow
          label={auth.user?.hasPassword ? "Change password" : "Set password"}
          desc={auth.user?.hasPassword ? "Update your login password" : "Add a password for email sign-in"}
          onClick={onOpenPassword}
        />
        <SettingsRow
          label={auth.user?.hasPasskey ? "Passkey enabled" : "Add passkey"}
          desc="Sign in faster with biometric authentication"
          right={auth.user?.hasPasskey ? <Check className="size-5 text-green-500" /> : undefined}
          onClick={handlePasskey}
        />
        <SettingsRow
          label="Deactivate account"
          desc="Temporarily hide your profile and posts"
          onClick={() => setShowDeactivateConfirm(true)}
        />
        <SettingsRow
          label="Delete account"
          desc="Permanently erase your account and all data"
          danger
          onClick={() => setShowDeleteConfirm(true)}
        />
      </div>

      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-6">
          <div className="w-full max-w-[360px] rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <h3 className="text-[17px] font-bold text-white">Deactivate account?</h3>
            <p className="mt-2 text-[13px] text-zinc-400">
              Your profile and videos will be hidden until you sign back in.
            </p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setShowDeactivateConfirm(false)} className="h-10 flex-1 rounded-xl bg-zinc-800 text-[14px] font-medium text-white">Cancel</button>
              <button type="button" disabled={busy} onClick={handleDeactivate} className="h-10 flex-1 rounded-xl bg-red-600 text-[14px] font-semibold text-white disabled:opacity-60">Deactivate</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-6">
          <div className="w-full max-w-[360px] rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <h3 className="text-[17px] font-bold text-red-500">Delete account permanently?</h3>
            <p className="mt-2 text-[13px] text-zinc-400">This erases your profile, posts, messages, and likes forever.</p>
            <input
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              className="mt-4 h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-[14px] text-white outline-none placeholder:text-zinc-600"
            />
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => { setShowDeleteConfirm(false); setDeleteText(""); }} className="h-10 flex-1 rounded-xl bg-zinc-800 text-[14px] font-medium text-white">Cancel</button>
              <button type="button" disabled={busy || deleteText.trim().toUpperCase() !== "DELETE"} onClick={handleDelete} className="h-10 flex-1 rounded-xl bg-red-600 text-[14px] font-semibold text-white disabled:opacity-40">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Your Activity SubPage ────────────────────────────────────────────────────
function ActivitySubPage({ onBack }: { onBack: () => void }) {
  const [stats, setStats] = useState<{
    videos_count: number;
    followers_count: number;
    following_count: number;
    total_likes: number;
    total_views: number;
  } | null>(null);

  useEffect(() => {
    api.getMe().then((u) => {
      if (u?.id) setStats(u);
    });
  }, []);

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Your activity" onBack={onBack} />
      <div className="px-4 pt-5">
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Posts shared", val: stats?.videos_count ?? 0 },
            { label: "Likes received", val: stats?.total_likes ?? 0 },
            { label: "Unique views", val: stats?.total_views ?? 0 },
            { label: "Followers", val: stats?.followers_count ?? 0 },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
              <p className="text-[24px] font-bold text-white">{s.val}</p>
              <p className="mt-0.5 text-[12px] text-zinc-400">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-2">
          <Link to="/watchlist" className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3.5 text-[14px] text-white">
            <span>Saved &amp; liked posts</span>
            <ChevronRight className="size-4 text-zinc-500" />
          </Link>
          <Link to="/account" search={{ tab: "drafts" }} className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3.5 text-[14px] text-white">
            <span>Saved drafts</span>
            <ChevronRight className="size-4 text-zinc-500" />
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Notifications Preferences SubPage ────────────────────────────────────────
function NotificationsSubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  const [pushOn, setPushOn] = useState(
    () => isPushSupported() && Notification.permission === "granted",
  );

  const togglePush = async () => {
    if (!isPushSupported()) {
      toast.error("Push notifications are not supported in this browser");
      return;
    }
    if (pushOn) {
      await unsubscribeFromPush();
      setPushOn(false);
    } else {
      const res = await subscribeToPush(true);
      setPushOn(res.ok);
      if (res.permission === "denied") {
        toast.error("Notifications are blocked in your browser/device settings");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Notifications" onBack={onBack} />
      <div className="divide-y divide-zinc-900 px-4">
        <div className="flex items-center justify-between py-4">
          <div className="pr-3">
            <p className="text-[15px] font-medium text-white">Push notifications</p>
            <p className="text-[12px] text-zinc-500">
              Receive alerts for likes, comments, replies, follows &amp; messages even when Tiko is closed
            </p>
          </div>
          <Toggle on={pushOn} onToggle={togglePush} />
        </div>
        <div className="flex items-center justify-between py-4">
          <div><p className="text-[15px] text-white">Likes</p><p className="text-[12px] text-zinc-500">When someone likes your post or comment</p></div>
          <Toggle on={prefs.notifLikes} onToggle={() => update({ notifLikes: !prefs.notifLikes })} />
        </div>
        <div className="flex items-center justify-between py-4">
          <div><p className="text-[15px] text-white">Comments &amp; replies</p><p className="text-[12px] text-zinc-500">When someone comments or replies to you</p></div>
          <Toggle on={prefs.notifComments} onToggle={() => update({ notifComments: !prefs.notifComments })} />
        </div>
        <div className="flex items-center justify-between py-4">
          <div><p className="text-[15px] text-white">New followers</p><p className="text-[12px] text-zinc-500">When someone follows you</p></div>
          <Toggle on={prefs.notifFollows} onToggle={() => update({ notifFollows: !prefs.notifFollows })} />
        </div>
        <div className="flex items-center justify-between py-4">
          <div><p className="text-[15px] text-white">Direct messages</p><p className="text-[12px] text-zinc-500">Unread badges &amp; alerts for incoming chats</p></div>
          <Toggle on={prefs.notifMessages} onToggle={() => update({ notifMessages: !prefs.notifMessages })} />
        </div>
      </div>
    </div>
  );
}

// ── Private Account SubPage ──────────────────────────────────────────────────
function PrivateAccountPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth();
  const [privateOn, setPrivateOn] = useState(Boolean(auth.user?.isPrivate));
  const [saving, setSaving] = useState(false);

  const handleToggle = async () => {
    const next = !privateOn;
    setPrivateOn(next);
    setSaving(true);
    const res = await auth.updateUser({ isPrivate: next });
    setSaving(false);
    if (!res.ok) {
      setPrivateOn(!next);
      toast.error(res.error || "Could not update privacy setting");
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Profile privacy" onBack={onBack} />
      <div className="px-4">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 py-4">
          <div className="min-w-0">
            <p className="text-[16px] font-bold text-white">Private account</p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">
              When private, only your followers can see your posts in the feed.
            </p>
          </div>
          <Toggle on={privateOn} onToggle={handleToggle} disabled={saving} />
        </div>
      </div>
    </div>
  );
}

// ── Blocked Accounts SubPage ─────────────────────────────────────────────────
type BlockedUser = { id: string; name: string; handle: string; avatar: string };

function BlockedAccountsPage({ onBack }: { onBack: () => void }) {
  const [blocks, setBlocks] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getBlocks().then((data: BlockedUser[]) => {
      setBlocks(Array.isArray(data) ? data : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const unblock = async (id: string) => {
    const res = await api.toggleBlock(id, "unblock");
    if (res?.blocked === false) setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Blocked" onBack={onBack} />
      <div className="px-4 pt-2">
        {loading ? (
          <p className="py-12 text-center text-[14px] text-zinc-500">Loading…</p>
        ) : blocks.length === 0 ? (
          <p className="py-12 text-center text-[14px] text-zinc-500">No blocked accounts.</p>
        ) : (
          blocks.map((u) => (
            <div key={u.id} className="flex items-center gap-3 border-b border-zinc-800 py-3">
              {u.avatar ? (
                <img src={u.avatar} alt="" className="size-10 rounded-full object-cover" />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                  {(u.name || u.handle || "?").charAt(0).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-white">{u.name || u.handle}</p>
                <p className="truncate text-[12px] text-zinc-500">@{u.handle}</p>
              </div>
              <button type="button" onClick={() => unblock(u.id)} className="rounded-full border border-zinc-700 px-3.5 py-1.5 text-[12px] font-medium text-white">
                Unblock
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── Messages & Replies SubPage ───────────────────────────────────────────────
function MessagesPrefsSubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Messages and replies" onBack={onBack} />
      <div className="px-4 pt-3">
        <p className="mb-2 text-[13px] font-semibold text-zinc-400">Who can message you</p>
        {(
          [
            ["everyone", "Everyone"],
            ["following", "People you follow"],
            ["off", "No one"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => update({ allowMessagesFrom: val })}
            className="flex w-full items-center justify-between border-b border-zinc-900 py-4 text-left text-[15px] text-white"
          >
            <span>{label}</span>
            {prefs.allowMessagesFrom === val && <Check className="size-5 text-red-500" />}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Comments & Sharing SubPages ──────────────────────────────────────────────
function CommentsPrefsSubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Comments" onBack={onBack} />
      <div className="px-4">
        <div className="flex items-center justify-between border-b border-zinc-900 py-4">
          <div className="pr-3">
            <p className="text-[15px] text-white">Allow comments by default</p>
            <p className="text-[12px] text-zinc-500">New posts will allow comments automatically</p>
          </div>
          <Toggle on={prefs.allowCommentsDefault} onToggle={() => update({ allowCommentsDefault: !prefs.allowCommentsDefault })} />
        </div>
      </div>
    </div>
  );
}

function SharingPrefsSubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Sharing and reuse" onBack={onBack} />
      <div className="px-4">
        <div className="flex items-center justify-between border-b border-zinc-900 py-4">
          <div className="pr-3">
            <p className="text-[15px] text-white">Allow content reuse</p>
            <p className="text-[12px] text-zinc-500">Let others share, duet, or remix your posts</p>
          </div>
          <Toggle on={prefs.allowReuseDefault} onToggle={() => update({ allowReuseDefault: !prefs.allowReuseDefault })} />
        </div>
      </div>
    </div>
  );
}

// ── Hidden Words SubPage ─────────────────────────────────────────────────────
function HiddenWordsSubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  const [word, setWord] = useState("");
  const words = prefs.hiddenWords ?? [];

  const addWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = word.trim().toLowerCase();
    if (!clean || words.includes(clean)) return;
    update({ hiddenWords: [...words, clean] });
    setWord("");
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Hidden Words" onBack={onBack} />
      <div className="px-4 pt-4">
        <p className="text-[13px] text-zinc-400">
          Add words or phrases you want filtered out from comments on your posts.
        </p>
        <form onSubmit={addWord} className="mt-4 flex gap-2">
          <input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="Add a word or phrase…"
            className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-[14px] text-white outline-none placeholder:text-zinc-600"
          />
          <button type="submit" className="rounded-xl bg-red-600 px-4 text-[14px] font-semibold text-white">Add</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {words.length === 0 ? (
            <p className="text-[13px] text-zinc-600">No hidden words added.</p>
          ) : (
            words.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => update({ hiddenWords: words.filter((x) => x !== w) })}
                className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1.5 text-[13px] text-white"
              >
                {w}
                <X className="size-3 text-zinc-400" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ── Display / Switch Appearance SubPage ──────────────────────────────────────
function DisplaySubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Switch appearance" onBack={onBack} />
      <div className="space-y-6 px-4 pt-5 pb-12">
        <div>
          <p className="mb-2 text-[13px] font-semibold text-zinc-300">Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {([["oled", "OLED Black"], ["charcoal", "Charcoal"], ["system", "System"]] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => update({ theme: val })}
                className={cn(
                  "rounded-xl border py-2.5 text-[13px] font-medium",
                  prefs.theme === val ? "border-red-500 bg-red-600/20 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-400",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-zinc-300">Text size</p>
          <div className="grid grid-cols-3 gap-2">
            {([["small", "Small"], ["default", "Default"], ["large", "Large"]] as const).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => update({ textSize: val })}
                className={cn(
                  "rounded-xl border py-2.5 text-[13px] font-medium",
                  prefs.textSize === val ? "border-red-500 bg-red-600/20 text-white" : "border-zinc-800 bg-zinc-900 text-zinc-400",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-zinc-900">
          <div className="flex items-center justify-between py-4">
            <div className="pr-3"><p className="text-[15px] text-white">Autoplay videos</p><p className="text-[12px] text-zinc-500">Automatically play feed videos</p></div>
            <Toggle on={prefs.autoplay} onToggle={() => update({ autoplay: !prefs.autoplay })} />
          </div>
          <div className="flex items-center justify-between py-4">
            <div className="pr-3"><p className="text-[15px] text-white">Data saver</p><p className="text-[12px] text-zinc-500">Reduce background preloading</p></div>
            <Toggle on={prefs.dataSaver} onToggle={() => update({ dataSaver: !prefs.dataSaver })} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Accessibility SubPage ────────────────────────────────────────────────────
function AccessibilitySubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Accessibility" onBack={onBack} />
      <div className="divide-y divide-zinc-900 px-4">
        <div className="flex items-center justify-between py-4">
          <div className="pr-3"><p className="text-[15px] text-white">Show captions</p><p className="text-[12px] text-zinc-500">Display captions &amp; hashtags on feed</p></div>
          <Toggle on={prefs.showDescriptions} onToggle={() => update({ showDescriptions: !prefs.showDescriptions })} />
        </div>
        <div className="flex items-center justify-between py-4">
          <div className="pr-3"><p className="text-[15px] text-white">High contrast</p><p className="text-[12px] text-zinc-500">Increase visual contrast</p></div>
          <Toggle on={prefs.highContrast} onToggle={() => update({ highContrast: !prefs.highContrast })} />
        </div>
        <div className="flex items-center justify-between py-4">
          <div className="pr-3"><p className="text-[15px] text-white">Reduced motion</p><p className="text-[12px] text-zinc-500">Minimize slide animations</p></div>
          <Toggle on={prefs.reducedMotion} onToggle={() => update({ reducedMotion: !prefs.reducedMotion })} />
        </div>
      </div>
    </div>
  );
}

// ── Language SubPage ─────────────────────────────────────────────────────────
const LANGUAGES = ["English", "French", "Spanish", "Portuguese", "Arabic", "German", "Hindi", "Japanese"];
function LanguageSubPage({ onBack }: { onBack: () => void }) {
  const { prefs, update } = useAppPrefs();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Language" onBack={onBack} />
      <div className="px-4">
        {LANGUAGES.map((lang) => (
          <button
            key={lang}
            type="button"
            onClick={() => update({ language: lang })}
            className="flex w-full items-center justify-between border-b border-zinc-900 py-4 text-left text-[15px] text-white"
          >
            <span>{lang}</span>
            {prefs.language === lang && <Check className="size-5 text-red-500" />}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Help Center SubPage ──────────────────────────────────────────────────────
const FAQS = [
  { q: "How does Your algorithm work?", a: "Tiko learns from what you watch, finish, like, save, or skip. Tap the preferences icon on the top left of Home anytime to add topics you want to see more or less of." },
  { q: "How do I save a post as a draft?", a: "On the Post screen, tap Drafts instead of Post. Your drafts appear under the Drafts tab on your profile so you can finish them later." },
  { q: "How do I message someone?", a: "Open their profile and tap Message beside the Follow button. All chats live in your Inbox under Messages." },
  { q: "How are views counted?", a: "Each account counts as 1 unique view per video." },
];

function HelpCenterPage({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState("");
  const filtered = FAQS.filter((f) => f.q.toLowerCase().includes(search.toLowerCase()) || f.a.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black pb-12">
      <SubPageHeader title="Help Center" onBack={onBack} />
      <div className="px-4 pt-4">
        <label className="mb-5 flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5">
          <SearchIcon className="size-4 text-zinc-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search help articles..." className="flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-zinc-500" />
        </label>
        <div className="divide-y divide-zinc-800 rounded-2xl bg-zinc-950 px-4">
          {filtered.map((item) => (
            <details key={item.q} className="py-3.5">
              <summary className="cursor-pointer list-none text-[14px] font-medium text-white">{item.q}</summary>
              <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">{item.a}</p>
            </details>
          ))}
        </div>
        <button
          type="button"
          onClick={async () => {
            try { await navigator.clipboard.writeText("support@tiko.app"); toast("Copied support@tiko.app"); } catch { /* ignore */ }
          }}
          className="mt-5 flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3.5 text-left"
        >
          <div><p className="text-[14px] font-medium text-white">Contact Support</p><p className="text-[12px] text-zinc-500">support@tiko.app</p></div>
          <Copy className="size-4 text-zinc-400" />
        </button>
      </div>
    </div>
  );
}

// ── Terms & Policies SubPage ─────────────────────────────────────────────────
function TermsSubPage({ onBack }: { onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Terms and policies" onBack={onBack} />
      <div className="divide-y divide-zinc-900 px-4">
        <Link to="/terms" className="flex items-center justify-between py-4">
          <span><span className="block text-[15px] text-white">Terms of Service</span><span className="block text-[12px] text-zinc-500">Rules and guidelines for Tiko</span></span>
          <ChevronRight className="size-5 text-zinc-600" />
        </Link>
        <Link to="/privacy" className="flex items-center justify-between py-4">
          <span><span className="block text-[15px] text-white">Privacy Policy</span><span className="block text-[12px] text-zinc-500">How your data is protected</span></span>
          <ChevronRight className="size-5 text-zinc-600" />
        </Link>
      </div>
    </div>
  );
}

// ── Switch Account SubPage (NO toast notification when switching!) ───────────
function SwitchAccountPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<AuthUser[]>([]);

  useEffect(() => {
    setAccounts(auth.getSavedAccounts());
  }, [auth]);

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Switch account" onBack={onBack} />
      <div className="px-4 pt-2">
        {accounts.map((acc) => {
          const isCurrent = acc.userId === auth.user?.userId;
          return (
            <div key={acc.userId} className="flex items-center gap-3 border-b border-zinc-900 py-3.5">
              <button
                type="button"
                onClick={() => {
                  auth.switchAccount(acc.userId);
                  void navigate({ to: "/" });
                }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                {acc.avatar ? (
                  <img src={acc.avatar} alt="" className="size-10 rounded-full object-cover" />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-white">
                    {(acc.name || acc.handle || "?").charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-white">{acc.name || acc.handle}</p>
                  <p className="truncate text-[12px] text-zinc-500">@{acc.handle}</p>
                </div>
              </button>
              {isCurrent ? (
                <Check className="size-5 shrink-0 text-red-500" />
              ) : (
                <button
                  type="button"
                  aria-label={`Remove ${acc.handle}`}
                  onClick={() => {
                    auth.removeSavedAccount(acc.userId);
                    setAccounts(auth.getSavedAccounts());
                  }}
                  className="p-2 text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => {
            auth.signOut();
            void navigate({ to: "/signin" });
          }}
          className="mt-4 flex w-full items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3.5 text-[15px] font-medium text-white"
        >
          <Plus className="size-5 text-red-500" />
          Add or sign into another account
        </button>
      </div>
    </div>
  );
}

// ── Main SettingsPage (Instagram-style clean groups + live search) ───────────
function SettingsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { prefs, update } = useAppPrefs();
  const [page, setPage] = useState<Page>("settings");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!auth.loading && !auth.user) void navigate({ to: "/signin" });
  }, [auth.loading, auth.user, navigate]);

  if (page === "account") return <AccountSubPage onBack={() => setPage("settings")} onOpenPassword={() => setPage("password")} />;
  if (page === "password") return <PasswordSubPage onBack={() => setPage("account")} />;
  if (page === "activity") return <ActivitySubPage onBack={() => setPage("settings")} />;
  if (page === "notifications") return <NotificationsSubPage onBack={() => setPage("settings")} />;
  if (page === "private") return <PrivateAccountPage onBack={() => setPage("settings")} />;
  if (page === "blocked") return <BlockedAccountsPage onBack={() => setPage("settings")} />;
  if (page === "messages") return <MessagesPrefsSubPage onBack={() => setPage("settings")} />;
  if (page === "comments") return <CommentsPrefsSubPage onBack={() => setPage("settings")} />;
  if (page === "sharing") return <SharingPrefsSubPage onBack={() => setPage("settings")} />;
  if (page === "hidden-words") return <HiddenWordsSubPage onBack={() => setPage("settings")} />;
  if (page === "display") return <DisplaySubPage onBack={() => setPage("settings")} />;
  if (page === "accessibility") return <AccessibilitySubPage onBack={() => setPage("settings")} />;
  if (page === "language") return <LanguageSubPage onBack={() => setPage("settings")} />;
  if (page === "help") return <HelpCenterPage onBack={() => setPage("settings")} />;
  if (page === "terms") return <TermsSubPage onBack={() => setPage("settings")} />;
  if (page === "switch") return <SwitchAccountPage onBack={() => setPage("settings")} />;

  const q = query.trim().toLowerCase();
  const matches = (label: string, desc = "") =>
    !q || label.toLowerCase().includes(q) || desc.toLowerCase().includes(q);

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-black pb-12">
      {/* Header */}
      <header className="flex items-center justify-between px-4 pb-3" style={HEADER_TOP_STYLE}>
        <button type="button" aria-label="Back" onClick={() => void navigate({ to: "/account" })}>
          <ArrowLeft className="size-6 text-white" />
        </button>
        <span className="text-[16px] font-semibold text-white">Settings and privacy</span>
        <span className="size-6" />
      </header>

      {/* Search bar */}
      <div className="px-4 pt-1 pb-2">
        <label className="flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5">
          <SearchIcon className="size-4 shrink-0 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-zinc-500"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="text-zinc-500">
              <X className="size-4" />
            </button>
          )}
        </label>
      </div>

      {/* Your account */}
      {matches("Tiko Account", "Password, security, personal details, passkey") && (
        <section>
          <SectionLabel>Your account</SectionLabel>
          <div className="px-4">
            <SettingsRow
              icon={User}
              label="Tiko Account"
              desc="Password, security, personal details, passkey"
              onClick={() => setPage("account")}
            />
          </div>
        </section>
      )}

      {/* How you use Tiko */}
      {(matches("Edit profile") || matches("Your activity") || matches("Notifications")) && (
        <section>
          <SectionLabel>How you use Tiko</SectionLabel>
          <div className="px-4">
            {matches("Edit profile") && (
              <SettingsRow
                icon={UserRound}
                label="Edit profile"
                onClick={() => void navigate({ to: "/account", search: { tab: "edit" } })}
              />
            )}
            {matches("Your activity") && (
              <SettingsRow icon={Activity} label="Your activity" onClick={() => setPage("activity")} />
            )}
            {matches("Notifications") && (
              <SettingsRow icon={Bell} label="Notifications" onClick={() => setPage("notifications")} />
            )}
          </div>
        </section>
      )}

      {/* Who can see your content */}
      {(matches("Profile privacy") || matches("Blocked")) && (
        <section>
          <SectionLabel>Who can see your content</SectionLabel>
          <div className="px-4">
            {matches("Profile privacy") && (
              <SettingsRow
                icon={Lock}
                label="Profile privacy"
                right={<span className="flex items-center gap-1 text-[13px] text-zinc-500">{auth.user?.isPrivate ? "Private" : "Public"}<ChevronRight className="size-5" /></span>}
                onClick={() => setPage("private")}
              />
            )}
            {matches("Blocked") && (
              <SettingsRow icon={Ban} label="Blocked" onClick={() => setPage("blocked")} />
            )}
          </div>
        </section>
      )}

      {/* How others can interact with you */}
      {(matches("Messages and replies") || matches("Comments") || matches("Sharing and reuse") || matches("Hidden Words")) && (
        <section>
          <SectionLabel>How others can interact with you</SectionLabel>
          <div className="px-4">
            {matches("Messages and replies") && (
              <SettingsRow icon={Send} label="Messages and replies" onClick={() => setPage("messages")} />
            )}
            {matches("Comments") && (
              <SettingsRow icon={MessageCircle} label="Comments" onClick={() => setPage("comments")} />
            )}
            {matches("Sharing and reuse") && (
              <SettingsRow icon={Repeat2} label="Sharing and reuse" onClick={() => setPage("sharing")} />
            )}
            {matches("Hidden Words") && (
              <SettingsRow icon={EyeOff} label="Hidden Words" onClick={() => setPage("hidden-words")} />
            )}
          </div>
        </section>
      )}

      {/* What you see */}
      {(matches("Content preferences", "Your algorithm") || matches("Like and share counts")) && (
        <section>
          <SectionLabel>What you see</SectionLabel>
          <div className="px-4">
            {matches("Content preferences", "Your algorithm") && (
              <SettingsRow
                icon={SlidersHorizontal}
                label="Content preferences"
                desc="Manage your algorithm and topics"
                onClick={() => void navigate({ to: "/", search: { algo: "1" } })}
              />
            )}
            {matches("Like and share counts") && (
              <SettingsRow
                icon={HeartOff}
                label="Hide like counts"
                right={
                  <Toggle
                    on={Boolean(prefs.hideLikeCounts)}
                    onToggle={() => update({ hideLikeCounts: !prefs.hideLikeCounts })}
                  />
                }
                onClick={() => update({ hideLikeCounts: !prefs.hideLikeCounts })}
              />
            )}
          </div>
        </section>
      )}

      {/* Your app and media */}
      {(matches("Accessibility") || matches("Switch appearance", "Display theme") || matches("Language")) && (
        <section>
          <SectionLabel>Your app and media</SectionLabel>
          <div className="px-4">
            {matches("Accessibility") && (
              <SettingsRow icon={Accessibility} label="Accessibility" onClick={() => setPage("accessibility")} />
            )}
            {matches("Switch appearance", "Display theme") && (
              <SettingsRow icon={Sun} label="Switch appearance" onClick={() => setPage("display")} />
            )}
            {matches("Language") && (
              <SettingsRow
                icon={Globe}
                label="Language"
                right={<span className="flex items-center gap-1 text-[13px] text-zinc-500">{prefs.language || "English"}<ChevronRight className="size-5" /></span>}
                onClick={() => setPage("language")}
              />
            )}
          </div>
        </section>
      )}

      {/* Support & login */}
      <section>
        <SectionLabel>More info and support</SectionLabel>
        <div className="px-4">
          {matches("Help Center") && (
            <SettingsRow icon={CircleHelp} label="Help Center" onClick={() => setPage("help")} />
          )}
          {matches("Terms and policies") && (
            <SettingsRow icon={FileText} label="Terms and policies" onClick={() => setPage("terms")} />
          )}
          {matches("Switch account") && (
            <SettingsRow icon={Users} label="Switch account" onClick={() => setPage("switch")} />
          )}
          {matches("Messages inbox") && (
            <SettingsRow
              icon={MessageSquare}
              label="Messages"
              onClick={() => void navigate({ to: "/notifications" })}
            />
          )}
          {matches("Log out") && (
            <SettingsRow
              icon={LogOut}
              label="Log out"
              danger
              right={<span />}
              onClick={() => {
                auth.signOut();
                void navigate({ to: "/signup" });
              }}
            />
          )}
        </div>
      </section>
    </div>
  );
}
