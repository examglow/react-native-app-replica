import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [{ title: "Sign Up — AIVid" }],
  }),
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

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!auth.loading && auth.user) {
      if (auth.user.onboarded) {
        void navigate({ to: "/" });
      } else {
        void navigate({ to: "/onboarding" });
      }
    }
  }, [auth.loading, auth.user]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password || !confirm) {
      toast.error("Please fill in all fields.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    const result = auth.signUp(email.trim(), password, name.trim());
    setSubmitting(false);

    if (result.ok) {
      void navigate({ to: "/onboarding" });
    } else {
      toast.error(result.error);
    }
  }

  function handleGoogle() {
    toast.info("Google sign-in coming soon");
  }

  const inputClass =
    "w-full h-12 rounded-xl bg-zinc-900 border border-zinc-800 px-4 text-white text-[15px] outline-none focus:border-zinc-600 placeholder:text-zinc-500";

  return (
    <div className="min-h-screen bg-black flex flex-col" style={{ maxWidth: 430, margin: "0 auto" }}>
      {/* Logo */}
      <div className="flex flex-col items-center mt-16">
        <img
          src="/logo.png"
          alt="AIVid logo"
          className="rounded-2xl"
          style={{ width: 80, height: 80, objectFit: "cover" }}
        />
        <p className="text-white text-[24px] font-bold mt-3">AIVid</p>
        <p className="text-zinc-400 text-[14px] mt-1">Create your account</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="mt-8 px-6 space-y-4">
        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          autoComplete="name"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          autoComplete="email"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          autoComplete="new-password"
        />
        <input
          type="password"
          placeholder="Confirm Password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputClass}
          autoComplete="new-password"
        />

        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-red-600 text-[16px] font-semibold text-white mt-6 disabled:opacity-60"
        >
          {submitting ? "Creating account…" : "Sign Up"}
        </button>
      </form>

      {/* Divider */}
      <div className="mt-6 px-6 flex items-center gap-3">
        <div className="flex-1 h-px bg-zinc-800" />
        <span className="text-zinc-500 text-[13px]">or</span>
        <div className="flex-1 h-px bg-zinc-800" />
      </div>

      {/* Google */}
      <div className="mt-3 px-6">
        <button
          type="button"
          onClick={handleGoogle}
          className="h-12 w-full rounded-xl bg-zinc-900 border border-zinc-700 text-white text-[15px] font-medium flex items-center justify-center gap-3"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </div>

      {/* Sign in link */}
      <p className="mt-8 text-center text-zinc-400 text-[14px] pb-10">
        Already have an account?{" "}
        <Link to="/signin" className="text-red-500 font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
}
