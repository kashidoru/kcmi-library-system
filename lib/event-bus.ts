// Simple process-wide event bus for server-side notifications
// Note: This uses a lazy singleton pattern to avoid multiple instances in hot reloads

import { EventEmitter } from "events";

class GlobalEventBus {
  private static instance: EventEmitter | null = null;

  static get(): EventEmitter {
    if (!GlobalEventBus.instance) {
      GlobalEventBus.instance = new EventEmitter();
      // Increase max listeners to avoid warnings in dev with multiple connections
      GlobalEventBus.instance.setMaxListeners(100);
    }
    return GlobalEventBus.instance;
  }
}

export type NotificationCreatedEvent = {
  id: string;
  type: string;
  module: string;
  target?: string;
  timestamp: string;
};

export const EVENT_NAMES = {
  NotificationCreated: "notification-created",
  ReservationUpdated: "reservation-updated",
} as const;

export function getEventBus(): EventEmitter {
  return GlobalEventBus.get();
}


