"use client";

// AuthProvider — JWT сесия. Токенът се чете реактивно от локалСторидж.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  ReactNode,
} from "react";
import { TOKEN_KEY, api, login as apiLogin, logout as apiLogout } from "../lib/api";
import { subscribeStorage, readStorage } from "../lib/storage";

interface AuthContextValue {
  authed: boolean;
  ready: boolean;
  can: (need: string) => boolean;
  isSuperAdmin: boolean;
  totpEnabled: boolean;
  login: (username: string, password: string) => Promise<{ mfa?: string; mfa_token?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  authed: false,
  ready: false,
  can: () => false,
  isSuperAdmin: false,
  totpEnabled: false,
  login: async () => ({}),
  logout: () => {},
});

// Монтиран флаг: фалш на сървъра/хидратацията, истина на клиента —
// без сетСтейт в ефект (юзСинкЕкстърналСтор с празен стор).
function useMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const ready = useMounted();
  const token = useSyncExternalStore(
    subscribeStorage,
    () => readStorage(TOKEN_KEY) ?? "",
    () => ""
  );
  const authed = token !== "";
  const [perms, setPerms] = useState<string[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [totpEnabled, setTotpEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setPerms([]);
      setIsSuperAdmin(false);
      setTotpEnabled(false);
      return;
    }
    api
      .get<{ is_super_admin?: number; totp_enabled?: number; permissions?: unknown }>("/v1/me")
      .then((me) => {
        if (cancelled) return;
        setIsSuperAdmin(Number(me.is_super_admin || 0) === 1);
        setTotpEnabled(Number(me.totp_enabled || 0) === 1);
        let list: string[] = [];
        if (Array.isArray(me.permissions)) list = me.permissions.map(String);
        else if (typeof me.permissions === "string") {
          try {
            const p = JSON.parse(me.permissions);
            if (Array.isArray(p)) list = p.map(String);
          } catch {
            list = [];
          }
        }
        setPerms(list);
      })
      .catch(() => {
        if (!cancelled) {
          setPerms([]);
          setIsSuperAdmin(false);
          setTotpEnabled(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const can = useCallback(
    (need: string) => {
      if (isSuperAdmin) return true;
      return perms.some((have) => {
        if (have === "*" || have === need) return true;
        if (have.endsWith(":*") && need.startsWith(have.slice(0, -1))) return true;
        return false;
      });
    },
    [perms, isSuperAdmin]
  );

  const login = useCallback(async (username: string, password: string) => {
    const r = await apiLogin(username, password);
    return { mfa: r.mfa, mfa_token: r.mfa_token };
  }, []);

  const logout = useCallback(() => {
    apiLogout();
  }, []);

  return (
    <AuthContext.Provider value={{ authed, ready, can, isSuperAdmin, totpEnabled, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
