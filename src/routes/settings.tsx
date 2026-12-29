import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, ChevronRight, Copy, Loader2, LogOut, Plus, Search as SearchIcon, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { HEADER_TOP_STYLE } from "@/components/reelmark";
import { api } from "@/lib/api";
import { useAuth, type AuthUser } from "@/lib/auth";
import { readPreferences, savePreferences, type AppPreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings and Privacy — Tiko" },
      { name: "description", content: "Manage your Tiko account, privacy, display and app settings." },
      { property: "og:title", content: "Settings and Privacy — Tiko" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

type Page =
  | "settings"
  | "account"
  | "password"
  | "private"
  | "blocked"
  | "display"
  | "accessibility"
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
      className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-900 bg-black/95 px-4 pb-4 backdrop-blur-sm"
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
  label,
  desc,
  right,
  onClick,
  danger = false,
}: {
  label: string;
  desc: string;
  right?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between border-b border-zinc-800 py-4 text-left"
    >
      <span className="min-w-0 pr-3">
        <span className={cn("block text-[15px]", danger ? "text-red-500" : "text-white")}>{label}</span>
        <span className="block text-[12px] text-zinc-500">{desc}</span>
      </span>
      {right ?? <ChevronRight className="size-5 shrink-0 text-zinc-600" />}
    </button>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="px-4 pt-6 pb-1 text-[13px] font-bold text-white">{children}</h2>;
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
      toast(hasPassword ? "Password updated!" : "Password set!");
      onBack();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title={hasPassword ? "Change Password" : "Set Password"} onBack={onBack} />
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
function AccountSubPage({
  onBack,
  onOpenPassword,
}: {
  onBack: () => void;
  onOpenPassword: () => void;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState("");

  const handlePasskey = async () => {
    if (typeof window === "undefined" || !("PublicKeyCredential" in window)) {
      toast.error("Passkeys are not supported on this device/browser.");
      return;
    }
    try {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!available) {
        toast.error("No biometric/platform authenticator found on this device.");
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
        toast("Passkey enabled on this device!");
      }
    } catch {
      toast.error("Passkey setup was cancelled or unavailable.");
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      await api.deactivateAccount();
      auth.signOut();
      toast("Account deactivated. Sign back in anytime to reactivate.");
      void navigate({ to: "/signup" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not deactivate account");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (deleteText.trim().toUpperCase() !== "DELETE") {
      toast.error('Please type DELETE to confirm.');
      return;
    }
    setBusy(true);
    try {
      const uid = auth.user?.userId;
      await api.deleteAccount();
      if (uid) auth.removeSavedAccount(uid);
      auth.signOut();
      toast("Account permanently deleted.");
      void navigate({ to: "/signup" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Account" onBack={onBack} />
      <div className="px-4">
        <div className="border-b border-zinc-800 py-4">
          <p className="text-[12px] text-zinc-500">Email</p>
          <p className="mt-0.5 text-[15px] text-white">{auth.user?.email || "—"}</p>
        </div>

        <SettingsRow
          label={auth.user?.hasPassword ? "Change Password" : "Set Password"}
          desc={
            auth.user?.hasPassword
              ? "Update your login password"
              : "Add a password to protect your email login"
          }
          onClick={onOpenPassword}
        />
        <SettingsRow
          label={auth.user?.hasPasskey ? "Passkey Enabled" : "Add Passkey"}
          desc={
            auth.user?.hasPasskey
              ? "Biometric passkey registered on this account"
              : "Sign in faster with biometric authentication"
          }
          right={
            auth.user?.hasPasskey ? (
              <Check className="size-5 text-green-500" />
            ) : (
              <ChevronRight className="size-5 shrink-0 text-zinc-600" />
            )
          }
          onClick={handlePasskey}
        />
        <SettingsRow
          label="Deactivate Account"
          desc="Temporarily hide your profile and posts"
          onClick={() => setShowDeactivateConfirm(true)}
        />
        <SettingsRow
          label="Delete Account"
          desc="Permanently delete your account, posts and data"
          danger
          onClick={() => setShowDeleteConfirm(true)}
        />
      </div>

      {/* Deactivate confirm modal */}
      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-6">
          <div className="w-full max-w-[360px] rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <h3 className="text-[17px] font-bold text-white">Deactivate account?</h3>
            <p className="mt-2 text-[13px] text-zinc-400">
              Your profile and videos will be hidden from everyone. Sign back in anytime to restore your account.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeactivateConfirm(false)}
                className="h-10 flex-1 rounded-xl bg-zinc-800 text-[14px] font-medium text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleDeactivate}
                className="h-10 flex-1 rounded-xl bg-red-600 text-[14px] font-semibold text-white disabled:opacity-60"
              >
                {busy ? "Working…" : "Deactivate"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-6">
          <div className="w-full max-w-[360px] rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <h3 className="text-[17px] font-bold text-red-500">Delete account permanently?</h3>
            <p className="mt-2 text-[13px] text-zinc-400">
              This will permanently erase your profile, videos, comments, likes and followers. This cannot be undone.
            </p>
            <input
              value={deleteText}
              onChange={(e) => setDeleteText(e.target.value)}
              placeholder='Type "DELETE" to confirm'
              className="mt-4 h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-[14px] text-white outline-none placeholder:text-zinc-600"
            />
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => { setShowDeleteConfirm(false); setDeleteText(""); }}
                className="h-10 flex-1 rounded-xl bg-zinc-800 text-[14px] font-medium text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || deleteText.trim().toUpperCase() !== "DELETE"}
                onClick={handleDelete}
                className="h-10 flex-1 rounded-xl bg-red-600 text-[14px] font-semibold text-white disabled:opacity-40"
              >
                {busy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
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
    } else {
      toast(next ? "Account is now private" : "Account is now public");
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Private Account" onBack={onBack} />
      <div className="px-4">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 py-4">
          <div className="min-w-0">
            <p className="text-[16px] font-bold text-white">Private Account</p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">
              When your account is private, only your followers can see your posts in the feed.
            </p>
          </div>
          <Toggle on={privateOn} onToggle={handleToggle} disabled={saving} />
        </div>
        <p className="pt-4 text-[13px] text-zinc-500">
          Your existing followers will not be affected. This setting is saved to your account.
        </p>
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
    api
      .getBlocks()
      .then((data: BlockedUser[]) => {
        setBlocks(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const unblock = async (id: string, handle: string) => {
    const res = await api.toggleBlock(id, "unblock");
    if (res?.blocked === false) {
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      toast(`Unblocked @${handle}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Blocked Accounts" onBack={onBack} />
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
              <button
                type="button"
                onClick={() => unblock(u.id, u.handle)}
                className="rounded-full border border-zinc-700 px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Unblock
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ── Display SubPage ──────────────────────────────────────────────────────────
function DisplaySubPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth();
  const [prefs, setPrefs] = useState<AppPreferences>(() => readPreferences());

  const update = (patch: Partial<AppPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePreferences(next);
    if (auth.user) {
      void auth.updateUser({ settings: next });
    }
    toast("Display setting saved");
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Display & Playback" onBack={onBack} />
      <div className="space-y-6 px-4 pt-5 pb-12">
        <div>
          <p className="mb-2 text-[13px] font-semibold text-zinc-300">Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["oled", "OLED Black"],
                ["charcoal", "Charcoal"],
                ["system", "System"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => update({ theme: val })}
                className={cn(
                  "rounded-xl border py-2.5 text-[13px] font-medium",
                  prefs.theme === val
                    ? "border-red-500 bg-red-600/20 text-white"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-zinc-300">Text Size</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["small", "Small"],
                ["default", "Default"],
                ["large", "Large"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => update({ textSize: val })}
                className={cn(
                  "rounded-xl border py-2.5 text-[13px] font-medium",
                  prefs.textSize === val
                    ? "border-red-500 bg-red-600/20 text-white"
                    : "border-zinc-800 bg-zinc-900 text-zinc-400",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between border-b border-zinc-800 py-4">
            <div className="pr-3">
              <p className="text-[15px] text-white">Start Videos Muted</p>
              <p className="text-[12px] text-zinc-500">Keep sound off until you tap unmute</p>
            </div>
            <Toggle on={prefs.defaultMuted} onToggle={() => update({ defaultMuted: !prefs.defaultMuted })} />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-800 py-4">
            <div className="pr-3">
              <p className="text-[15px] text-white">Autoplay Videos</p>
              <p className="text-[12px] text-zinc-500">Automatically play videos when scrolling feed</p>
            </div>
            <Toggle on={prefs.autoplay} onToggle={() => update({ autoplay: !prefs.autoplay })} />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-800 py-4">
            <div className="pr-3">
              <p className="text-[15px] text-white">Data Saver</p>
              <p className="text-[12px] text-zinc-500">Reduce background preloading on mobile data</p>
            </div>
            <Toggle on={prefs.dataSaver} onToggle={() => update({ dataSaver: !prefs.dataSaver })} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Accessibility SubPage ────────────────────────────────────────────────────
function AccessibilitySubPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth();
  const [prefs, setPrefs] = useState<AppPreferences>(() => readPreferences());

  const update = (patch: Partial<AppPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePreferences(next);
    if (auth.user) {
      void auth.updateUser({ settings: next });
    }
    toast("Accessibility setting saved");
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Accessibility" onBack={onBack} />
      <div className="px-4">
        <div className="flex items-center justify-between border-b border-zinc-800 py-4">
          <div className="pr-3">
            <p className="text-[15px] text-white">Show Descriptions</p>
            <p className="text-[12px] text-zinc-500">Display full caption descriptions on feed videos</p>
          </div>
          <Toggle
            on={prefs.showDescriptions}
            onToggle={() => update({ showDescriptions: !prefs.showDescriptions })}
          />
        </div>
        <div className="flex items-center justify-between border-b border-zinc-800 py-4">
          <div className="pr-3">
            <p className="text-[15px] text-white">High Contrast</p>
            <p className="text-[12px] text-zinc-500">Increase visual contrast across the app</p>
          </div>
          <Toggle on={prefs.highContrast} onToggle={() => update({ highContrast: !prefs.highContrast })} />
        </div>
        <div className="flex items-center justify-between border-b border-zinc-800 py-4">
          <div className="pr-3">
            <p className="text-[15px] text-white">Reduced Motion</p>
            <p className="text-[12px] text-zinc-500">Minimize animations and slide transitions</p>
          </div>
          <Toggle on={prefs.reducedMotion} onToggle={() => update({ reducedMotion: !prefs.reducedMotion })} />
        </div>
      </div>
    </div>
  );
}

// ── Help Center SubPage ──────────────────────────────────────────────────────
const FAQS = [
  {
    q: "Why does a video start muted?",
    a: "Mobile browsers sometimes mute autoplay until you interact once. Tap the speaker icon or 'Tap for sound' pill to unmute all videos.",
  },
  {
    q: "How are views counted?",
    a: "Each account counts as 1 unique view per video. Rewatching your own video or scrolling back won't inflate the view count.",
  },
  {
    q: "How do I change the cover image on my post?",
    a: "When creating a video post, tap 'Edit cover' to drag the timeline scrubber to any frame or upload your own photo.",
  },
  {
    q: "Can other accounts see my videos?",
    a: "Yes! Unless you enable Private Account or set a post to Friends only, everyone on Tiko can discover and watch your posts.",
  },
];

function HelpCenterPage({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState("");
  const filtered = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase()),
  );

  const copySupport = async () => {
    try {
      await navigator.clipboard.writeText("support@tiko.app");
      toast("Copied support@tiko.app");
    } catch {
      toast("support@tiko.app");
    }
  };

  const clearCache = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("tiko_media_access_granted");
      toast("Local preferences cache refreshed");
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black pb-12">
      <SubPageHeader title="Help Center" onBack={onBack} />
      <div className="px-4 pt-4">
        <label className="mb-5 flex items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5">
          <SearchIcon className="size-4 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help articles..."
            className="flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-zinc-500"
          />
        </label>

        <h3 className="mb-2 text-[13px] font-bold text-zinc-300">Frequently Asked Questions</h3>
        <div className="divide-y divide-zinc-800 rounded-2xl bg-zinc-950 px-4">
          {filtered.map((item) => (
            <details key={item.q} className="group py-3.5">
              <summary className="cursor-pointer list-none text-[14px] font-medium text-white">
                {item.q}
              </summary>
              <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">{item.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-6 space-y-2">
          <button
            type="button"
            onClick={copySupport}
            className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3.5 text-left"
          >
            <div>
              <p className="text-[14px] font-medium text-white">Contact Support</p>
              <p className="text-[12px] text-zinc-500">support@tiko.app</p>
            </div>
            <Copy className="size-4 text-zinc-400" />
          </button>
          <button
            type="button"
            onClick={clearCache}
            className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3.5 text-left"
          >
            <div>
              <p className="text-[14px] font-medium text-white">Clear Local Cache</p>
              <p className="text-[12px] text-zinc-500">Resets media permission prompt cache</p>
            </div>
            <ChevronRight className="size-4 text-zinc-500" />
          </button>
        </div>

        <p className="mt-8 text-center text-[12px] text-zinc-600">Tiko Web App • Production Build</p>
      </div>
    </div>
  );
}

// ── Terms & Policies SubPage ─────────────────────────────────────────────────
function TermsSubPage({ onBack }: { onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Terms and Policies" onBack={onBack} />
      <div className="px-4">
        <Link to="/terms" className="flex items-center justify-between border-b border-zinc-800 py-4">
          <span>
            <span className="block text-[15px] text-white">Terms of Service</span>
            <span className="block text-[12px] text-zinc-500">Rules and guidelines for using Tiko</span>
          </span>
          <ChevronRight className="size-5 text-zinc-600" />
        </Link>
        <Link to="/privacy" className="flex items-center justify-between border-b border-zinc-800 py-4">
          <span>
            <span className="block text-[15px] text-white">Privacy Policy</span>
            <span className="block text-[12px] text-zinc-500">How your data is collected and protected</span>
          </span>
          <ChevronRight className="size-5 text-zinc-600" />
        </Link>
      </div>
    </div>
  );
}

// ── Switch Account SubPage ───────────────────────────────────────────────────
function SwitchAccountPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<AuthUser[]>([]);

  useEffect(() => {
    setAccounts(auth.getSavedAccounts());
  }, [auth]);

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-black">
      <SubPageHeader title="Switch Account" onBack={onBack} />
      <div className="px-4 pt-2">
        {accounts.map((acc) => {
          const isCurrent = acc.userId === auth.user?.userId;
          return (
            <div key={acc.userId} className="flex items-center gap-3 border-b border-zinc-800 py-3.5">
              <button
                type="button"
                onClick={() => {
                  auth.switchAccount(acc.userId);
                  toast(`Switched to @${acc.handle}`);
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

// ── Main SettingsPage ────────────────────────────────────────────────────────
function SettingsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState<Page>("settings");

  useEffect(() => {
    if (!auth.loading && !auth.user) {
      void navigate({ to: "/signin" });
    }
  }, [auth.loading, auth.user, navigate]);

  if (page === "account") {
    return (
      <AccountSubPage
        onBack={() => setPage("settings")}
        onOpenPassword={() => setPage("password")}
      />
    );
  }
  if (page === "password") return <PasswordSubPage onBack={() => setPage("account")} />;
  if (page === "private") return <PrivateAccountPage onBack={() => setPage("settings")} />;
  if (page === "blocked") return <BlockedAccountsPage onBack={() => setPage("settings")} />;
  if (page === "display") return <DisplaySubPage onBack={() => setPage("settings")} />;
  if (page === "accessibility") return <AccessibilitySubPage onBack={() => setPage("settings")} />;
  if (page === "help") return <HelpCenterPage onBack={() => setPage("settings")} />;
  if (page === "terms") return <TermsSubPage onBack={() => setPage("settings")} />;
  if (page === "switch") return <SwitchAccountPage onBack={() => setPage("settings")} />;

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-black pb-12">
      {/* Header */}
      <header className="flex items-center justify-between px-4 pb-4" style={HEADER_TOP_STYLE}>
        <button type="button" aria-label="Back" onClick={() => void navigate({ to: "/account" })}>
          <ArrowLeft className="size-6 text-white" />
        </button>
        <span className="text-[16px] font-semibold text-white">Settings and Privacy</span>
        <span className="size-6" />
      </header>

      {/* Real mini profile row */}
      <button
        type="button"
        onClick={() => void navigate({ to: "/account" })}
        className="flex w-full items-center gap-3 border-b border-zinc-800 px-4 py-4 text-left"
      >
        {auth.user?.avatar ? (
          <img src={auth.user.avatar} alt="" className="size-11 rounded-full object-cover" />
        ) : (
          <span className="flex size-11 items-center justify-center rounded-full bg-zinc-800 text-[15px] font-semibold text-white">
            {(auth.user?.name || auth.user?.handle || "?").charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-white">
            {auth.user?.name || "Your Account"}
          </span>
          <span className="block truncate text-[12px] text-zinc-500">
            @{auth.user?.handle || "user"}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-zinc-600" />
      </button>

      {/* Account */}
      <section>
        <SectionLabel>Account</SectionLabel>
        <div className="px-4">
          <SettingsRow
            label="Account"
            desc="Email, password, passkey, deactivate or delete"
            onClick={() => setPage("account")}
          />
          <SettingsRow
            label="Private Account"
            desc={auth.user?.isPrivate ? "Private — only followers see posts" : "Public — everyone can see posts"}
            onClick={() => setPage("private")}
          />
          <SettingsRow
            label="Blocked Accounts"
            desc="See and unblock accounts you have blocked"
            onClick={() => setPage("blocked")}
          />
        </div>
      </section>

      {/* Content & Display */}
      <section>
        <SectionLabel>Content &amp; Display</SectionLabel>
        <div className="px-4">
          <SettingsRow
            label="Display & Playback"
            desc="Theme, text size, default sound, autoplay"
            onClick={() => setPage("display")}
          />
          <SettingsRow
            label="Accessibility"
            desc="Descriptions, contrast and reduced motion"
            onClick={() => setPage("accessibility")}
          />
        </div>
      </section>

      {/* Support */}
      <section>
        <SectionLabel>Support</SectionLabel>
        <div className="px-4">
          <SettingsRow
            label="Help Center"
            desc="FAQs, troubleshooting and contact support"
            onClick={() => setPage("help")}
          />
          <SettingsRow
            label="Terms and Policies"
            desc="Read our terms of service and privacy policy"
            onClick={() => setPage("terms")}
          />
        </div>
      </section>

      {/* Account Actions */}
      <section>
        <SectionLabel>Account Actions</SectionLabel>
        <div className="px-4">
          <SettingsRow
            label="Switch Account"
            desc="Use another Tiko account"
            onClick={() => setPage("switch")}
          />
          <SettingsRow
            label="Log Out"
            desc="Sign out of this device"
            danger
            right={<LogOut className="size-5 shrink-0 text-red-500" />}
            onClick={() => {
              auth.signOut();
              toast("Logged out");
              void navigate({ to: "/signup" });
            }}
          />
        </div>
      </section>
    </div>
  );
}
