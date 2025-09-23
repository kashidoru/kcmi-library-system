"use client";

import { useState, useEffect } from 'react';
import { RealTimeNotificationService, ModuleNotificationCounts } from '@/lib/real-time-notification-service';

export function useRealTimeNotifications() {
  const [notificationCounts, setNotificationCounts] = useState<ModuleNotificationCounts>({
    borrowRequests: 0,
    renewals: 0,
    reservations: 0,
    teacherRequests: 0,
    reports: 0,
    lostDamaged: 0
  });

  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const service = RealTimeNotificationService.getInstance();
    
    const unsubscribe = service.subscribe((counts) => {
      setNotificationCounts(counts);
      setIsConnected(true);
    });

    // Switch to server-sent events for push updates; keep single initial refresh
    service.refresh();
    try {
      const ev = new EventSource('/api/notifications/stream');
      ev.onmessage = () => {
        // Push event from server - refresh counts on demand
        service.refresh();
      };
      ev.onerror = () => {
        // If SSE fails, RealTimeNotificationService polling will still work
      };
      (window as any).__notif_sse = ev;
      setIsConnected(true);
      return () => {
        unsubscribe();
        try { ev.close(); } catch {}
        setIsConnected(false);
      };
    } catch {
      // Fallback to existing polling only
      return () => {
        unsubscribe();
        setIsConnected(false);
      };
    }
  }, []);

  const markModuleAsRead = async (module: string) => {
    const service = RealTimeNotificationService.getInstance();
    await service.markModuleAsRead(module);
  };

  const refresh = async () => {
    const service = RealTimeNotificationService.getInstance();
    await service.refresh();
  };

  return {
    notificationCounts,
    isConnected,
    markModuleAsRead,
    refresh
  };
}
