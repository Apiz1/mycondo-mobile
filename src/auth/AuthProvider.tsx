import { api, ApiError, setToken, setUnauthorizedHandler } from "@/lib/api";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

type User = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: "resident" | "committee" | "admin" | "security";
};

type AuthContext = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
};

const KEY = "auth_token";
const Ctx = createContext<AuthContext>(null!);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const clear = async () => {
    setToken(null);
    setUser(null);
    await SecureStore.deleteItemAsync(KEY);
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clear();
    });
    (async () => {
      const saved = await SecureStore.getItemAsync(KEY);
      if (saved) {
        setToken(saved);
        try {
          const me = await api<User>("/me");
          if (me.role === "resident") setUser(me);
          else await clear();
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) await clear(); // offline: keep the token
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/login", {
      method: "POST",
      body: { email, password },
    });
    if (res.user.role !== "resident") {
      setToken(res.token);
      try {
        await api("/logout", { method: "POST" });
      } catch {}
      setToken(null);
      throw new Error(
        "This app is for residents only. Staff, please use the web app.",
      );
    }
    await SecureStore.setItemAsync(KEY, res.token);
    setToken(res.token);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await api("/logout", { method: "POST" });
    } catch {}
    await clear();
  };

  return (
    <Ctx.Provider value={{ user, loading, login, logout, updateUser: setUser }}>
      {children}
    </Ctx.Provider>
  );
}
