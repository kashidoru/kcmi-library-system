Requests Hub (Unified Reservations, Renewals, and Book Requests)

Overview

- A new module `components/modules/requests-hub.tsx` wraps existing `BookReservations` and `BookRequests` UIs under tabs.
- All APIs are unchanged. We only composed existing components.
- Old routes still work: selecting `book-reservations` or `book-requests` in the dashboard loads the hub with the relevant tab.

Navigation

- Sidebar now has a single entry: `Requests (Reservations & Requests)`.
- Direct links remain compatible:
  - `?module=book-reservations` → hub with Reservations tab
  - `?module=book-requests` → hub with Requests tab

Files

- `components/modules/requests-hub.tsx` (new)
- `src/app/dashboard/page.tsx` (routes now map both old modules to RequestsHub)
- `components/sidebar.tsx` (single sidebar item for Requests)

APIs (unchanged)

- Reservations: `GET/POST/PATCH /api/book-reservations` and related endpoints
- Renewals: `GET/PATCH /api/renewal-requests`
- Book Requests: `GET/POST/PATCH /api/book-requests`

Frontend Behavior

- The Reservations tab continues to include renewals UI inside `BookReservations`.
- The Requests tab renders the existing `BookRequests` table.
- No props or data contracts changed; existing filters/search/export still work.

How to access

- Open Dashboard → Requests (Reservations & Requests)
- Or navigate via URL params as above.

Rollout notes

- No DB migrations.
- No API changes.
- If you had bookmarks to the separate modules, they still route correctly via the hub.
