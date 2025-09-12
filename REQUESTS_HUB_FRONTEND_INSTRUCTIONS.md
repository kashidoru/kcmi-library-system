# Requests Hub (Unified Book Requests + Reservations) – Frontend Instructions

This doc covers only the new UI wrapper. No API changes.

## What was added
- `components/modules/requests-hub.tsx` – wrapper with two tabs:
  - Books → renders `BookRequests`
  - Copies → renders `BookReservations` (reservations + renewals)

## How to use
```tsx
import RequestsHub from "@/components/modules/requests-hub";

export default function Page() {
  return <RequestsHub />;
}
```

Optional routing hook-up (if you switch modules via query):
```tsx
if (module === "requests-hub") {
  return <RequestsHub />;
}
```

## Behavior
- Books tab: same features as current `BookRequests`.
- Copies tab: same features as current `BookReservations`.
- No backend edits; all existing APIs remain intact.

## Notes
- Tabs mirror your UI: Books | Copies.
- Keep existing routes/permissions; this is a thin UI wrapper.
