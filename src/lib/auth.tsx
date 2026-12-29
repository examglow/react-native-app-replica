import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { applyPreferences, DEFAULT_PREFERENCES, readPreferences, savePreferences, type AppPreferences } from "./preferences";
import { subscribeToPush } from "./push";

export type AuthUser = {
  userId: string;
  name: string;
  handle: string;
  email: string;
  avatar: string;
  cover: string;
  bio: string;
  preferences: string[];
  onboarded: boolean;
  fromGoogle?: boolean;
  isPrivate?: boolean;
  hasPassword?: boolean;
  hasPasskey?: boolean;
  settings?: Partial<AppPreferences>;
};

type SignResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string; needsPassword?: boolean };

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  signUp: (email: string, name: string) => Promise<SignResult>;
  signIn: (email: string, password?: string) => Promise<SignResult>;
  signOut: () => void;
  updateUser: (fields: Partial<AuthUser>) => Promise<{ ok: boolean; error?: string }>;
  setSession: (data: AuthUser) => void;
  getGoogleUser: (userId: string) => AuthUser | null;
  getSavedAccounts: () => AuthUser[];
  switchAccount: (userId: string) => void;
  removeSavedAccount: (userId: string) => void;
  refreshUser: () => Promise<void>;
};

const SESSION_KEY = "tiko_session";
const USERS_KEY = "tiko_users";

function readSession(): AuthUser | null {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(SESSION_KEY) : null;
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function readUsers(): AuthUser[] {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(USERS_KEY) : null;
    return raw ? (JSON.parse(raw) as AuthUser[]) : [];
  } catch {
    return [];
  }
}

