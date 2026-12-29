import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms of Service — Tiko" }] }),
  component: TermsPage,
});

function TermsPage() {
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
        <h1 className="text-[18px] font-bold">Terms of Service</h1>
      </header>
      <div className="px-5 py-6 space-y-6 text-[14px] leading-relaxed text-zinc-300 pb-16">
        <p className="text-zinc-500 text-[12px]">Last updated: December 2026</p>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">1. Acceptance of Terms</h2>
          <p>By accessing or using Tiko, you agree to be bound by these Terms of Service. If you do not agree, please do not use the app.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">2. Use of the Service</h2>
          <p>Tiko is a platform for discovering and sharing AI-generated video content. You must be at least 13 years old to use this service. You are responsible for any content you post.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">3. User Content</h2>
          <p>You retain ownership of content you upload. By uploading, you grant Tiko a non-exclusive, royalty-free licence to display and distribute your content on the platform.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">4. Prohibited Content</h2>
          <p>You may not post content that is illegal, harmful, threatening, abusive, defamatory, or infringes on intellectual property rights. We reserve the right to remove any content at our discretion.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">5. Account Termination</h2>
          <p>We reserve the right to suspend or terminate accounts that violate these terms without prior notice.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">6. Disclaimer</h2>
          <p>Tiko is provided "as is" without warranties of any kind. We are not liable for any damages arising from your use of the service.</p>
        </section>

        <section>
          <h2 className="text-white text-[16px] font-semibold mb-2">7. Contact</h2>
          <p>For questions about these terms, contact us at <span className="text-red-400">support@tiko.app</span></p>
        </section>
      </div>
    </div>
  );
}
