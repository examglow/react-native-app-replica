import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { SESSION_KEY, tikoApi } from "./tiko-api";

export type TikoUser = {
  userId: string;
  name: string;
  handle: string;
  email: string;
  avatar: string;
  cover: string;
  bio: string;
  onboarded: boolean;
  isPrivate?: boolean;
};

type AuthCtx = {
  user: TikoUser | null;
  loading: boolean;
  signUpWithEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithEmail: (email: string, password?: string) => Promise<{ ok: boolean; error?: string; needsPassword?: boolean }>;
  updateProfile: (fields: Partial<TikoUser>) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function genHandle(email: string) {
  return (email.split("@")[0] || "user").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 20);
}

export function TikoAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<TikoUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY)
      .then((raw) => {
        if (raw) setUser(JSON.parse(raw) as TikoUser);
      })
      .finally(() => setLoading(false));
  }, []);

  async function save(u: TikoUser) {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(u));
    setUser(u);
  }

  async function signUpWithEmail(email: string) {
    const clean = email.trim().toLowerCase();
    const existing = (await tikoApi.signIn(clean)) as {
      ok?: boolean;
      needsPassword?: boolean;
      user?: TikoUser;
    };
    if (existing?.ok && existing.user) {
      await save(existing.user);
      return { ok: true };
    }
    if (existing?.needsPassword) {
      return { ok: false, error: "Account exists. Please sign in with your password." };
    }

    const draft: TikoUser = {
      userId: genId(),
      name: clean.split("@")[0] || "Tiko User",
      handle: genHandle(clean),
      email: clean,
      avatar: "",
      cover: "",
      bio: "",
      onboarded: true,
    };
    const dbUser = (await tikoApi.upsertUser(draft)) as {
      id?: string;
      name?: string;
      handle?: string;
      avatar?: string;
      cover?: string;
      bio?: string;
    };
    await save({
      ...draft,
      userId: dbUser?.id || draft.userId,
      name: dbUser?.name || draft.name,
      handle: dbUser?.handle || draft.handle,
      avatar: dbUser?.avatar || "",
      cover: dbUser?.cover || "",
      bio: dbUser?.bio || "",
    });
    return { ok: true };
  }

  async function signInWithEmail(email: string, password?: string) {
    const res = (await tikoApi.signIn(email.trim().toLowerCase(), password)) as {
      ok?: boolean;
      needsPassword?: boolean;
      error?: string;
      user?: TikoUser;
    };
    if (res?.ok && res.user) {
      await save(res.user);
      return { ok: true };
    }
    return {
      ok: false,
      needsPassword: Boolean(res?.needsPassword),
      error: res?.error || "Could not sign in",
    };
  }

  async function updateProfile(fields: Partial<TikoUser>) {
    if (!user) return;
    const next = { ...user, ...fields };
    await tikoApi.updateMe(fields as Record<string, unknown>);
    await save(next);
  }

  async function signOut() {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  return (
    <Ctx.Provider
      value={{ user, loading, signUpWithEmail, signInWithEmail, updateProfile, signOut }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useTikoAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTikoAuth must be used inside TikoAuthProvider");
  return ctx;
}
