import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Role = "DSM" | "MANAGER" | "ADMIN";

export type SessionUser = {
  role: Role;
  userId: string;
  loggedInAt: number;
};

type SessionContextValue = {
  user: SessionUser | null;
  hydrated: boolean;
  login: (role: Role, userId: string) => Promise<void>;
  logout: () => Promise<void>;
};

const STORAGE_KEY = "samruddhi.session.v1";

const SessionContext = createContext<SessionContextValue | undefined>(
  undefined,
);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SessionUser;
          setUser(parsed);
        }
      } catch {
        // ignore parse errors, treat as logged out
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const login = useCallback(async (role: Role, userId: string) => {
    const next: SessionUser = {
      role,
      userId,
      loggedInAt: Date.now(),
    };
    setUser(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({ user, hydrated, login, logout }),
    [user, hydrated, login, logout],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession must be used inside <SessionProvider>");
  }
  return ctx;
}
