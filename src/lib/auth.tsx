import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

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
};

type StoredUser = AuthUser & { passwordHash?: string };

type SignResult = { ok: true } | { ok: false; error: string };

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  signUp: (email: string, name: string) => SignResult;
  signIn: (email: string) => SignResult;
  signOut: () => void;
  updateUser: (fields: Partial<AuthUser>) => void;
  setSession: (data: AuthUser) => void;
  getGoogleUser: (userId: string) => AuthUser | null;
};

const SESSION_KEY = "tiko_session";
const USERS_KEY   = "tiko_users";

function readSession(): AuthUser | null {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(SESSION_KEY) : null;
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch { return null; }
}

function readUsers(): StoredUser[] {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(USERS_KEY) : null;
    return raw ? (JSON.parse(raw) as StoredUser[]) : [];
  } catch { return []; }
}

function saveSession(user: AuthUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function generateHandle(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user";
}

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(readSession());
    setLoading(false);
  }, []);

  // Email-only signup (no password — Google is primary)
  function signUp(email: string, name: string): SignResult {
    const users = readUsers();
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: "An account with this email already exists." };
    }
    const newUser: StoredUser = {
      userId: generateId(),
      name: name || email.split("@")[0],
      handle: generateHandle(name || email.split("@")[0]),
      email,
      avatar: "",
      cover: "",
      bio: "",
      preferences: [],
      onboarded: false,
    };
    saveUsers([...users, newUser]);
    const session = { ...newUser };
    delete (session as any).passwordHash;
    saveSession(session);
    setUser(session);
    // Sync with database
    fetch("/api/users/upsert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(session),
    }).catch(() => {});
    return { ok: true };
  }

  function signIn(email: string): SignResult {
    const users = readUsers();
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!found) return { ok: false, error: "No account found with that email." };
    const session: AuthUser = {
      userId: found.userId, name: found.name, handle: found.handle,
      email: found.email, avatar: found.avatar, cover: found.cover,
      bio: found.bio, preferences: found.preferences, onboarded: found.onboarded,
    };
    saveSession(session);
    setUser(session);
    return { ok: true };
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  function updateUser(fields: Partial<AuthUser>) {
    setUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...fields };
      saveSession(updated);
      const users = readUsers();
      const idx = users.findIndex(u => u.userId === updated.userId);
      if (idx !== -1) { users[idx] = { ...users[idx], ...fields }; saveUsers(users); }
      // Sync with database
      fetch("/api/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "x-user-id": updated.userId },
        body: JSON.stringify(fields),
      }).catch(() => {});
      return updated;
    });
  }

  // Called by /auth/complete after Google OAuth
  function setSession(data: AuthUser) {
    const users = readUsers();
    const idx = users.findIndex(u => u.userId === data.userId);
    if (idx === -1) saveUsers([...users, data]);
    else { users[idx] = { ...users[idx], ...data }; saveUsers(users); }
    saveSession(data);
    setUser(data);
    // Sync with database
    fetch("/api/users/upsert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).catch(() => {});
  }

  function getGoogleUser(userId: string): AuthUser | null {
    const users = readUsers();
    const found = users.find(u => u.userId === userId);
    if (!found) return null;
    const { ...session } = found;
    delete (session as any).passwordHash;
    return session as AuthUser;
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, updateUser, setSession, getGoogleUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
