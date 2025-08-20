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

  // Session timeout (30 minutes)
  const SESSION_TIMEOUT = 30 * 60 * 1000;
  const [lastActivity, setLastActivity] = useState(Date.now());

  // Ensure client-side rendering
  useEffect(() => {
    setIsClient(true);
    // Clear login lockout on component mount
    if (typeof window !== "undefined") {
      localStorage.removeItem("loginAttempts");
      console.log("🔓 Login lockout cleared on component mount");
    }
  }, []);

  // Update last activity on user interaction
  const updateActivity = () => {
    setLastActivity(Date.now());
  };

  // Check for session timeout
  useEffect(() => {
    if (!isClient) return;

    const checkSessionTimeout = () => {
      if (user && Date.now() - lastActivity > SESSION_TIMEOUT) {
        console.log("Session expired due to inactivity");
        logout();
      }
    };

    const interval = setInterval(checkSessionTimeout, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [user, lastActivity, isClient]);

  // Add activity listeners
  useEffect(() => {
    if (!isClient || !user) return;

    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
    ];
    events.forEach((event) => {
      document.addEventListener(event, updateActivity, true);
    });

    return () => {
      events.forEach((event) => {
        document.removeEventListener(event, updateActivity, true);
      });
    };
  }, [user, isClient]);

  const login = async (username: string, password: string) => {
    try {
      console.log("Auth context login called with:", { username, password });

      if (!isClient) {
        console.log("Not on client side, returning false");
        return false;
      }

      // Get login attempts from localStorage
      const loginAttempts = JSON.parse(
        localStorage.getItem("loginAttempts") || "{}"
      );

      const now = Date.now();
      const userAttempts = loginAttempts[username] || {
        count: 0,
        lastAttempt: 0,
      };

      // Check if user is locked out
      if (userAttempts.count >= 5) {
        const timeLeft = Math.ceil(
          (userAttempts.lastAttempt + 1 * 60 * 1000 - now) / 1000 / 60
        );
        if (timeLeft > 0) {
          console.log("User locked out, time left:", timeLeft, "minutes");
          // Temporarily disable lockout for testing
          console.log("Lockout disabled for testing - allowing login attempt");
          // return false; // Commented out to disable lockout
        }
        // Reset attempts after lockout period
        delete loginAttempts[username];
        userAttempts.count = 0;
      }

      // Convert username to email format
      const email = username.includes("@")
        ? username
        : `${username}@school.edu`;

      console.log("Converted username to email:", email);

      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: email, password }),
      });

      const data = await response.text();
      console.log("Login API response body:", data);

      let parsedData;
      try {
        parsedData = JSON.parse(data);
      } catch (e) {
        console.error("Failed to parse response as JSON:", e);
        return false;
      }

      if (parsedData.success && parsedData.data && parsedData.data.user) {
        console.log("Login successful, setting user:", parsedData.data.user);
        setUser(parsedData.data.user);
        setLastActivity(Date.now());

        // Store session token securely
        if (parsedData.data.token) {
          sessionStorage.setItem("authToken", parsedData.data.token);
        }

        // Reset login attempts on success
        delete loginAttempts[username];
        localStorage.setItem("loginAttempts", JSON.stringify(loginAttempts));

        return true;
      } else {
        console.log("Login failed:", parsedData);
        // Increment failed attempts
        userAttempts.count += 1;
        userAttempts.lastAttempt = now;
        loginAttempts[username] = userAttempts;
        localStorage.setItem("loginAttempts", JSON.stringify(loginAttempts));

        return false;
      }
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setLastActivity(0);

    // Clear session data
    if (isClient) {
      sessionStorage.removeItem("authToken");
      localStorage.removeItem("user");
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

      if (userData) {
        try {
          const user = JSON.parse(userData);
          setUser(user);
          setLastActivity(Date.now());
        } catch (error) {
          console.error("Error parsing user data:", error);
          localStorage.removeItem("user");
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
