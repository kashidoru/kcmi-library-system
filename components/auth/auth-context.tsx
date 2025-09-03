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
      if (e.key === "lastLoginTime" && e.newValue) {
        // New login detected, check if this tab has a valid session
        const currentSessionId = localStorage.getItem("sessionId");
        const lastLoginTime = localStorage.getItem("lastLoginTime");

        if (currentSessionId && lastLoginTime) {
          // Check if this session is still valid (created after the last login)
          const sessionTime = parseInt(currentSessionId.split("_")[1]);
          const loginTime = parseInt(lastLoginTime);

          if (sessionTime < loginTime) {
            // This session is older than the latest login, logout this tab
            console.log("🔄 New login detected, logging out this tab");
            setUser(null);
            localStorage.removeItem("authToken");
            localStorage.removeItem("user");
            localStorage.removeItem("sessionId");
          }
        }
      } else if (e.key === "authToken" && e.newValue) {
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

        // Generate unique session ID for single device login
        // This will invalidate any previous sessions on other devices/tabs
        const sessionId = `session_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;
        localStorage.setItem("sessionId", sessionId);

        // Clear any existing sessions by updating the session timestamp
        localStorage.setItem("lastLoginTime", Date.now().toString());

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

  const logout = () => {
    setUser(null);

    // Clear session data
    if (isClient) {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      localStorage.removeItem("sessionId");
      localStorage.removeItem("lastLoginTime");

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
      const lastLoginTime = localStorage.getItem("lastLoginTime");

      if (userData && token && sessionId && lastLoginTime) {
        try {
          const user = JSON.parse(userData);

          // Verify session is still valid (not logged out by another device)
          const sessionTime = parseInt(sessionId.split("_")[1]);
          const loginTime = parseInt(lastLoginTime);

          if (sessionTime >= loginTime) {
            setUser(user);
            console.log("✅ Session restored from localStorage");
          } else {
            // Session is invalid, clear it
            console.log("❌ Session invalidated by newer login");
            localStorage.removeItem("user");
            localStorage.removeItem("authToken");
            localStorage.removeItem("sessionId");
            localStorage.removeItem("lastLoginTime");
            setUser(null);
          }
        } catch (error) {
          console.error("Error parsing user data:", error);
          localStorage.removeItem("user");
          localStorage.removeItem("authToken");
          localStorage.removeItem("sessionId");
          localStorage.removeItem("lastLoginTime");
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
