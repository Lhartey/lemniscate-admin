"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from "next/navigation";
import toast from 'react-hot-toast';
import { getFirstAccessibleRoute } from '@/utils/privilegeRoutes';
import { useIdleTimer } from 'react-idle-timer';

// Types
export interface Permission {
  id: number;
  name: string;
  description: string | null;
  route: string | null;
}

export interface Privilege {
  id: number;
  key: string;
  display_name: string;
  description: string | null;
  frontend_route: string | null;
  permissions: Permission[];
}

interface LMCProfile {
  business_name: string;
  lmc_contact_number: string;
  region: string;
  address: string;
  ghana_card_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  file_attachments: string;
  id: number;
  public_id: string;
  user_id: number;
  scheme: {
    name: string;
    description: string;
    commission_rate: number;
    id: number;
    created_at: string;
    updated_at: string;
  };
}

interface RetailerProfile {
  full_name: string;
  retailer_contact_number: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  ghana_card_number: string;
  assigned_machine_number: string;
  bank_name: string;
  bank_account_number: string;
  momo_number: string;
  commission_rate: number;
  file_attachments: string;
  id: number;
  public_id: string;
  user_id: number;
  lmc_id: number;
}

interface Wallet {
  id: number;
  user_id: number;
  balance: number;
  updated_at: string;
}

interface BannedByUser {
  email: string;
  phone_number: string;
  id: number;
  is_active: boolean;
  is_banned: boolean;
  banned_until: string | null;
  role: string;
  last_login_at: string | null;
}

interface User {
  email: string | null;
  phone_number: string;
  id: number;
  is_active: boolean;
  is_banned: boolean;
  banned_until: string | null;
  role: string;
  role_id?: number;
  last_login_at: string | null;
  privileges?: Privilege[];
  permissions?: string[];
  lmc_profile?: LMCProfile;
  retailer_profile?: RetailerProfile;
  wallet?: Wallet;
  ban_reason?: string;
  banned_by?: BannedByUser;
  deleted_at?: string;
  full_name?: string | null;
  first_login_pending?: boolean;
  force_password_change?: boolean;
  username?: string;
}

