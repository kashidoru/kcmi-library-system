"use client";

import { useEffect, useRef, useState } from 'react';
import { performanceMonitor } from '@/lib/loading-optimizer';

interface PerformanceMetrics {
  loadTime: number;
  renderTime: number;
  isOptimized: boolean;
  suggestions: string[];
}

interface PerformanceOptimizerProps {
  children: React.ReactNode;
  targetLoadTime?: number; // Target load time in ms (default: 3000)
  onMetrics?: (metrics: PerformanceMetrics) => void;
}

export function PerformanceOptimizer({ 
  children, 
  targetLoadTime = 3000,
  onMetrics 
}: PerformanceOptimizerProps) {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const startTime = useRef<number>(0);
  const renderStartTime = useRef<number>(0);

  useEffect(() => {
    startTime.current = performance.now();
    
    // Start performance monitoring
    const stopTimer = performanceMonitor.startTimer('component-load');
    
    return () => {
      stopTimer();
    };
  }, []);

  useEffect(() => {
    renderStartTime.current = performance.now();
    
    // Measure render time
    const measureRender = () => {
      const renderTime = performance.now() - renderStartTime.current;
      const loadTime = performance.now() - startTime.current;
      
      const isOptimized = loadTime <= targetLoadTime;
      const suggestions: string[] = [];
      
      if (loadTime > targetLoadTime) {
        suggestions.push(`Target load time: ${targetLoadTime}ms, Actual: ${loadTime.toFixed(0)}ms`);
        
        if (loadTime > 5000) {
          suggestions.push('Consider implementing code splitting');
          suggestions.push('Optimize database queries');
          suggestions.push('Implement caching strategies');
        } else if (loadTime > 4000) {
          suggestions.push('Optimize component rendering');
          suggestions.push('Reduce bundle size');
        }
      }
      
      const newMetrics: PerformanceMetrics = {
        loadTime,
        renderTime,
        isOptimized,
        suggestions
      };
      
      setMetrics(newMetrics);
      onMetrics?.(newMetrics);
      
      // Log performance data
      if (!isOptimized) {
        console.warn('Performance target not met:', newMetrics);
      } else {
        console.log('Performance target met:', newMetrics);
      }
    };
    
    // Use requestAnimationFrame to measure after render
    requestAnimationFrame(measureRender);
  }, [targetLoadTime, onMetrics]);

  return (
    <>
      {children}
      {process.env.NODE_ENV === 'development' && metrics && (
        <div className="fixed bottom-4 right-4 bg-black/80 text-white p-3 rounded-lg text-xs font-mono z-50">
          <div className="space-y-1">
            <div className={metrics.isOptimized ? 'text-green-400' : 'text-red-400'}>
              Load: {metrics.loadTime.toFixed(0)}ms
            </div>
            <div>Render: {metrics.renderTime.toFixed(0)}ms</div>
            {metrics.suggestions.length > 0 && (
              <div className="text-yellow-400">
                {metrics.suggestions[0]}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// Hook for measuring component performance
export function usePerformanceMeasurement(componentName: string, targetTime = 3000) {
  const [loadTime, setLoadTime] = useState<number>(0);
  const [isOptimized, setIsOptimized] = useState<boolean>(false);
  const startTime = useRef<number>(0);

  useEffect(() => {
    startTime.current = performance.now();
    
    const stopTimer = performanceMonitor.startTimer(componentName);
    
    return () => {
      stopTimer();
      const endTime = performance.now();
      const duration = endTime - startTime.current;
      
      setLoadTime(duration);
      setIsOptimized(duration <= targetTime);
      
      if (duration > targetTime) {
        console.warn(`${componentName} took ${duration.toFixed(0)}ms (target: ${targetTime}ms)`);
      }
    };
  }, [componentName, targetTime]);

  return { loadTime, isOptimized };
}

// Component for lazy loading with performance tracking
export function LazyLoadOptimizer({ 
  children, 
  fallback,
  threshold = 0.1,
  rootMargin = '50px'
}: {
  children: React.ReactNode;
  fallback: React.ReactNode;
  threshold?: number;
  rootMargin?: string;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasLoaded) {
          setIsVisible(true);
          setHasLoaded(true);
          
          // Start performance measurement
          performanceMonitor.startTimer('lazy-load')();
        }
      },
      { threshold, rootMargin }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [threshold, rootMargin, hasLoaded]);

  return (
    <div ref={ref}>
      {isVisible ? children : fallback}
    </div>
  );
}

// Preload component for critical resources
export function PreloadResources({ 
  resources 
}: {
  resources: Array<{ href: string; as?: string; type?: string }>
}) {
  useEffect(() => {
    resources.forEach(({ href, as, type }) => {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.href = href;
      if (as) link.as = as;
      if (type) link.type = type;
      document.head.appendChild(link);
    });
  }, [resources]);

  return null;
}

// Bundle analyzer component (development only)
export function BundleAnalyzer() {
  const [bundleSize, setBundleSize] = useState<number | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      // Simulate bundle size measurement
      const measureBundleSize = () => {
        const scripts = document.querySelectorAll('script[src]');
        let totalSize = 0;
        
        scripts.forEach(script => {
          const src = script.getAttribute('src');
          if (src && src.includes('chunk')) {
            totalSize += 100; // Simulated size
          }
        });
        
        setBundleSize(totalSize);
      };
      
      measureBundleSize();
    }
  }, []);

  if (process.env.NODE_ENV !== 'development' || !bundleSize) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 bg-blue-900/80 text-white p-2 rounded text-xs">
      Bundle: ~{bundleSize}KB
    </div>
  );
}
