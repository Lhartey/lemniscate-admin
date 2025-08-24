// HTTP Client for making authenticated requests to the Lottery API
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Types
interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

interface APIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  status: number;
}

class HTTPClient {
  private getAuthTokens(): AuthTokens | null {
    try {
      const tokens = localStorage.getItem("auth_tokens");
      return tokens ? JSON.parse(tokens) : null;
    } catch {
      return null;
    }
  }

  private async refreshAuthTokens(): Promise<boolean> {
    try {
      const tokens = this.getAuthTokens();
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

      const newTokens: AuthTokens = await response.json();
      localStorage.setItem("auth_tokens", JSON.stringify(newTokens));
      return true;
    } catch (error) {
      console.error("Token refresh failed:", error);
      // Clear tokens and redirect to login
      localStorage.removeItem("auth_tokens");
      localStorage.removeItem("auth_user");
      window.location.href = "/signin";
      return false;
    }
  }

  private getAuthHeaders(): HeadersInit {
    const tokens = this.getAuthTokens();
    return {
      "Content-Type": "application/json",
      ...(tokens?.access_token && {
        Authorization: `${tokens.token_type} ${tokens.access_token}`,
      }),
    };
  }

  private async handleResponse<T>(response: Response): Promise<APIResponse<T>> {
    const status = response.status;

    try {
      const data = await response.json();
      
      if (response.ok) {
        return {
          success: true,
          data,
          status,
        };
      }

      return {
        success: false,
        error: data.detail || data.message || "Request failed",
        status,
      };
    } catch {
      return {
        success: false,
        error: response.ok ? "Invalid response format" : "Request failed",
        status,
      };
    }
  }

  async request<T = unknown>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = this.getAuthHeaders();

    let response = await fetch(url, {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    });

    // If token expired, try to refresh and retry
    if (response.status === 401) {
      const refreshed = await this.refreshAuthTokens();
      if (refreshed) {
        const newHeaders = this.getAuthHeaders();
        response = await fetch(url, {
          ...options,
          headers: {
            ...newHeaders,
            ...options.headers,
          },
        });
      }
    }

    return this.handleResponse<T>(response);
  }

  // Convenience methods
  async get<T = unknown>(endpoint: string): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, { method: "GET" });
  }

  async post<T = unknown>(
    endpoint: string,
    data?: unknown,
    contentType?: string
  ): Promise<APIResponse<T>> {
    const headers: HeadersInit = {};
    let body: BodyInit | undefined = undefined;

    if (contentType === "multipart/form-data") {
      // Don't set Content-Type header for FormData, let browser set it
      body = data as BodyInit;
    } else if (data instanceof FormData) {
      // Don't set Content-Type header for FormData
      body = data;
    } else {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(data);
    }

    return this.request<T>(endpoint, {
      method: "POST",
      body,
      headers,
    });
  }

  async put<T = unknown>(endpoint: string, data?: unknown): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async patch<T = unknown>(endpoint: string, data?: unknown): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async delete<T = unknown>(endpoint: string): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE" });
  }
}

// Export singleton instance
export const httpClient = new HTTPClient();

// Export types
export type { APIResponse, AuthTokens };
