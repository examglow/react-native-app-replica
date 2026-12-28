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
};

type StoredUser = AuthUser & { passwordHash: string };

type SignResult = { ok: true } | { ok: false; error: string };

type AuthContextType = {
  user: AuthUser | null;
  loading: boolean;
  signUp: (email: string, password: string, name: string) => SignResult;
  signIn: (email: string, password: string) => SignResult;
  signOut: () => void;
  updateUser: (fields: Partial<AuthUser>) => void;
};

const SESSION_KEY = "aivid_session";
const USERS_KEY = "aivid_users";

function readSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function readUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StoredUser[];
  } catch {
    return [];
  }
}

function saveSession(user: AuthUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function hashPassword(password: string): string {
  return btoa(password);
}

function generateHandle(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
}

function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = readSession();
    setUser(session);
    setLoading(false);
  }, []);

  function signUp(email: string, password: string, name: string): SignResult {
    const users = readUsers();
    const existing = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (existing) {
      return { ok: false, error: "An account with this email already exists." };
    }

    const newUser: StoredUser = {
      userId: generateId(),
      name,
      handle: generateHandle(name),
      email,
      avatar: "",
      cover: "",
      bio: "",
      preferences: [],
      onboarded: false,
      passwordHash: hashPassword(password),
    };

    saveUsers([...users, newUser]);

    const session: AuthUser = {
      userId: newUser.userId,
      name: newUser.name,
      handle: newUser.handle,
      email: newUser.email,
      avatar: newUser.avatar,
      cover: newUser.cover,
      bio: newUser.bio,
      preferences: newUser.preferences,
      onboarded: newUser.onboarded,
    };
    saveSession(session);
    setUser(session);
    return { ok: true };
  }

  function signIn(email: string, password: string): SignResult {
    const users = readUsers();
    const found = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
    if (!found) {
      return { ok: false, error: "No account found with that email." };
    }
    if (found.passwordHash !== hashPassword(password)) {
      return { ok: false, error: "Incorrect password." };
    }

    const session: AuthUser = {
      userId: found.userId,
      name: found.name,
      handle: found.handle,
      email: found.email,
      avatar: found.avatar,
      cover: found.cover,
      bio: found.bio,
      preferences: found.preferences,
      onboarded: found.onboarded,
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
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...fields };
      saveSession(updated);

      // Also update the users array
      const users = readUsers();
      const idx = users.findIndex((u) => u.userId === updated.userId);
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...fields };
        saveUsers(users);
      }

      return updated;
    });
  }

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
