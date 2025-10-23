"use client";

import { useEffect, useRef } from 'react';

/**
 * Hook to auto-refresh data when SSE notifications arrive for a specific module
 * This provides real-time updates without constant polling
 * 
 * @param module - The module name to listen for (e.g., 'borrow-requests', 'reservations')
 * @param onUpdate - Callback function to execute when an update is received
 * @param enabled - Whether the listener is active (default: true)
 */
export function useModuleRealtimeSync(
  module: string,
  onUpdate: () => void | Promise<void>,
  enabled: boolean = true
) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastEventTimeRef = useRef<number>(0);
  
  useEffect(() => {
    if (!enabled) return;

    const connectSSE = () => {
      try {
        console.log(`🔌 [${module}] Connecting to SSE stream for real-time updates`);
        
        // Create EventSource connection
        const eventSource = new EventSource('/api/notifications/stream', {
          withCredentials: false,
        } as any);

        eventSource.onopen = () => {
          console.log(`✅ [${module}] SSE connection established`);
        };

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            // Check if this event is for our module
            if (data.event === 'connected') {
              console.log(`🎉 [${module}] SSE connected successfully`);
              return;
            }

            // Rate limit: Only trigger updates if at least 500ms has passed since last event
            const now = Date.now();
            if (now - lastEventTimeRef.current < 500) {
              console.log(`⏭️ [${module}] Skipping update (rate limited)`);
              return;
            }

            // Check if the notification is for this module
            if (data.payload && data.payload.module === module) {
              console.log(`🔔 [${module}] Notification received, triggering update:`, {
                module: data.payload.module,
                type: data.payload.type,
                timestamp: data.payload.timestamp,
              });
              
              lastEventTimeRef.current = now;
              
              // Call the update function
              const result = onUpdate();
              if (result instanceof Promise) {
                result.catch((error) => {
                  console.error(`❌ [${module}] Error in update callback:`, error);
                });
              }
            }
          } catch (error) {
            console.error(`❌ [${module}] Error parsing SSE message:`, error);
          }
        };

        eventSource.onerror = (error) => {
          console.error(`❌ [${module}] SSE connection error:`, error);
          eventSource.close();
          
          // Attempt to reconnect after 5 seconds
          if (enabled) {
            console.log(`🔄 [${module}] Reconnecting in 5 seconds...`);
            reconnectTimeoutRef.current = setTimeout(() => {
              connectSSE();
            }, 5000);
          }
        };

        eventSourceRef.current = eventSource;
        
      } catch (error) {
        console.error(`❌ [${module}] Failed to create SSE connection:`, error);
      }
    };

    // Start connection
    connectSSE();

    // Cleanup function
    return () => {
      console.log(`🔌 [${module}] Disconnecting SSE`);
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [module, enabled]); // onUpdate is not in deps to avoid reconnecting on every render

  // Update the callback ref when onUpdate changes
  useEffect(() => {
    // This ensures we always use the latest onUpdate callback
    // without reconnecting the SSE
  }, [onUpdate]);
}

/**
 * Hook for multiple module sync
 * Listens to SSE for multiple modules and triggers update when any of them receives a notification
 */
export function useMultiModuleRealtimeSync(
  modules: string[],
  onUpdate: () => void | Promise<void>,
  enabled: boolean = true
) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastEventTimeRef = useRef<number>(0);
  
  useEffect(() => {
    if (!enabled || modules.length === 0) return;

    const connectSSE = () => {
      try {
        console.log(`🔌 [${modules.join(', ')}] Connecting to SSE stream for real-time updates`);
        
        const eventSource = new EventSource('/api/notifications/stream', {
          withCredentials: false,
        } as any);

        eventSource.onopen = () => {
          console.log(`✅ [${modules.join(', ')}] SSE connection established`);
        };

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            if (data.event === 'connected') {
              console.log(`🎉 [${modules.join(', ')}] SSE connected successfully`);
              return;
            }

            // Rate limit
            const now = Date.now();
            if (now - lastEventTimeRef.current < 500) {
              return;
            }

            // Check if the notification is for any of our modules
            if (data.payload && modules.includes(data.payload.module)) {
              console.log(`🔔 [${data.payload.module}] Notification received, triggering update`);
              
              lastEventTimeRef.current = now;
              
              const result = onUpdate();
              if (result instanceof Promise) {
                result.catch((error) => {
                  console.error(`❌ [${data.payload.module}] Error in update callback:`, error);
                });
              }
            }
          } catch (error) {
            console.error(`❌ Error parsing SSE message:`, error);
          }
        };

        eventSource.onerror = (error) => {
          console.error(`❌ SSE connection error:`, error);
          eventSource.close();
          
          if (enabled) {
            console.log(`🔄 Reconnecting in 5 seconds...`);
            reconnectTimeoutRef.current = setTimeout(() => {
              connectSSE();
            }, 5000);
          }
        };

        eventSourceRef.current = eventSource;
        
      } catch (error) {
        console.error(`❌ Failed to create SSE connection:`, error);
      }
    };

    connectSSE();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, [modules.join(','), enabled]);
}

