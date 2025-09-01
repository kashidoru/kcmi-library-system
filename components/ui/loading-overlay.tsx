"use client";

import { useLoading } from "@/components/providers/loading-provider";
import { Skeleton } from "./skeleton";
import { Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function LoadingOverlay() {
  const { loadingState, isSlowLoading } = useLoading();

  if (!loadingState.isLoading) {
    return null;
  }

  const elapsedSeconds = Math.floor(
    (Date.now() - loadingState.startTime) / 1000
  );
  const isNearTimeout = elapsedSeconds >= 2;

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center">
      <div className="bg-card border rounded-lg p-8 max-w-md w-full mx-4 shadow-xl">
        <div className="text-center space-y-4">
          {/* Loading Icon */}
          <div className="relative">
            {isNearTimeout ? (
              <AlertCircle className="h-12 w-12 text-orange-500 mx-auto animate-pulse" />
            ) : (
              <Loader2 className="h-12 w-12 text-primary mx-auto animate-spin" />
            )}
          </div>

          {/* Message */}
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-foreground">
              {loadingState.message}
            </h3>
            {isSlowLoading && (
              <p className="text-sm text-muted-foreground">
                This is taking longer than expected...
              </p>
            )}
            {isNearTimeout && (
              <p className="text-sm text-orange-600 font-medium">
                Auto-completing in {3 - elapsedSeconds} seconds
              </p>
            )}
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Progress</span>
              <span>{Math.round(loadingState.progress)}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={cn(
                  "h-2 rounded-full transition-all duration-300 ease-out",
                  isNearTimeout ? "bg-orange-500" : "bg-primary"
                )}
                style={{ width: `${loadingState.progress}%` }}
              />
            </div>
          </div>

          {/* Time Elapsed */}
          <div className="text-xs text-muted-foreground">
            {elapsedSeconds}s elapsed
          </div>
        </div>
      </div>
    </div>
  );
}

// Component for showing loading states in specific areas
export function LoadingArea({
  isLoading,
  children,
  fallback = <Skeleton className="h-32 w-full" />,
  className,
}: {
  isLoading: boolean;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  className?: string;
}) {
  if (isLoading) {
    return <div className={cn("animate-pulse", className)}>{fallback}</div>;
  }

  return <>{children}</>;
}

// Optimized loading spinner for small areas
export function LoadingSpinner({
  size = "default",
  className,
}: {
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const sizeClasses = {
    sm: "h-4 w-4",
    default: "h-6 w-6",
    lg: "h-8 w-8",
  };

  return (
    <Loader2
      className={cn("animate-spin text-primary", sizeClasses[size], className)}
    />
  );
}

// Skeleton wrapper with loading state
export function SkeletonWrapper({
  isLoading,
  children,
  skeleton,
  className,
}: {
  isLoading: boolean;
  children: React.ReactNode;
  skeleton: React.ReactNode;
  className?: string;
}) {
  if (isLoading) {
    return <div className={cn("animate-pulse", className)}>{skeleton}</div>;
  }

  return <>{children}</>;
}

// Loading button with skeleton state
export function LoadingButton({
  isLoading,
  children,
  loadingText = "Loading...",
  className,
  ...props
}: {
  isLoading: boolean;
  children: React.ReactNode;
  loadingText?: string;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2",
        isLoading && "opacity-70 cursor-not-allowed",
        className
      )}
      disabled={isLoading}
      {...props}
    >
      {isLoading && <LoadingSpinner size="sm" />}
      {isLoading ? loadingText : children}
    </button>
  );
}
