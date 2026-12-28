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
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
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
  }, [auth.loading, auth.user]);

  function handleEmailContinue(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    const result = auth.signUp(email.trim(), "");
    setSubmitting(false);
    if (result.ok) {
      void navigate({ to: "/onboarding" });
    } else {
      // Email exists — sign them in instead
      auth.signIn(email.trim());
      void navigate({ to: auth.user?.onboarded ? "/" : "/onboarding" });
    }
  }

  function handleGoogle() {
    window.location.href = "/api/auth/google";
  }

  return (
    <div className="min-h-screen bg-black flex flex-col" style={{ maxWidth: 430, margin: "0 auto" }}>
      {/* Logo + name */}
      <div className="flex flex-col items-center mt-20 px-6">
        <img src="/logo.png" alt="Tiko" className="rounded-2xl object-cover" style={{ width: 88, height: 88 }} />
        <h1 className="text-white text-[28px] font-bold mt-4 tracking-tight">Tiko</h1>
        <p className="text-zinc-400 text-[14px] mt-1 text-center">AI-generated videos, made for you.</p>
      </div>

      {/* Email field */}
      <form onSubmit={handleEmailContinue} className="mt-10 px-6 space-y-3">
        <input
          type="email"
          placeholder="Your email address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full h-12 rounded-xl bg-zinc-900 border border-zinc-800 px-4 text-white text-[15px] outline-none focus:border-zinc-600 placeholder:text-zinc-500"
          autoComplete="email"
          inputMode="email"
        />
        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-white text-black text-[15px] font-semibold disabled:opacity-60"
        >
          {submitting ? "Continuing…" : "Continue with Email"}
        </button>
      </form>

      {/* Divider */}
      <div className="mt-5 px-6 flex items-center gap-3">
        <div className="flex-1 h-px bg-zinc-800" />
        <span className="text-zinc-500 text-[13px]">or</span>
        <div className="flex-1 h-px bg-zinc-800" />
      </div>

      {/* Google */}
      <div className="mt-4 px-6">
        <button
          type="button"
          onClick={handleGoogle}
          className="h-12 w-full rounded-xl bg-zinc-900 border border-zinc-700 text-white text-[15px] font-medium flex items-center justify-center gap-3 hover:bg-zinc-800 transition-colors"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </div>

      {/* Sign in link */}
      <p className="mt-6 text-center text-zinc-400 text-[14px]">
        Already have an account?{" "}
        <Link to="/signin" className="text-white font-semibold underline underline-offset-2">
          Sign in
        </Link>
      </p>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Terms */}
      <p className="pb-10 px-8 text-center text-zinc-600 text-[12px] leading-relaxed">
        By continuing you agree to Tiko's{" "}
        <a href="/terms" className="text-zinc-400 underline underline-offset-2">Terms of Service</a>
        {" "}and{" "}
        <a href="/privacy" className="text-zinc-400 underline underline-offset-2">Privacy Policy</a>.
      </p>
    </div>
  );
}
