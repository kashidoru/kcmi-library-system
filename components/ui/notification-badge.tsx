"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NotificationBadgeProps {
  count: number;
  className?: string;
  variant?: "default" | "destructive" | "outline" | "secondary";
}

export function NotificationBadge({
  count,
  className,
  variant = "destructive",
}: NotificationBadgeProps) {
  if (count <= 0) return null;

  return (
    <Badge
      variant={variant}
      className={cn(
        "absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs font-bold rounded-full",
        className
      )}
    >
      {count > 99 ? "99+" : count}
    </Badge>
  );
}
