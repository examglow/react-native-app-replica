import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings and Privacy — AIVid" },
      { name: "description", content: "Manage your account, privacy and app settings." },
      { property: "og:title", content: "Settings and Privacy — AIVid" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

type Page = "settings" | "account" | "private";

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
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
    <header className="flex items-center justify-between px-4 pt-10 pb-4">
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
  onClick,
  danger = false,
}: {
  label: string;
  desc: string;
  onClick: () => void;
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
      <ChevronRight className="size-5 shrink-0 text-zinc-600" />
    </button>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="px-4 pt-6 pb-1 text-[13px] font-bold text-white">{children}</h2>;
}

function AccountSubPage({ onBack }: { onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
      <SubPageHeader title="Account" onBack={onBack} />
      <div className="px-4">
        <SettingsRow label="Change Password" desc="Update your login password" onClick={() => toast("Password change coming soon")} />
        <SettingsRow label="Add Passkey" desc="Sign in faster with biometric authentication" onClick={() => toast("Passkey setup coming soon")} />
        <SettingsRow
          label="Delete Account"
          desc="Permanently delete your account and data"
          danger
          onClick={() => toast("Account deletion is not available yet")}
        />
        <SettingsRow label="Deactivate Account" desc="Temporarily disable your account" onClick={() => toast("Deactivation coming soon")} />
      </div>
    </div>
  );
}

function PrivateAccountPage({ onBack }: { onBack: () => void }) {
  const [privateOn, setPrivateOn] = useState(false);
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black">
      <SubPageHeader title="Private Account" onBack={onBack} />
      <div className="px-4">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 py-4">
          <div className="min-w-0">
            <p className="text-[16px] font-bold text-white">Private Account</p>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">
              When your account is private, only people you approve can follow you and see your content.
            </p>
          </div>
          <Toggle on={privateOn} onToggle={() => setPrivateOn((v) => !v)} />
        </div>
        <p className="pt-4 text-[13px] text-zinc-500">Your existing followers will not be affected.</p>
      </div>
    </div>
  );
}

function SettingsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState<Page>("settings");

  if (page === "account") {
    return <AccountSubPage onBack={() => setPage("settings")} />;
  }
  if (page === "private") {
    return <PrivateAccountPage onBack={() => setPage("settings")} />;
  }

  return (
    <div className="min-h-screen bg-black pb-10">
      {/* Header */}
      <header className="flex items-center justify-between px-4 pt-10 pb-4">
        <button type="button" aria-label="Back" onClick={() => void navigate({ to: "/account" })}>
          <ArrowLeft className="size-6 text-white" />
        </button>
        <span className="text-[16px] font-semibold text-white">Settings and Privacy</span>
        <span className="size-6" />
      </header>

      {/* Mini profile row */}
      <button
        type="button"
        onClick={() => void navigate({ to: "/account" })}
        className="flex w-full items-center gap-3 border-b border-zinc-800 px-4 py-4 text-left"
      >
        <img src="https://i.pravatar.cc/40?img=25" alt="" className="size-10 rounded-full object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-white">Jordan Reyes</span>
          <span className="block truncate text-[12px] text-zinc-500">@jordanreyes</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-zinc-600" />
      </button>

      {/* Account */}
      <section>
        <SectionLabel>Account</SectionLabel>
        <div className="px-4">
          <SettingsRow
            label="Account"
            desc="Manage your account, security and privacy"
            onClick={() => setPage("account")}
          />
          <SettingsRow label="Private Account" desc="Control who can follow you and see your content" onClick={() => setPage("private")} />
          <SettingsRow label="Blocked Accounts" desc="See the accounts you have blocked" onClick={() => toast("No blocked accounts")} />
        </div>
      </section>

      {/* Content & Display */}
      <section>
        <SectionLabel>Content &amp; Display</SectionLabel>
        <div className="px-4">
          <SettingsRow label="Display" desc="Theme, text size and playback" onClick={() => toast("Display settings coming soon")} />
          <SettingsRow label="Accessibility" desc="Captions, contrast and reductions" onClick={() => toast("Accessibility settings coming soon")} />
        </div>
      </section>

      {/* Support */}
      <section>
        <SectionLabel>Support</SectionLabel>
        <div className="px-4">
          <SettingsRow label="Help Center" desc="FAQs and troubleshooting" onClick={() => toast("Opening Help Center...")} />
          <SettingsRow label="Terms and Policies" desc="Read our terms and privacy policy" onClick={() => toast("Opening Terms and Policies...")} />
        </div>
      </section>

      {/* Account Actions */}
      <section>
        <SectionLabel>Account Actions</SectionLabel>
        <div className="px-4">
          <SettingsRow label="Switch Account" desc="Use another AIVid account" onClick={() => toast("Switch account coming soon")} />
          <SettingsRow
            label="Log Out"
            desc="Sign out of this device"
            onClick={() => {
              toast("Logged out");
              void navigate({ to: "/" });
            }}
          />
        </div>
      </section>
    </div>
  );
}
