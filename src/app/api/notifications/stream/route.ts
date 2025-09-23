import { NextRequest } from 'next/server';
import { getEventBus, EVENT_NAMES } from '@/lib/event-bus';

export const runtime = 'nodejs';

export async function GET(_request: NextRequest) {
  const encoder = new TextEncoder();
  const bus = getEventBus();

  const stream = new ReadableStream({
    start(controller) {
      const write = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      // Send a comment to keep connections alive
      const keepAlive = setInterval(() => {
        controller.enqueue(encoder.encode(`: keep-alive\n\n`));
      }, 25000);

      const handler = (payload: unknown) => write({ event: EVENT_NAMES.NotificationCreated, payload });
      bus.on(EVENT_NAMES.NotificationCreated, handler);

      // Initial hello event
      write({ event: 'connected', ts: Date.now() });

      controller.enqueue(encoder.encode(`retry: 5000\n\n`));

      return () => {
        clearInterval(keepAlive);
        bus.off(EVENT_NAMES.NotificationCreated, handler);
      };
    },
    cancel() {},
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      // CORS to allow deployed dashboard origins
      'Access-Control-Allow-Origin': '*',
    },
  });
}


