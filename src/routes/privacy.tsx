import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy Policy — Tiko" }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-black text-white" style={{ maxWidth: 430, margin: "0 auto" }}>
      <header
        className="sticky top-0 flex items-center gap-3 border-b border-zinc-900 bg-black/95 px-4 pb-4 backdrop-blur-sm"
        style={{ paddingTop: "calc(2.75rem + env(safe-area-inset-top, 0px))" }}
      >
        <button
          type="button"
          onClick={() => window.history.back()}
          aria-label="Back"
          className="flex size-9 items-center justify-center rounded-full bg-zinc-900"
        >
          <ArrowLeft className="size-5 text-white" />
        </button>
        <h1 className="text-[18px] font-bold">Privacy Policy</h1>
      </header>
      <div className="px-5 py-6 space-y-6 text-[14px] leading-relaxed text-zinc-300 pb-16">
        <p className="text-zinc-500 text-[12px]">Last updated: December 2026</p>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">1. Information We Collect</h2>
          <p>When you sign up with Google, we receive your name, email address, and profile picture from Google. We store this information to create and maintain your Tiko account.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">2. How We Use Your Information</h2>
          <p>We use your information to provide and improve the Tiko service, personalise your content feed based on your preferences, and communicate important updates to you.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">3. Data Storage</h2>
          <p>Your account information is stored securely. Session data is stored locally on your device. We do not sell your personal data to third parties.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">4. Google Sign-In</h2>
          <p>We use Google OAuth 2.0 for authentication. By signing in with Google, you authorise Tiko to access your basic profile information. We do not access your Gmail, contacts, or other Google services.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">5. Cookies & Local Storage</h2>
          <p>We use browser local storage to maintain your session and preferences. No third-party tracking cookies are used.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">6. Your Rights</h2>
          <p>You can delete your account at any time from Settings → Account → Delete Account. This will remove all your data from our systems.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">7. Contact</h2>
          <p>For privacy questions, contact us at <span className="text-red-400">privacy@tiko.app</span></p>
        </section>
      </div>
    </div>
  );
}
