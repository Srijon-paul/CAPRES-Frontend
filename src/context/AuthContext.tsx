import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  apiClient,
  clearAuthTokens,
  setAccessToken,
  setCsrfToken,
  setOnUnauthorized,
} from "@/lib/apiClient";
import type { AuthSessionData, AuthUser } from "@/types/api";

interface LoginCredentials {
  email: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const resetAuthState = useCallback(() => {
    clearAuthTokens();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setOnUnauthorized(resetAuthState);
    return () => setOnUnauthorized(null);
  }, [resetAuthState]);

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const data = await apiClient.get<{ user: AuthUser }>("/auth/me");
        if (isMounted) {
          setUser(data.user);
        }
      } catch {
        if (isMounted) {
          clearAuthTokens();
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const session = await apiClient.post<AuthSessionData>(
      "/auth/login",
      credentials
    );
    setAccessToken(session.accessToken);
    setCsrfToken(session.csrfToken);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Clear local session state even if server logout fails
    } finally {
      resetAuthState();
    }
  }, [resetAuthState]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
