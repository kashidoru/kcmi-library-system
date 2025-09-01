"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { performanceMonitor } from "@/lib/loading-optimizer";

interface LoadingState {
  isLoading: boolean;
  progress: number;
  message: string;
  startTime: number;
}

interface LoadingContextType {
  loadingState: LoadingState;
  startLoading: (message?: string) => void;
  updateProgress: (progress: number) => void;
  stopLoading: () => void;
  setMessage: (message: string) => void;
  isSlowLoading: boolean;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [loadingState, setLoadingState] = useState<LoadingState>({
    isLoading: false,
    progress: 0,
    message: "Loading...",
    startTime: 0,
  });

  const [isSlowLoading, setIsSlowLoading] = useState(false);

  const startLoading = useCallback((message: string = "Loading...") => {
    const startTime = Date.now();
    setLoadingState({
      isLoading: true,
      progress: 0,
      message,
      startTime,
    });

    // Check for slow loading after 2 seconds
    const slowLoadingTimer = setTimeout(() => {
      setIsSlowLoading(true);
    }, 2000);

    // Auto-stop loading after 3 seconds (requirement)
    const autoStopTimer = setTimeout(() => {
      stopLoading();
    }, 3000);

    return () => {
      clearTimeout(slowLoadingTimer);
      clearTimeout(autoStopTimer);
    };
  }, []);

  const updateProgress = useCallback((progress: number) => {
    setLoadingState((prev) => ({
      ...prev,
      progress: Math.min(100, Math.max(0, progress)),
    }));
  }, []);

  const stopLoading = useCallback(() => {
    setLoadingState((prev) => ({
      ...prev,
      isLoading: false,
      progress: 100,
    }));
    setIsSlowLoading(false);
  }, []);

  const setMessage = useCallback((message: string) => {
    setLoadingState((prev) => ({
      ...prev,
      message,
    }));
  }, []);

  // Performance monitoring
  useEffect(() => {
    if (loadingState.isLoading) {
      const stopTimer = performanceMonitor.startTimer("global-loading");

      return () => {
        stopTimer();
      };
    }
  }, [loadingState.isLoading]);

  // Auto-progress simulation for better UX
  useEffect(() => {
    if (loadingState.isLoading && loadingState.progress < 90) {
      const progressInterval = setInterval(() => {
        setLoadingState((prev) => ({
          ...prev,
          progress: Math.min(90, prev.progress + Math.random() * 10),
        }));
      }, 200);

      return () => clearInterval(progressInterval);
    }
  }, [loadingState.isLoading, loadingState.progress]);

  const value: LoadingContextType = {
    loadingState,
    startLoading,
    updateProgress,
    stopLoading,
    setMessage,
    isSlowLoading,
  };

  return (
    <LoadingContext.Provider value={value}>{children}</LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error("useLoading must be used within a LoadingProvider");
  }
  return context;
}

// Hook for component-specific loading with optimization
export function useComponentLoading(
  isLoading: boolean,
  message?: string,
  autoStopDelay: number = 3000
) {
  const { startLoading, stopLoading, setMessage } = useLoading();
  const [localLoading, setLocalLoading] = useState(false);

  useEffect(() => {
    if (isLoading && !localLoading) {
      setLocalLoading(true);
      startLoading(message);
    } else if (!isLoading && localLoading) {
      setLocalLoading(false);
      stopLoading();
    }
  }, [isLoading, localLoading, message, startLoading, stopLoading]);

  useEffect(() => {
    if (message) {
      setMessage(message);
    }
  }, [message, setMessage]);

  // Auto-stop loading after delay
  useEffect(() => {
    if (localLoading) {
      const timer = setTimeout(() => {
        setLocalLoading(false);
        stopLoading();
      }, autoStopDelay);

      return () => clearTimeout(timer);
    }
  }, [localLoading, autoStopDelay, stopLoading]);

  return { localLoading };
}
