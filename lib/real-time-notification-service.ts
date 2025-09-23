"use client";

export interface ModuleNotificationCounts {
  borrowRequests: number;
  renewals: number;
  reservations: number;
  teacherRequests: number;
  reports: number;
  lostDamaged: number;
}

export class RealTimeNotificationService {
  private static instance: RealTimeNotificationService;
  private listeners: Set<(counts: ModuleNotificationCounts) => void> = new Set();
  private intervalId: NodeJS.Timeout | null = null;
  private lastFetchTime: Date = new Date();
  private lastCounts: ModuleNotificationCounts | null = null;
  private lastRefreshAt = 0;

  private constructor() {}

  static getInstance(): RealTimeNotificationService {
    if (!RealTimeNotificationService.instance) {
      RealTimeNotificationService.instance = new RealTimeNotificationService();
    }
    return RealTimeNotificationService.instance;
  }

  // Subscribe to notification updates
  subscribe(listener: (counts: ModuleNotificationCounts) => void): () => void {
    this.listeners.add(listener);
    
    // Start polling if this is the first subscriber
    if (this.listeners.size === 1) {
      this.startPolling();
    }

    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stopPolling();
      }
    };
  }

  // Start polling for new notifications
  private startPolling(): void {
    // Keep a very slow safety poll as fallback (once per 2 minutes)
    this.intervalId = setInterval(async () => {
      try {
        await this.fetchNotificationCounts();
      } catch (error) {
        console.error('Error fetching notification counts:', error);
      }
    }, 120000);
  }

  // Stop polling
  private stopPolling(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // Fetch notification counts for each module
  private async fetchNotificationCounts(): Promise<void> {
    try {
      const [borrowRequests, renewals, reservations, teacherRequests, reports, lostDamaged] = await Promise.all([
        this.fetchModuleCount('borrow-requests'),
        this.fetchModuleCount('renewals'),
        this.fetchModuleCount('reservations'),
        this.fetchModuleCount('teacher-requests'),
        this.fetchModuleCount('reports'),
        this.fetchModuleCount('lost-damaged')
      ]);

      const counts: ModuleNotificationCounts = {
        borrowRequests,
        renewals,
        reservations,
        teacherRequests,
        reports,
        lostDamaged
      };

      // Only notify listeners if counts actually changed to avoid UI re-renders
      const changed = JSON.stringify(this.lastCounts) !== JSON.stringify(counts);
      this.lastCounts = counts;
      if (changed) {
        this.listeners.forEach(listener => listener(counts));
      }
    } catch (error) {
      // Swallow errors to avoid noisy logs and UI thrash
    }
  }

  // Fetch count for a specific module
  private async fetchModuleCount(module: string): Promise<number> {
    try {
      const response = await fetch(`/api/notifications/count?module=${module}&target=admin&read=false`);
      if (response.ok) {
        const data = await response.json();
        return data.count || 0;
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  // Force refresh notification counts
  async refresh(): Promise<void> {
    // Debounce frequent refresh calls (SSE bursts)
    const now = Date.now();
    if (now - this.lastRefreshAt < 500) return;
    this.lastRefreshAt = now;
    await this.fetchNotificationCounts();
  }

  // Mark notifications as read for a specific module
  async markModuleAsRead(module: string): Promise<void> {
    try {
      await fetch('/api/notifications/mark-module-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ module })
      });
      
      // Refresh counts after marking as read
      await this.refresh();
    } catch (error) {
      console.error(`Error marking ${module} as read:`, error);
    }
  }
}
