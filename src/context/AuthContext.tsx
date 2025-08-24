"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from "next/navigation";

// Types
interface User {
  id?: string;
  username?: string;
  email?: string;
  // Add more user fields as needed
}

interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

interface LoginResponse extends AuthTokens {
  password_change_required: boolean;
}

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshToken: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Auth Provider Component
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const isAuthenticated = !!tokens?.access_token;

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedTokens = localStorage.getItem("auth_tokens");
        const storedUser = localStorage.getItem("auth_user");

        if (storedTokens) {
          const parsedTokens = JSON.parse(storedTokens);
          setTokens(parsedTokens);
          
          // Also set as cookie for middleware
          document.cookie = `auth_tokens=${JSON.stringify(parsedTokens)}; path=/; max-age=${30 * 24 * 60 * 60}; secure; samesite=strict`;
        }

        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setUser(parsedUser);
        }
      } catch (error) {
        console.error("Error initializing auth:", error);
        // Clear corrupted data
        localStorage.removeItem("auth_tokens");
        localStorage.removeItem("auth_user");
        document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Login function
  const login = async (
    username: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);

      const formData = new FormData();
      formData.append("username", username);
      formData.append("password", password);

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Login failed");
      }

      const data: LoginResponse = await response.json();

      // Store tokens
      const authTokens: AuthTokens = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_type: data.token_type,
      };

      setTokens(authTokens);
      localStorage.setItem("auth_tokens", JSON.stringify(authTokens));
      
      // Set cookie for middleware
      document.cookie = `auth_tokens=${JSON.stringify(authTokens)}; path=/; max-age=${30 * 24 * 60 * 60}; secure; samesite=strict`;

      // Set user data (you might want to fetch user profile after login)
      const userData: User = {
        username: username,
        email: username, // Assuming username is email
      };

      setUser(userData);
      localStorage.setItem("auth_user", JSON.stringify(userData));

      // Check if password change is required
      if (data.password_change_required) {
        router.push("/change-password");
      } else {
        router.push("/");
      }

      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Login failed",
      };
    } finally {
      setIsLoading(false);
    }
  };

  // Logout function
  const logout = useCallback(() => {
    setUser(null);
    setTokens(null);
    localStorage.removeItem("auth_tokens");
    localStorage.removeItem("auth_user");
    
    // Clear cookie
    document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
    
    router.push("/signin");
  }, [router]);

  // Refresh token function
  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      if (!tokens?.refresh_token) {
        return false;
      }

      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.refresh_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Token refresh failed");
      }

      const data: AuthTokens = await response.json();
      
      setTokens(data);
      localStorage.setItem("auth_tokens", JSON.stringify(data));
      
      // Update cookie
      document.cookie = `auth_tokens=${JSON.stringify(data)}; path=/; max-age=${30 * 24 * 60 * 60}; secure; samesite=strict`;

      return true;
    } catch (error) {
      console.error("Token refresh error:", error);
      logout(); // Force logout on refresh failure
      return false;
    }
  }, [tokens?.refresh_token, logout]);

  // Auto-refresh token before expiry (you might want to decode JWT to get expiry time)
  useEffect(() => {
    if (!tokens?.access_token) return;

    const interval = setInterval(() => {
      refreshToken();
    }, 15 * 60 * 1000); // Refresh every 15 minutes

    return () => clearInterval(interval);
  }, [tokens?.access_token, refreshToken]);

  const value: AuthContextType = {
    user,
    tokens,
    isLoading,
    isAuthenticated,
    login,
    logout,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

// HOC for protecting routes
export const withAuth = <P extends object>(
  Component: React.ComponentType<P>
) => {
  const ProtectedComponent: React.FC<P> = (props) => {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !isAuthenticated) {
        router.push("/signin");
      }
    }, [isAuthenticated, isLoading, router]);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return null;
    }

    return <Component {...props} />;
  };

  ProtectedComponent.displayName = `withAuth(${Component.displayName || Component.name})`;

  return ProtectedComponent;
};