function normalizeUser(data: Record<string, unknown>): User {
  const user = { ...data } as unknown as Record<string, unknown>;
  if (user.role && typeof user.role === 'object' && user.role !== null) {
    const roleObj = user.role as { name: string; privileges?: Privilege[] };
    if (!user.privileges && roleObj.privileges) {
      user.privileges = roleObj.privileges;
    }
    user.role = roleObj.name;
  }
  return user as unknown as User;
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
  fetchUserDetails: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// API Configuration
// const API_BASE_URL = "https://lottery-system-fqvz.onrender.com";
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

        // Parse both values first to batch state updates
        let parsedTokens = null;
        let parsedUser = null;

        if (storedTokens) {
          parsedTokens = JSON.parse(storedTokens);
        }

        if (storedUser) {
          parsedUser = normalizeUser(JSON.parse(storedUser));
        }

        // Batch state updates together to minimize re-renders
        if (parsedTokens) {
          setTokens(parsedTokens);
          // Also set as cookie for middleware
          document.cookie = `auth_tokens=${JSON.stringify(parsedTokens)}; path=/; max-age=${30 * 24 * 60 * 60}; secure; samesite=strict`;
        }

        if (parsedUser) {
          setUser(parsedUser);
        }

        // Set loading to false after all state is ready
        setIsLoading(false);
      } catch (error) {
        console.error("Error initializing auth:", error);
        // Clear corrupted data
        localStorage.removeItem("auth_tokens");
        localStorage.removeItem("auth_user");
        localStorage.removeItem("user-permissions");
        document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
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

      if (!API_BASE_URL) {
        console.error("Login: NEXT_PUBLIC_API_URL is not set");
        return {
          success: false,
          error: "App misconfiguration: API URL not set. Please set NEXT_PUBLIC_API_URL.",
        };
      }

      const formData = new FormData();
      formData.append("username", username);
      formData.append("password", password);

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        // Support common API error shapes: detail (string or array), message
        let message = "Login failed";
        if (typeof errorData.detail === "string") {
          message = errorData.detail;
        } else if (Array.isArray(errorData.detail) && errorData.detail[0]?.msg) {
          message = errorData.detail[0].msg;
        } else if (errorData.message) {
          message = errorData.message;
        }
        return { success: false, error: message };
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

      // Temporarily set tokens to make fetchUserDetails work
      const tempTokens = authTokens;

      // Fetch user details and validate access
      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `${tempTokens.token_type} ${tempTokens.access_token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch user details");
        }

        const userData: User = normalizeUser(await response.json());

        console.warn('=== USER DATA FROM /api/auth/me ===');
        console.warn('Full user data:', JSON.stringify(userData, null, 2));
        console.warn('Privileges:', userData.privileges);
        console.warn('Number of privileges:', userData.privileges?.length || 0);
        console.warn('=== END USER DATA ===');

        // Check if user is banned
        if (userData.is_banned) {
          const banMessage = userData.ban_reason
            ? `Account banned: ${userData.ban_reason}`
            : "Your account has been banned";
          toast.error(banMessage, {
            duration: 5000,
            position: 'top-center',
            style: {
              background: '#FEE2E2',
              color: '#DC2626',
              fontWeight: '500',
            },
          });
          // Clear stored tokens
          localStorage.removeItem("auth_tokens");
          localStorage.removeItem("auth_user");
          localStorage.removeItem("user-permissions");
          document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
          setTokens(null);
          setUser(null);
          return { success: false, error: banMessage };
        }

        // Check if account is active
        if (!userData.is_active) {
          toast.error("Account is inactive. Please contact support.", {
            duration: 4000,
            position: 'top-center',
            style: {
              background: '#FEF3C7',
              color: '#92400E',
              fontWeight: '500',
            },
          });
          // Clear stored tokens
          localStorage.removeItem("auth_tokens");
          localStorage.removeItem("auth_user");
          localStorage.removeItem("user-permissions");
          document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
          setTokens(null);
          setUser(null);
          return { success: false, error: "Account is inactive" };
        }

        setUser(userData);
        localStorage.setItem("auth_user", JSON.stringify(userData));

        // Success toast
        toast.success(`Welcome back, ${userData.email}!`, {
          duration: 3000,
          position: 'top-center',
          style: {
            background: '#D1FAE5',
            color: '#065F46',
            fontWeight: '500',
          },
        });

        // Check if password change is required
        if (data.password_change_required) {
          router.push("/change-password");
        } else {
          // Determine where to redirect based on privileges
          console.warn('=== REDIRECT LOGIC DEBUG ===');
          console.warn('User role:', userData.role);
          console.warn('User privileges:', userData.privileges);

          const redirectPath = getFirstAccessibleRoute(userData.privileges);

          console.warn('Final redirect path:', redirectPath);
          console.warn('=== END REDIRECT DEBUG ===');

          router.push(redirectPath);
        }

      } catch (userError) {
        console.error("Error fetching user details:", userError);
        // Clear stored tokens on error
        localStorage.removeItem("auth_tokens");
        localStorage.removeItem("auth_user");
        localStorage.removeItem("user-permissions");
        document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
        setTokens(null);
        setUser(null);
        return { success: false, error: "Failed to validate user access" };
      }

      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      const isNetworkError =
        error instanceof TypeError && error.message === "Failed to fetch";
      const message = isNetworkError
        ? "Cannot reach server. Check your connection and that NEXT_PUBLIC_API_URL is correct."
        : error instanceof Error
          ? error.message
          : "Login failed";
      return { success: false, error: message };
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
    localStorage.removeItem("user-permissions");

    // Clear cookie
    document.cookie = "auth_tokens=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";

    router.push("/signin");
  }, [router]);

  // Fetch user details from /auth/me endpoint
  const fetchUserDetails = useCallback(async () => {
    if (!tokens?.access_token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `${tokens.token_type} ${tokens.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch user details");
      }

      const userData: User = normalizeUser(await response.json());

      // Check if user is banned
      if (userData.is_banned) {
        const banMessage = userData.ban_reason
          ? `Account banned: ${userData.ban_reason}`
          : "Your account has been banned";
        toast.error(banMessage, {
          duration: 5000,
          position: 'top-center',
          style: {
            background: '#FEE2E2',
            color: '#DC2626',
            fontWeight: '500',
          },
        });
        logout();
        return;
      }

      // Check if account is active
      if (!userData.is_active) {
        toast.error("Account is inactive. Please contact support.", {
          duration: 4000,
          position: 'top-center',
          style: {
            background: '#FEF3C7',
            color: '#92400E',
            fontWeight: '500',
          },
        });
        logout();
        return;
      }

      setUser(userData);
      localStorage.setItem("auth_user", JSON.stringify(userData));
    } catch (error) {
      console.error("Error fetching user details:", error);
      toast.error("Failed to load user details", {
        duration: 3000,
        position: 'top-center',
      });
    }
  }, [tokens, logout]);

  // Auto-validate user when tokens are available but user is not set
  useEffect(() => {
    if (tokens && !user && !isLoading) {
      fetchUserDetails();
    }
  }, [tokens, user, isLoading, fetchUserDetails]);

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

  // Auto-logout after 3 minutes of inactivity
  useIdleTimer({
    timeout: 3 * 60 * 1000, // 3 minutes in milliseconds
    onIdle: () => {
      toast.error("You've been logged out due to inactivity", {
        duration: 4000,
        position: 'top-center',
        style: {
          background: '#FEF3C7',
          color: '#92400E',
          fontWeight: '500',
        },
      });
      logout();
    },
    debounce: 500, // Debounce events for better performance
    crossTab: true, // Sync activity across browser tabs
    disabled: !isAuthenticated, // Only track when authenticated
  });

  const value: AuthContextType = {
    user,
    tokens,
    isLoading,
    isAuthenticated,
    login,
    logout,
    refreshToken,
    fetchUserDetails,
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

    // Show loading state for both initial load and during redirect
    if (isLoading || !isAuthenticated) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    return <Component {...props} />;
  };

  ProtectedComponent.displayName = `withAuth(${Component.displayName || Component.name})`;

  return ProtectedComponent;
};
