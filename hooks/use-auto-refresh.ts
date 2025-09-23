"use client";

import { useEffect, useRef } from 'react';

interface UseAutoRefreshOptions {
  interval?: number; // in milliseconds
  enabled?: boolean;
  onRefresh?: () => void | Promise<void>;
}

export function useAutoRefresh({
  interval = 30000, // 30 seconds default
  enabled = true,
  onRefresh
}: UseAutoRefreshOptions = {}) {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isRefreshingRef = useRef(false);

  useEffect(() => {
    if (!enabled || !onRefresh) return;

    const startInterval = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      intervalRef.current = setInterval(async () => {
        if (isRefreshingRef.current) return;
        
        try {
          isRefreshingRef.current = true;
          await onRefresh();
        } catch (error) {
          console.error('Auto-refresh error:', error);
        } finally {
          isRefreshingRef.current = false;
        }
      }, interval);
    };

    startInterval();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [interval, enabled, onRefresh]);

  const manualRefresh = async () => {
    if (isRefreshingRef.current || !onRefresh) return;
    
    try {
      isRefreshingRef.current = true;
      await onRefresh();
    } catch (error) {
      console.error('Manual refresh error:', error);
    } finally {
      isRefreshingRef.current = false;
    }
  };

  return {
    manualRefresh,
    isRefreshing: isRefreshingRef.current
  };
}
