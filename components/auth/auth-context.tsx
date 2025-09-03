"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  clearLoginLockout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);
  const router = useRouter();

  // Ensure client-side rendering
  useEffect(() => {
    setIsClient(true);
    // Clear login lockout on component mount
    if (typeof window !== "undefined") {
      localStorage.removeItem("loginAttempts");
    }
  }, []);

  // Cross-tab communication for authentication
  useEffect(() => {
    if (!isClient) return;

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "authToken" && e.newValue) {
        // Another tab logged in, sync this tab
        const userData = localStorage.getItem("user");
        if (userData) {
          try {
            const user = JSON.parse(userData);
            setUser(user);
            console.log("🔄 Synced authentication from other tab");
          } catch (error) {
            console.error("Error syncing user data:", error);
          }
        }
      } else if (e.key === "authToken" && !e.newValue) {
        // Another tab logged out, sync this tab
        setUser(null);
        console.log("🔄 Synced logout from other tab");
      }
    };

    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === "AUTH_SYNC") {
        if (e.data.action === "LOGIN" && e.data.user) {
          setUser(e.data.user);
          console.log("🔄 Synced authentication from other tab via message");
        } else if (e.data.action === "LOGOUT") {
          setUser(null);
          console.log("🔄 Synced logout from other tab via message");
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("message", handleMessage);
    };
  }, [isClient]);

  const login = async (username: string, password: string) => {
    try {
      if (!isClient) {
        return false;
      }

      // Convert username to email format
      const email = username.includes("@")
        ? username
        : `${username}@school.edu`;

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: email, password }),
      });

      const data = await response.text();
      let parsedData;
      try {
        parsedData = JSON.parse(data);
      } catch (e) {
        console.error("Failed to parse response as JSON:", e);
        return false;
      }

      if (parsedData.success && parsedData.data && parsedData.data.user) {
        // Create user object with proper structure
        const userObj = {
          id: parsedData.data.user.id,
          firstName: parsedData.data.user.fullName.split(" ")[0] || "",
          lastName:
            parsedData.data.user.fullName.split(" ").slice(1).join(" ") || "",
          email: parsedData.data.user.email,
          role: parsedData.data.user.role,
          status: parsedData.data.user.status,
        };

        setUser(userObj);

        // Store session data persistently for cross-tab sync
        if (parsedData.data.token) {
          localStorage.setItem("authToken", parsedData.data.token);
        }

        // Store user data persistently
        localStorage.setItem("user", JSON.stringify(userObj));

        // Store session ID from server (for cross-browser single device login)
        if (parsedData.data.sessionId) {
          localStorage.setItem("sessionId", parsedData.data.sessionId);
        }

        // Notify other tabs about login
        window.postMessage(
          {
            type: "AUTH_SYNC",
            action: "LOGIN",
            user: userObj,
          },
          "*"
        );

        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = async () => {
    setUser(null);

    // Clear session data
    if (isClient) {
      const userData = localStorage.getItem("user");
      const sessionId = localStorage.getItem("sessionId");

      // Logout from server if we have session data
      if (userData && sessionId) {
        try {
          const user = JSON.parse(userData);
          await fetch(
            `/api/auth/session?userId=${user.id}&sessionId=${sessionId}`,
            {
              method: "DELETE",
            }
          );
        } catch (error) {
          console.error("Error logging out from server:", error);
        }
      }

      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      localStorage.removeItem("sessionId");

      // Notify other tabs about logout
      window.postMessage(
        {
          type: "AUTH_SYNC",
          action: "LOGOUT",
        },
        "*"
      );

      router.push("/");
    }
  };

  const checkAuth = async () => {
    if (!isClient) {
      setIsLoading(false);
      return;
    }

    try {
      // Check if user data exists in localStorage
      const userData = localStorage.getItem("user");
      const token = localStorage.getItem("authToken");
      const sessionId = localStorage.getItem("sessionId");

      if (userData && token && sessionId) {
        try {
          const user = JSON.parse(userData);

          // Verify session with server (for cross-browser single device login)
          const response = await fetch(
            `/api/auth/session?userId=${user.id}&sessionId=${sessionId}`
          );
          const sessionData = await response.json();

          if (sessionData.valid) {
            setUser(user);
            console.log("✅ Session validated with server");
          } else {
            // Session is invalid, clear it
            console.log("❌ Session invalidated by server");
            localStorage.removeItem("user");
            localStorage.removeItem("authToken");
            localStorage.removeItem("sessionId");
            setUser(null);
          }
        } catch (error) {
          console.error("Error validating session:", error);
          localStorage.removeItem("user");
          localStorage.removeItem("authToken");
          localStorage.removeItem("sessionId");
          setUser(null);
        }
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error("Auth check error:", error);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const clearLoginLockout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("loginAttempts");
      console.log("Login lockout cleared by user action");
    }
  };

  useEffect(() => {
    if (isClient) {
      checkAuth();
    }
  }, [isClient]);

  const value = {
    user,
    isLoading,
    login,
    logout,
    checkAuth,
    clearLoginLockout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
