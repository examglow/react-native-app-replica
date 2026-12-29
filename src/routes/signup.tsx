import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  validateSearch: (s: Record<string, unknown>) =>
    typeof s.error === "string" ? { error: s.error } : {},
  head: () => ({ meta: [{ title: "Sign Up — Tiko" }] }),
  component: SignupPage,
});

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function SignupPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { error: oauthError } = Route.useSearch();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (oauthError) toast.error("Google sign-in was cancelled or failed. Try again.");
  }, [oauthError]);

  useEffect(() => {
    if (!auth.loading && auth.user) {
      void navigate({ to: auth.user.onboarded ? "/" : "/onboarding" });
    }
  }, [auth.loading, auth.user, navigate]);

  async function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    // Check if account already exists on server first
    const existing = await auth.signIn(email.trim());
    if (existing.ok) {
      setSubmitting(false);
      void navigate({ to: existing.user.onboarded ? "/" : "/onboarding" });
      return;
    }
    if (existing.needsPassword) {
      setSubmitting(false);
      toast("Account exists — please sign in with your password.");
      void navigate({ to: "/signin" });
      return;
    }
    const result = await auth.signUp(email.trim(), "");
    setSubmitting(false);
    if (result.ok) {
      void navigate({ to: result.user.onboarded ? "/" : "/onboarding" });
    } else {
      toast.error(result.error);
    }
  }

  function handleGoogle() {
    window.location.href = "/api/auth/google";
  }

  return (
    <div className="flex min-h-screen flex-col bg-black" style={{ maxWidth: 430, margin: "0 auto" }}>
      <div className="mt-20 flex flex-col items-center px-6">
        <img src="/logo.png?v=2" alt="Tiko" className="rounded-2xl object-cover" style={{ width: 88, height: 88 }} />
        <h1 className="mt-4 text-[28px] font-bold tracking-tight text-white">Tiko</h1>
        <p className="mt-1 text-center text-[14px] text-zinc-400">AI-generated videos, made for you.</p>
      </div>

      <form onSubmit={handleEmailContinue} className="mt-10 space-y-3 px-6">
        <input
          type="email"
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 text-[15px] text-white outline-none placeholder:text-zinc-500 focus:border-zinc-600"
          autoComplete="email"
          inputMode="email"
        />
        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-white text-[15px] font-semibold text-black disabled:opacity-60"
        >
          {submitting ? "Continuing…" : "Continue with Email"}
        </button>
      </form>

      <div className="mt-5 flex items-center gap-3 px-6">
        <div className="h-px flex-1 bg-zinc-800" />
        <span className="text-[13px] text-zinc-500">or</span>
        <div className="h-px flex-1 bg-zinc-800" />
      </div>

      <div className="mt-4 px-6">
        <button
          type="button"
          onClick={handleGoogle}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-zinc-700 bg-zinc-900 text-[15px] font-medium text-white transition-colors hover:bg-zinc-800"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </div>

      <p className="mt-6 text-center text-[14px] text-zinc-400">
        Already have an account?{" "}
        <Link to="/signin" className="font-semibold text-white underline underline-offset-2">
          Sign in
        </Link>
      </p>

      <div className="flex-1" />

      <p className="px-8 pb-10 text-center text-[12px] leading-relaxed text-zinc-600">
        By continuing you agree to Tiko's{" "}
        <Link to="/terms" className="text-zinc-400 underline underline-offset-2">Terms of Service</Link>
        {" "}and{" "}
        <Link to="/privacy" className="text-zinc-400 underline underline-offset-2">Privacy Policy</Link>.
      </p>
    </div>
  );
}
