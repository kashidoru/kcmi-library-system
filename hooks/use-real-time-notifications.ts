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

    // Initial fetch
    service.refresh();

    return () => {
      unsubscribe();
      setIsConnected(false);
    };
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
