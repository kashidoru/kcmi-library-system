"use client";

import React from "react";
import { CheckCircle, Clock, AlertCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProgressStep {
  id: string;
  title: string;
  description: string;
  status: "completed" | "current" | "upcoming" | "error";
  icon?: React.ReactNode;
}

interface ProgressIndicatorProps {
  steps: ProgressStep[];
  className?: string;
  orientation?: "horizontal" | "vertical";
}

export function ProgressIndicator({
  steps,
  className,
  orientation = "horizontal",
}: ProgressIndicatorProps) {
  const getStepIcon = (step: ProgressStep) => {
    if (step.icon) return step.icon;

    switch (step.status) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "current":
        return <Clock className="w-5 h-5 text-blue-600" />;
      case "error":
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return (
          <div className="w-5 h-5 rounded-full border-2 border-gray-300" />
        );
    }
  };

  const getStepStyles = (step: ProgressStep) => {
    switch (step.status) {
      case "completed":
        return "text-green-600 border-green-600 bg-green-50";
      case "current":
        return "text-blue-600 border-blue-600 bg-blue-50";
      case "error":
        return "text-red-600 border-red-600 bg-red-50";
      default:
        return "text-gray-500 border-gray-300 bg-gray-50";
    }
  };

  if (orientation === "vertical") {
    return (
      <div className={cn("space-y-4", className)}>
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-start space-x-3">
            <div className="flex-shrink-0">{getStepIcon(step)}</div>
            <div className="flex-1 min-w-0">
              <div
                className={cn(
                  "text-sm font-medium",
                  step.status === "completed" && "text-green-600",
                  step.status === "current" && "text-blue-600",
                  step.status === "error" && "text-red-600",
                  step.status === "upcoming" && "text-gray-500"
                )}
              >
                {step.title}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                {step.description}
              </div>
            </div>
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "absolute left-2.5 top-8 w-0.5 h-8",
                  step.status === "completed" ? "bg-green-600" : "bg-gray-300"
                )}
              />
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("flex items-center justify-between", className)}>
      {steps.map((step, index) => (
        <div key={step.id} className="flex flex-col items-center space-y-2">
          <div
            className={cn(
              "flex items-center justify-center w-10 h-10 rounded-full border-2",
              getStepStyles(step)
            )}
          >
            {getStepIcon(step)}
          </div>
          <div className="text-center max-w-32">
            <div
              className={cn(
                "text-sm font-medium",
                step.status === "completed" && "text-green-600",
                step.status === "current" && "text-blue-600",
                step.status === "error" && "text-red-600",
                step.status === "upcoming" && "text-gray-500"
              )}
            >
              {step.title}
            </div>
            <div className="text-xs text-gray-600 mt-1">{step.description}</div>
          </div>
          {index < steps.length - 1 && (
            <div
              className={cn(
                "absolute top-5 left-1/2 w-full h-0.5 -z-10",
                step.status === "completed" ? "bg-green-600" : "bg-gray-300"
              )}
              style={{ transform: "translateX(50%)" }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// Predefined progress configurations for common workflows
export const RESERVATION_PROGRESS_STEPS = {
  ACTIVE: [
    {
      id: "requested",
      title: "Requested",
      description: "Reservation submitted",
      status: "completed" as const,
    },
    {
      id: "waiting",
      title: "Waiting",
      description: "Waiting for book availability",
      status: "current" as const,
    },
    {
      id: "ready",
      title: "Ready",
      description: "Book ready for pickup",
      status: "upcoming" as const,
    },
    {
      id: "fulfilled",
      title: "Completed",
      description: "Book borrowed successfully",
      status: "upcoming" as const,
    },
  ],
  READY: [
    {
      id: "requested",
      title: "Requested",
      description: "Reservation submitted",
      status: "completed" as const,
    },
    {
      id: "waiting",
      title: "Waiting",
      description: "Waiting for book availability",
      status: "completed" as const,
    },
    {
      id: "ready",
      title: "Ready",
      description: "Book ready for pickup",
      status: "current" as const,
    },
    {
      id: "fulfilled",
      title: "Completed",
      description: "Book borrowed successfully",
      status: "upcoming" as const,
    },
  ],
  FULFILLED: [
    {
      id: "requested",
      title: "Requested",
      description: "Reservation submitted",
      status: "completed" as const,
    },
    {
      id: "waiting",
      title: "Waiting",
      description: "Waiting for book availability",
      status: "completed" as const,
    },
    {
      id: "ready",
      title: "Ready",
      description: "Book ready for pickup",
      status: "completed" as const,
    },
    {
      id: "fulfilled",
      title: "Completed",
      description: "Book borrowed successfully",
      status: "completed" as const,
    },
  ],
  CANCELLED: [
    {
      id: "requested",
      title: "Requested",
      description: "Reservation submitted",
      status: "completed" as const,
    },
    {
      id: "cancelled",
      title: "Cancelled",
      description: "Reservation was cancelled",
      status: "error" as const,
    },
  ],
};

export const BORROW_REQUEST_PROGRESS_STEPS = {
  PENDING: [
    {
      id: "submitted",
      title: "Submitted",
      description: "Borrow request submitted",
      status: "completed" as const,
    },
    {
      id: "review",
      title: "Under Review",
      description: "Librarian reviewing request",
      status: "current" as const,
    },
    {
      id: "approved",
      title: "Approved",
      description: "Request approved by librarian",
      status: "upcoming" as const,
    },
    {
      id: "pickup",
      title: "Ready for Pickup",
      description: "Book ready for collection",
      status: "upcoming" as const,
    },
    {
      id: "borrowed",
      title: "Borrowed",
      description: "Book successfully borrowed",
      status: "upcoming" as const,
    },
  ],
  APPROVED: [
    {
      id: "submitted",
      title: "Submitted",
      description: "Borrow request submitted",
      status: "completed" as const,
    },
    {
      id: "review",
      title: "Under Review",
      description: "Librarian reviewing request",
      status: "completed" as const,
    },
    {
      id: "approved",
      title: "Approved",
      description: "Request approved by librarian",
      status: "current" as const,
    },
    {
      id: "pickup",
      title: "Ready for Pickup",
      description: "Book ready for collection",
      status: "upcoming" as const,
    },
    {
      id: "borrowed",
      title: "Borrowed",
      description: "Book successfully borrowed",
      status: "upcoming" as const,
    },
  ],
  READY_FOR_PICKUP: [
    {
      id: "submitted",
      title: "Submitted",
      description: "Borrow request submitted",
      status: "completed" as const,
    },
    {
      id: "review",
      title: "Under Review",
      description: "Librarian reviewing request",
      status: "completed" as const,
    },
    {
      id: "approved",
      title: "Approved",
      description: "Request approved by librarian",
      status: "completed" as const,
    },
    {
      id: "pickup",
      title: "Ready for Pickup",
      description: "Book ready for collection",
      status: "current" as const,
    },
    {
      id: "borrowed",
      title: "Borrowed",
      description: "Book successfully borrowed",
      status: "upcoming" as const,
    },
  ],
  REJECTED: [
    {
      id: "submitted",
      title: "Submitted",
      description: "Borrow request submitted",
      status: "completed" as const,
    },
    {
      id: "review",
      title: "Under Review",
      description: "Librarian reviewing request",
      status: "completed" as const,
    },
    {
      id: "rejected",
      title: "Rejected",
      description: "Request was rejected",
      status: "error" as const,
    },
  ],
  CANCELLED: [
    {
      id: "submitted",
      title: "Submitted",
      description: "Borrow request submitted",
      status: "completed" as const,
    },
    {
      id: "cancelled",
      title: "Cancelled",
      description: "Request was cancelled",
      status: "error" as const,
    },
  ],
  COMPLETED: [
    {
      id: "submitted",
      title: "Submitted",
      description: "Borrow request submitted",
      status: "completed" as const,
    },
    {
      id: "review",
      title: "Under Review",
      description: "Librarian reviewing request",
      status: "completed" as const,
    },
    {
      id: "approved",
      title: "Approved",
      description: "Request approved by librarian",
      status: "completed" as const,
    },
    {
      id: "pickup",
      title: "Ready for Pickup",
      description: "Book ready for collection",
      status: "completed" as const,
    },
    {
      id: "borrowed",
      title: "Borrowed",
      description: "Book successfully borrowed",
      status: "completed" as const,
    },
  ],
};

export default ProgressIndicator;
