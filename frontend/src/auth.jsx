import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Navigate, useLocation } from "react-router-dom";

import * as api from "@/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // undefined = still checking the refresh cookie, null = logged out
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    let cancelled = false;
    api
      .refreshSession()
      .then((token) => (token ? api.getMe() : null))
      .catch(() => null)
      .then((me) => !cancelled && setUser(me));
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (username, password) => {
    await api.login(username, password);
    setUser(await api.getMe());
  }, []);

  const register = useCallback(async (username, password) => {
    await api.register(username, password);
    await api.login(username, password);
    setUser(await api.getMe());
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // server unreachable: still drop the local session
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading: user === undefined, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading)
    return (
      <div className="grid min-h-svh place-items-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}
