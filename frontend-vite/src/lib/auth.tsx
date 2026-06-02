import { createContext, useContext, useState, ReactNode } from "react";
import { api } from "./api";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId: string;
  isOperator: boolean;
  subscriptionPlan: string;
  creditsRemaining: number;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: (updated: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthState | null>(null);

const TOKEN_KEY = "token";        // must match key used in api.ts fetchJson
const USER_KEY  = "sentinel_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,  setUser]  = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(false);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const r: any = await api.login(email, password);
      if (!r?.success) throw new Error(r?.message || "Invalid credentials");
      localStorage.setItem(TOKEN_KEY, r.token);
      localStorage.setItem(USER_KEY, JSON.stringify(r.user));
      setToken(r.token);
      setUser(r.user);
    } finally {
      setLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setLoading(true);
    try {
      const r: any = await api.register({ name, email, password });
      if (!r?.success) throw new Error(r?.message || "Registration failed");
      const userData = {
        ...r.user,
        isOperator: false,
        subscriptionPlan: r.tenant?.plan || "free",
        creditsRemaining: r.subscription?.creditsRemaining ?? 0,
      };
      localStorage.setItem(TOKEN_KEY, r.token);
      localStorage.setItem(USER_KEY, JSON.stringify(userData));
      setToken(r.token);
      setUser(userData);
    } finally {
      setLoading(false);
    }
  };

  const refreshUser = (updated: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updated };
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
