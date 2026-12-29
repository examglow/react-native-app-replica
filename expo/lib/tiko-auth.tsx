import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { SESSION_KEY, tikoApi } from "./tiko-api";

const SAVED_ACCOUNTS_KEY = "tiko_saved_accounts";

export type TikoUser = {
  userId: string;
  name: string;
  handle: string;
  email: string;
  avatar: string;
  cover: string;
  bio: string;
  preferences?: string[];
  onboarded: boolean;
  isPrivate?: boolean;
  hasPassword?: boolean;
  settings?: Record<string, unknown>;
};

type AuthCtx = {
  user: TikoUser | null;
  savedAccounts: TikoUser[];
  loading: boolean;
  signUpWithEmail: (email: string) => Promise<{ ok: boolean; onboarded?: boolean; error?: string }>;
  signInWithEmail: (
    email: string,
    password?: string,
  ) => Promise<{ ok: boolean; onboarded?: boolean; error?: string; needsPassword?: boolean }>;
  signInWithOAuthSession: (
    encodedBase64: string,
  ) => Promise<{ ok: boolean; onboarded?: boolean; error?: string }>;
  switchAccount: (userId: string) => Promise<void>;
  removeSavedAccount: (userId: string) => Promise<void>;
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

function decodeBase64(input: string): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  const str = input.replace(/=+$/, "");
  let output = "";
  for (let bc = 0, bs = 0, idx = 0; idx < str.length; ) {
    const buffer = chars.indexOf(str.charAt(idx++));
    if (buffer === -1) continue;
    bs = bc % 4 ? bs * 64 + buffer : buffer;
    if (bc++ % 4) output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6)));
  }
  return output;
}

export function TikoAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<TikoUser | null>(null);
  const [savedAccounts, setSavedAccounts] = useState<TikoUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(SESSION_KEY),
      AsyncStorage.getItem(SAVED_ACCOUNTS_KEY),
    ])
      .then(([raw, savedRaw]) => {
        const current = raw ? (JSON.parse(raw) as TikoUser) : null;
        let list: TikoUser[] = savedRaw ? (JSON.parse(savedRaw) as TikoUser[]) : [];
        if (current && !list.some((a) => a.userId === current.userId)) {
          list = [current, ...list];
        }
        setUser(current);
        setSavedAccounts(list);
      })
      .finally(() => setLoading(false));
  }, []);

  async function persistSaved(list: TikoUser[]) {
    setSavedAccounts(list);
    await AsyncStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(list));
  }

  async function save(u: TikoUser) {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(u));
    setUser(u);
    const nextList = [u, ...savedAccounts.filter((a) => a.userId !== u.userId)];
    await persistSaved(nextList);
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
      return { ok: true, onboarded: Boolean(existing.user.onboarded) };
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
      preferences: [],
      onboarded: false,
    };
    const dbUser = (await tikoApi.upsertUser(draft)) as Partial<TikoUser> & { id?: string };
    const savedUser: TikoUser = {
      ...draft,
      userId: dbUser?.id || draft.userId,
      name: dbUser?.name || draft.name,
      handle: dbUser?.handle || draft.handle,
      avatar: dbUser?.avatar || "",
      cover: dbUser?.cover || "",
      bio: dbUser?.bio || "",
      preferences: Array.isArray(dbUser?.preferences) ? dbUser.preferences : [],
      onboarded: Boolean(dbUser?.onboarded),
    };
    await save(savedUser);
    return { ok: true, onboarded: savedUser.onboarded };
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
      return { ok: true, onboarded: Boolean(res.user.onboarded) };
    }
    return {
      ok: false,
      needsPassword: Boolean(res?.needsPassword),
      error: res?.error || "Could not sign in",
    };
  }

  async function signInWithOAuthSession(encodedBase64: string) {
    try {
      const decodedStr = decodeBase64(encodedBase64);
      const parsed = JSON.parse(decodedStr) as Partial<TikoUser> & { id?: string };
      const draft: TikoUser = {
        userId: parsed.userId || parsed.id || genId(),
        name: parsed.name || "Tiko User",
        handle: parsed.handle || genHandle(parsed.email || "user"),
        email: (parsed.email || "").toLowerCase(),
        avatar: parsed.avatar || "",
        cover: parsed.cover || "",
        bio: parsed.bio || "",
        preferences: [],
        onboarded: false,
      };
      const dbUser = (await tikoApi.upsertUser(draft)) as Partial<TikoUser> & { id?: string };
      const savedUser: TikoUser = {
        ...draft,
        userId: dbUser?.id || draft.userId,
        name: dbUser?.name || draft.name,
        handle: dbUser?.handle || draft.handle,
        avatar: dbUser?.avatar || draft.avatar,
        cover: dbUser?.cover || draft.cover,
        bio: dbUser?.bio || draft.bio,
        preferences: Array.isArray(dbUser?.preferences) ? dbUser.preferences : [],
        onboarded: Boolean(dbUser?.onboarded),
      };
      await save(savedUser);
      return { ok: true, onboarded: savedUser.onboarded };
    } catch {
      return { ok: false, error: "Could not complete Google sign-in." };
    }
  }

  async function switchAccount(userId: string) {
    const target = savedAccounts.find((a) => a.userId === userId);
    if (!target) return;
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(target));
    setUser(target);
  }

  async function removeSavedAccount(userId: string) {
    const next = savedAccounts.filter((a) => a.userId !== userId);
    await persistSaved(next);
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
      value={{
        user,
        savedAccounts,
        loading,
        signUpWithEmail,
        signInWithEmail,
        signInWithOAuthSession,
        switchAccount,
        removeSavedAccount,
        updateProfile,
        signOut,
      }}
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
