import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { api } from "./api";
import { useAuth } from "./auth";

type Store = {
  unread: number;
  clearUnread: () => void;
  refreshUnread: () => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(() => {
    if (!auth.user?.userId) {
      setUnread(0);
      return;
    }
    api.getUnreadCount().then((count) => setUnread(count));
  }, [auth.user?.userId]);

  useEffect(() => {
    refreshUnread();
    if (!auth.user?.userId) return;
    const timer = setInterval(refreshUnread, 30000);
    return () => clearInterval(timer);
  }, [refreshUnread, auth.user?.userId]);

  const clearUnread = useCallback(() => setUnread(0), []);

  const value = useMemo<Store>(
    () => ({
      unread,
      clearUnread,
      refreshUnread,
    }),
    [unread, clearUnread, refreshUnread],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