function saveSession(user: AuthUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function saveUsers(users: AuthUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function upsertLocalAccount(user: AuthUser) {
  const users = readUsers();
  const idx = users.findIndex((u) => u.userId === user.userId || u.email.toLowerCase() === user.email.toLowerCase());
  if (idx === -1) saveUsers([...users, user]);
  else {
    users[idx] = { ...users[idx], ...user };
    saveUsers(users);
  }
}

function generateHandle(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user";
}

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentPrefs = readPreferences();
    applyPreferences(currentPrefs);
    const s = readSession();
    setUser(s);
    setLoading(false);

    if (s?.userId) {
      // Silently register/sync Web Push subscription if notification permission was already granted
      void subscribeToPush(false);
      // Keep server synced & refresh profile flags
      fetch("/api/users/me", { headers: { "x-user-id": s.userId } })
        .then((r) => (r.ok ? r.json() : null))
        .then((dbUser) => {
          if (dbUser && dbUser.id && !dbUser.error) {
            const merged: AuthUser = {
              ...s,
              userId: dbUser.id,
              name: dbUser.name ?? s.name,
              handle: dbUser.handle ?? s.handle,
              email: dbUser.email ?? s.email,
              avatar: dbUser.avatar ?? s.avatar,
              cover: dbUser.cover ?? s.cover,
              bio: dbUser.bio ?? s.bio,
              preferences: dbUser.preferences ?? s.preferences,
              onboarded: Boolean(dbUser.onboarded ?? s.onboarded),
              fromGoogle: Boolean(dbUser.from_google ?? s.fromGoogle),
              isPrivate: Boolean(dbUser.is_private),
              hasPassword: Boolean(dbUser.has_password),
              hasPasskey: Boolean(dbUser.has_passkey),
              settings: dbUser.settings || s.settings || {},
            };
            saveSession(merged);
            upsertLocalAccount(merged);
            setUser(merged);
            if (dbUser.settings && typeof dbUser.settings === "object") {
              savePreferences({ ...DEFAULT_PREFERENCES, ...readPreferences(), ...dbUser.settings });
            }
          } else if (dbUser?.error === "Not found") {
            // Re-sync local session to DB so posts/views/profile work
            fetch("/api/users/upsert", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(s),
            }).catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, []);

  async function refreshUser(): Promise<void> {
    const s = readSession();
    if (!s?.userId) return;
    const res = await fetch("/api/users/me", { headers: { "x-user-id": s.userId } }).catch(() => null);
    if (!res?.ok) return;
    const dbUser = await res.json().catch(() => null);
    if (dbUser?.id) {
      const merged: AuthUser = {
        ...s,
        userId: dbUser.id,
        name: dbUser.name ?? s.name,
        handle: dbUser.handle ?? s.handle,
        email: dbUser.email ?? s.email,
        avatar: dbUser.avatar ?? s.avatar,
        cover: dbUser.cover ?? s.cover,
        bio: dbUser.bio ?? s.bio,
        preferences: dbUser.preferences ?? s.preferences,
        onboarded: Boolean(dbUser.onboarded ?? s.onboarded),
        isPrivate: Boolean(dbUser.is_private),
        hasPassword: Boolean(dbUser.has_password),
        hasPasskey: Boolean(dbUser.has_passkey),
        settings: dbUser.settings || {},
      };
      saveSession(merged);
      upsertLocalAccount(merged);
      setUser(merged);
    }
  }

  async function signUp(email: string, name: string): Promise<SignResult> {
    const cleanEmail = email.trim().toLowerCase();
    const fallbackName = cleanEmail.split("@")[0] || "user";
    const draft: AuthUser = {
      userId: generateId(),
      name: name || fallbackName,
      handle: generateHandle(name || fallbackName),
      email: cleanEmail,
      avatar: "",
      cover: "",
      bio: "",
      preferences: [],
      onboarded: false,
    };

    try {
      const res = await fetch("/api/users/upsert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const dbUser = await res.json().catch(() => null);
      if (dbUser?.id) {
        const session: AuthUser = {
          userId: dbUser.id,
          name: dbUser.name ?? draft.name,
          handle: dbUser.handle ?? draft.handle,
          email: dbUser.email ?? cleanEmail,
          avatar: dbUser.avatar ?? "",
          cover: dbUser.cover ?? "",
          bio: dbUser.bio ?? "",
          preferences: dbUser.preferences ?? [],
          onboarded: Boolean(dbUser.onboarded),
          fromGoogle: Boolean(dbUser.from_google),
          isPrivate: Boolean(dbUser.is_private),
          hasPassword: Boolean(dbUser.has_password),
          hasPasskey: Boolean(dbUser.has_passkey),
          settings: dbUser.settings || {},
        };
        saveSession(session);
        upsertLocalAccount(session);
        setUser(session);
        return { ok: true, user: session };
      }
    } catch {
      // Fallback to local creation if offline
    }

    saveSession(draft);
    upsertLocalAccount(draft);
    setUser(draft);
    return { ok: true, user: draft };
  }

  async function signIn(email: string, password?: string): Promise<SignResult> {
    const cleanEmail = email.trim().toLowerCase();

    try {
      const res = await fetch("/api/users/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json().catch(() => ({ ok: false }));
      if (data?.ok && data.user) {
        const session: AuthUser = data.user;
        saveSession(session);
        upsertLocalAccount(session);
        setUser(session);
        if (session.settings && typeof session.settings === "object") {
          savePreferences({ ...DEFAULT_PREFERENCES, ...readPreferences(), ...session.settings });
        }
        return { ok: true, user: session };
      }
      if (data?.needsPassword) {
        return { ok: false, needsPassword: true, error: data.error || "Password required." };
      }
      if (res.status === 401) {
        return { ok: false, needsPassword: true, error: data.error || "Incorrect password." };
      }
      if (res.status === 404) {
        // Fall through to check local accounts just in case
        const foundLocal = readUsers().find((u) => u.email.toLowerCase() === cleanEmail);
        if (foundLocal) {
          saveSession(foundLocal);
          setUser(foundLocal);
          fetch("/api/users/upsert", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(foundLocal),
          }).catch(() => {});
          return { ok: true, user: foundLocal };
        }
        return { ok: false, error: data.error || "No account found with that email." };
      }
    } catch {
      // Offline fallback
    }

    const found = readUsers().find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found) return { ok: false, error: "No account found with that email." };
    saveSession(found);
    setUser(found);
    return { ok: true, user: found };
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  async function updateUser(fields: Partial<AuthUser>): Promise<{ ok: boolean; error?: string }> {
    const current = user ?? readSession();
    if (!current) return { ok: false, error: "Not signed in" };

    const payload: Record<string, unknown> = { ...fields };
    if (fields.isPrivate !== undefined) {
      payload["is_private"] = fields.isPrivate;
    }

    try {
      const res = await fetch("/api/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-user-id": current.userId },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data?.error || "Failed to update" };
      }
    } catch {
      // Keep local update even if network momentarily blips
    }

    const updated: AuthUser = { ...current, ...fields };
    saveSession(updated);
    upsertLocalAccount(updated);
    setUser(updated);
    return { ok: true };
  }

  function setSession(data: AuthUser) {
    upsertLocalAccount(data);
    saveSession(data);
    setUser(data);
    fetch("/api/users/upsert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then((r) => r.json())
      .then((dbUser) => {
        if (dbUser?.id) {
          const merged: AuthUser = {
            ...data,
            userId: dbUser.id,
            name: dbUser.name || data.name,
            handle: dbUser.handle || data.handle,
            avatar: dbUser.avatar || data.avatar,
            cover: dbUser.cover || data.cover,
            bio: dbUser.bio || data.bio,
            onboarded: Boolean(dbUser.onboarded ?? data.onboarded),
            isPrivate: Boolean(dbUser.is_private),
            hasPassword: Boolean(dbUser.has_password),
            hasPasskey: Boolean(dbUser.has_passkey),
            settings: dbUser.settings || {},
          };
          upsertLocalAccount(merged);
          saveSession(merged);
          setUser(merged);
        }
      })
      .catch(() => {});
  }

  function getGoogleUser(userId: string): AuthUser | null {
    return readUsers().find((u) => u.userId === userId) ?? null;
  }

  function getSavedAccounts(): AuthUser[] {
    return readUsers();
  }

  function switchAccount(userId: string) {
    const target = readUsers().find((u) => u.userId === userId);
    if (!target) return;
    saveSession(target);
    setUser(target);
    if (target.settings) {
      savePreferences({ ...DEFAULT_PREFERENCES, ...target.settings });
    }
    void refreshUser();
  }

  function removeSavedAccount(userId: string) {
    const remaining = readUsers().filter((u) => u.userId !== userId);
    saveUsers(remaining);
    if (user?.userId === userId) {
      if (remaining[0]) {
        saveSession(remaining[0]);
        setUser(remaining[0]);
      } else {
        signOut();
      }
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signUp,
        signIn,
        signOut,
        updateUser,
        setSession,
        getGoogleUser,
        getSavedAccounts,
        switchAccount,
        removeSavedAccount,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
