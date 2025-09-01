// Loading optimization utilities to achieve <3 second loading requirement

export interface LoadingConfig {
  timeout: number; // Maximum time to show skeleton (in ms)
  minDisplayTime: number; // Minimum time to show skeleton (in ms)
  fadeOutDuration: number; // Fade out animation duration (in ms)
}

export const DEFAULT_LOADING_CONFIG: LoadingConfig = {
  timeout: 3000, // 3 seconds max
  minDisplayTime: 300, // 300ms minimum
  fadeOutDuration: 200, // 200ms fade out
};

export class LoadingOptimizer {
  private config: LoadingConfig;
  private startTime: number = 0;
  private minDisplayTimer: NodeJS.Timeout | null = null;
  private timeoutTimer: NodeJS.Timeout | null = null;

  constructor(config: Partial<LoadingConfig> = {}) {
    this.config = { ...DEFAULT_LOADING_CONFIG, ...config };
  }

  start() {
    this.startTime = Date.now();
    
    // Set minimum display time
    this.minDisplayTimer = setTimeout(() => {
      this.minDisplayTimer = null;
    }, this.config.minDisplayTime);

    // Set maximum timeout
    this.timeoutTimer = setTimeout(() => {
      this.timeoutTimer = null;
    }, this.config.timeout);
  }

  canHide(): boolean {
    const elapsed = Date.now() - this.startTime;
    
    // Can hide if minimum time has passed AND timeout has been reached
    return elapsed >= this.config.minDisplayTime && this.timeoutTimer === null;
  }

  cleanup() {
    if (this.minDisplayTimer) {
      clearTimeout(this.minDisplayTimer);
      this.minDisplayTimer = null;
    }
    if (this.timeoutTimer) {
      clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
  }

  getElapsedTime(): number {
    return Date.now() - this.startTime;
  }
}

// React hook for optimized loading states
export function useOptimizedLoading(config?: Partial<LoadingConfig>) {
  const [isLoading, setIsLoading] = useState(true);
  const [shouldShowSkeleton, setShouldShowSkeleton] = useState(true);
  const optimizerRef = useRef<LoadingOptimizer | null>(null);

  useEffect(() => {
    optimizerRef.current = new LoadingOptimizer(config);
    optimizerRef.current.start();
  }, [config]);

  const stopLoading = useCallback(() => {
    if (optimizerRef.current) {
      optimizerRef.current.cleanup();
    }
    
    // Hide skeleton immediately
    setShouldShowSkeleton(false);
    
    // Hide loading after fade out
    setTimeout(() => {
      setIsLoading(false);
    }, config?.fadeOutDuration || 200);
  }, [config?.fadeOutDuration]);

  const checkTimeout = useCallback(() => {
    if (optimizerRef.current?.canHide()) {
      stopLoading();
    }
  }, [stopLoading]);

  useEffect(() => {
    const interval = setInterval(checkTimeout, 100);
    return () => clearInterval(interval);
  }, [checkTimeout]);

  return {
    isLoading,
    shouldShowSkeleton,
    stopLoading,
    elapsedTime: optimizerRef.current?.getElapsedTime() || 0,
  };
}

// Performance monitoring utilities
export class PerformanceMonitor {
  private metrics: Map<string, number[]> = new Map();

  startTimer(name: string): () => void {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      if (!this.metrics.has(name)) {
        this.metrics.set(name, []);
      }
      this.metrics.get(name)!.push(duration);
      
      // Log slow operations (>1 second)
      if (duration > 1000) {
        console.warn(`Slow operation detected: ${name} took ${duration.toFixed(2)}ms`);
      }
    };
  }

  getAverageTime(name: string): number {
    const times = this.metrics.get(name);
    if (!times || times.length === 0) return 0;
    return times.reduce((a, b) => a + b, 0) / times.length;
  }

  getSlowestOperations(threshold: number = 1000): Array<{ name: string; avgTime: number }> {
    const slow: Array<{ name: string; avgTime: number }> = [];
    
    for (const [name, times] of this.metrics) {
      const avgTime = this.getAverageTime(name);
      if (avgTime > threshold) {
        slow.push({ name, avgTime });
      }
    }
    
    return slow.sort((a, b) => b.avgTime - a.avgTime);
  }

  reset() {
    this.metrics.clear();
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Import React hooks
import { useState, useEffect, useRef, useCallback } from 'react';
