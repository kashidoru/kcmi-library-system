# Real-Time Synchronization Analysis & Test Report

## Executive Summary

This document analyzes the current real-time synchronization mechanism between the web and mobile platforms for status updates.

---

## Current Implementation

### Mobile App (React Native)

**Mechanism:** Polling-based synchronization using `StatusSync` utility

**Location:** `LibraryApplication-main/utils/StatusSync.js`

**Polling Interval:** Every 5 seconds (5000ms)

**What it syncs:**

- Borrowed books status
- Pending borrow requests status
- Reservations status
- Copy-specific statuses
- Book-specific statuses

**How it works:**

1. `StatusSync.startSync()` starts an interval that runs every 5 seconds
2. Every 5 seconds, it calls:
   - `ApiService.getUserBooks()` - Get borrowed books
   - `ApiService.getBorrowRequests()` - Get pending requests
   - `ApiService.getUserReservations()` - Get reservations
3. Extracts status information and notifies all listeners
4. Updates local AsyncStorage cache

**Pages using StatusSync:**

- `borrowing/my-books.jsx` - View borrowed books
- `book-catalog/index.jsx` - Browse books
- `borrowing/my-requests.jsx` - View borrow requests
- `fines/index.jsx` - View fines
- `book-catalog/details.jsx` - Book details
- `teacher-requests/index.jsx` - Teacher requests
- `recommendations/index.jsx` - Recommendations
- `overdue-fines/index.jsx` - Overdue fines

**Trigger mechanism:**

```javascript
// Most pages use useFocusEffect for refresh
useFocusEffect(
  useCallback(() => {
    loadRequests(); // Reload data when screen gains focus

    // Add listener to StatusSync
    StatusSync.addListener(handleSyncUpdate);
    StatusSync.startSync();

    return () => {
      StatusSync.removeListener(handleSyncUpdate);
      StatusSync.stopSync();
    };
  }, [])
);
```

---

### Web App (Next.js)

**Mechanism:** Server-Sent Events (SSE) + Fallback Polling

**Location:** `librarynext2/hooks/use-real-time-notifications.ts`

**SSE Stream:** `/api/notifications/stream`

**Fallback Polling:** Every 2 minutes (120000ms) as safety net

**What it syncs:**

- **Notification counts only** (borrowRequests, renewals, reservations, teacherRequests, reports, lostDamaged)
- **Does NOT auto-refresh data tables**

**How it works:**

1. Opens EventSource connection to `/api/notifications/stream`
2. Server sends keep-alive messages every 25 seconds
3. When a notification is created, server emits event via EventBus
4. SSE receives event and calls `service.refresh()` (rate-limited to 500ms)
5. Refresh fetches notification **counts** from `/api/notifications/count`
6. Updates notification badges in sidebar

**Pages using real-time notifications:**

- `components/sidebar.tsx` - Notification badges
- `src/app/dashboard/page.tsx` - Dashboard

**Data table refresh:**

```typescript
// Example: borrow-requests.tsx
useEffect(() => {
  fetchRequests(); // Manual fetch
}, [statusFilter, searchTerm]); // Only on filter/search change

// NO automatic refresh on data changes!
```

---

## Critical Issues Identified

### 🔴 Issue #1: Mobile App Constant Polling (Performance Problem)

**Problem:**

- Mobile app polls API **every 5 seconds** regardless of whether data has changed
- Unnecessary network requests waste battery and data
- Server load increases with more users

**Evidence:**

```javascript
// StatusSync.js line 12
static SYNC_INTERVAL = 5000; // 5 seconds - polls constantly
```

**Impact:**

- If user has app open for 1 hour: 720 API requests (3 APIs × 12 times/min × 60 min)
- With 100 users: 72,000 requests per hour
- Wastes mobile data and battery

**Recommendation:** Implement Server-Sent Events (SSE) or WebSockets for mobile

---

### 🔴 Issue #2: Web Data Tables Don't Auto-Refresh (User Experience Problem)

**Problem:**

- When mobile user creates a borrow request, web sees notification badge update
- BUT the borrow requests data table does NOT refresh automatically
- Librarian must manually refresh the page to see new requests

**Evidence:**

```typescript
// borrow-requests.tsx - only fetches on mount or filter change
useEffect(() => {
  fetchRequests();
}, [statusFilter, searchTerm]); // Missing automatic refresh trigger
```

**Current flow:**

1. Mobile: User creates borrow request → Notification created in DB
2. Web: SSE triggers → Notification count badge updates (✅ Works)
3. Web: Data table stays stale → Librarian doesn't see new request (❌ Broken)

**Impact:**

- Librarian might not know new requests arrived unless they click on the module
- Delays processing time
- Defeats purpose of real-time notifications

**Recommendation:** Add SSE listener to auto-refresh data tables

---

### 🔴 Issue #3: Inconsistent Status Update Mechanisms

**Problem:**

- Different modules use different refresh mechanisms
- Some use `useFocusEffect`, some use `useEffect`, some use both
- No unified real-time sync strategy

**Evidence:**

- `my-requests.jsx`: Uses `useFocusEffect` + `StatusSync`
- `reserve.jsx`: Uses `useEffect` only
- `reports/index.jsx`: Uses `useEffect` with `isMounted` pattern
- `renewal/requests.jsx`: Uses **dummy data** (not even connected to API!)

---

### 🟡 Issue #4: Renewal Requests Not Implemented

**Problem:**

- `LibraryApplication-main/app/renewal/requests.jsx` contains **dummy data**
- Not connected to actual API

**Evidence:**

```javascript
// renewal/requests.jsx line 5-9
const renewalRequests = [
  {
    id: 1,
    bookTitle: "Example Book 1",
    requestDate: "04/27/2025",
    status: "Pending Approval",
  },
  // ... hardcoded data
];
```

**Recommendation:** Connect to `/api/mobile/users/[id]/requests` API

---

## Module-by-Module Status Update Analysis

### 1. Borrow Requests

| Platform   | Current Mechanism                            | Auto-Refresh?     | Issue                                     |
| ---------- | -------------------------------------------- | ----------------- | ----------------------------------------- |
| **Mobile** | `StatusSync` polling (5s) + `useFocusEffect` | ✅ Yes (every 5s) | Constant polling wastes resources         |
| **Web**    | SSE for counts only                          | ❌ No             | Must manually refresh to see new requests |

**Test Scenario:**

1. Open web borrow requests page
2. Create borrow request on mobile
3. **Expected:** Web table updates automatically
4. **Actual:** Only notification badge updates, table stays stale

---

### 2. Reservations

| Platform   | Current Mechanism         | Auto-Refresh? | Issue                              |
| ---------- | ------------------------- | ------------- | ---------------------------------- |
| **Mobile** | `useEffect` on tab switch | ⚠️ Partial    | Only refreshes when switching tabs |
| **Web**    | SSE for counts only       | ❌ No         | No auto-refresh                    |

**Test Scenario:**

1. Open web reservations page
2. Create reservation on mobile
3. **Expected:** Web table updates automatically
4. **Actual:** Only notification badge updates

---

### 3. Renewal Requests

| Platform   | Current Mechanism | Auto-Refresh?      | Issue                |
| ---------- | ----------------- | ------------------ | -------------------- |
| **Mobile** | **Dummy data**    | ❌ Not implemented | Not connected to API |
| **Web**    | Unknown           | Unknown            | Need to check        |

**Critical:** This module appears incomplete!

---

### 4. Lost & Damaged Reports

| Platform   | Current Mechanism                          | Auto-Refresh? | Issue                        |
| ---------- | ------------------------------------------ | ------------- | ---------------------------- |
| **Mobile** | `useEffect` with dependency on `activeTab` | ⚠️ Partial    | Only refreshes on tab switch |
| **Web**    | SSE for counts only                        | ❌ No         | No auto-refresh              |

**Test Scenario:**

1. Open web lost/damaged page
2. Report lost book on mobile
3. **Expected:** Web table updates automatically
4. **Actual:** Only notification badge updates

---

### 5. Book Requests (Teachers)

| Platform   | Current Mechanism         | Auto-Refresh? | Issue            |
| ---------- | ------------------------- | ------------- | ---------------- |
| **Mobile** | `StatusSync` polling (5s) | ✅ Yes        | Constant polling |
| **Web**    | SSE for counts only       | ❌ No         | No auto-refresh  |

---

## Recommended Solutions

### Solution 1: Implement Event-Driven Refresh for Web Tables

**Add to each data table component:**

```typescript
// Example for borrow-requests.tsx
useEffect(() => {
  fetchRequests(); // Initial fetch

  // Listen to SSE for this specific module
  const eventSource = new EventSource("/api/notifications/stream");

  eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);

    // Only refresh if event is for our module
    if (data.payload?.module === "borrow-requests") {
      fetchRequests(); // Auto-refresh table
    }
  };

  return () => eventSource.close();
}, [statusFilter, searchTerm]);
```

**Modified server event emission:**

```typescript
// When creating notification, emit with module info
await prisma.notification.create({
  data: { type, title, message, module, ... }
});

// Emit to SSE stream
getEventBus().emit(EVENT_NAMES.NotificationCreated, {
  module, // Include module name
  timestamp: Date.now()
});
```

---

### Solution 2: Replace Mobile Polling with Smart Sync

**Option A: Use SSE on mobile** (if supported by React Native)

```javascript
// Replace setInterval with EventSource
import { EventSource } from 'react-native-sse';

static startSync() {
  const es = new EventSource('https://yourapi.com/api/notifications/stream');

  es.addEventListener('message', (event) => {
    this.performSync(); // Only sync when server pushes update
  });
}
```

**Option B: Smart polling** (check for changes before fetching)

```javascript
static async performSync() {
  // First, check if there are updates (lightweight API)
  const lastUpdate = await fetch('/api/last-update-timestamp');

  if (lastUpdate.timestamp > this.lastSyncTimestamp) {
    // Only fetch full data if something changed
    await this.fetchFullData();
  }
}
```

---

### Solution 3: Add Real-Time to All Modules

**Create unified hook for both platforms:**

```typescript
// useModuleRealTimeSync.ts
export function useModuleRealTimeSync(
  module: string,
  fetchFunction: () => Promise<void>
) {
  useEffect(() => {
    fetchFunction(); // Initial fetch

    const es = new EventSource("/api/notifications/stream");

    es.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.payload?.module === module) {
        fetchFunction(); // Auto-refresh
      }
    };

    return () => es.close();
  }, [module]);
}

// Usage in any component:
useModuleRealTimeSync("borrow-requests", fetchRequests);
```

---

## Test Plan

### Test 1: Borrow Request Status Update

**Setup:**

1. Open web app at `/borrow-requests` page
2. Open mobile app at "My Requests" screen

**Actions:**

1. Create new borrow request on mobile
2. Observe web page (don't refresh)

**Expected Results:**

- ✅ Mobile shows "Pending" status immediately
- ✅ Web notification badge increments
- ❌ **Web table should update** (currently broken)

**Fix Verification:**

- After fix: Web table should show new request without manual refresh

---

### Test 2: Borrow Request Approval

**Setup:**

1. Have pending borrow request
2. Open mobile at "My Requests"
3. Open web at borrow requests page

**Actions:**

1. Approve request on web
2. Observe mobile (don't manually refresh)

**Expected Results:**

- ✅ Web shows "Approved" immediately
- ⚠️ **Mobile updates after 5 seconds** (polling delay)

**Fix Verification:**

- After fix: Mobile should update within 1-2 seconds

---

### Test 3: Reservation Status Update

**Setup:**

1. Open web at reservations page
2. Open mobile at "Reservations" tab

**Actions:**

1. Create reservation on mobile
2. Observe web (don't refresh)

**Expected Results:**

- ✅ Mobile shows reservation immediately
- ✅ Web notification badge updates
- ❌ **Web table should update** (currently broken)

---

### Test 4: Renewal Request Status

**Setup:**

1. Open web at renewals page
2. Open mobile app

**Actions:**

1. Try to create renewal request on mobile

**Expected Results:**

- ❌ **Mobile renewal page uses dummy data** (broken)

---

### Test 5: Lost/Damaged Report

**Setup:**

1. Open web at lost/damaged page
2. Open mobile at "Book Reports" → "My Reports"

**Actions:**

1. Report book as lost on mobile
2. Observe web (don't refresh)

**Expected Results:**

- ✅ Mobile shows report in "My Reports"
- ✅ Web notification badge updates
- ❌ **Web table should update** (currently broken)

---

### Test 6: Teacher Book Request

**Setup:**

1. Open web at teacher requests page
2. Open mobile as teacher at "Book Requests"

**Actions:**

1. Create book request on mobile
2. Observe web (don't refresh)

**Expected Results:**

- ✅ Mobile shows "Pending" status
- ✅ Web notification badge updates
- ❌ **Web table should update** (currently broken)

---

## Performance Impact Analysis

### Current System (100 users, 1 hour)

**Mobile:**

- 100 users × 12 requests/min × 60 min = 72,000 API requests/hour
- 3 API endpoints × 72,000 = 216,000 total requests

**Web:**

- SSE connections: 100 keep-alive messages every 25s
- Notification count checks: Only when events occur

**Total:** ~216,000+ requests/hour

---

### After Fix (SSE for mobile)

**Mobile:**

- SSE keep-alive: 100 users × 144 messages/hour = 14,400 messages
- Data fetches: Only when actual changes occur (e.g., 200 events/hour)
- 200 events × 3 APIs = 600 data requests

**Web:**

- Same as before + auto table refreshes on events

**Total:** ~15,000 messages/hour (93% reduction!)

---

## Implementation Priority

### 🔴 Critical (Implement First)

1. **Fix renewal requests module** - Connect to API (currently uses dummy data)
2. **Add auto-refresh to web tables** - Librarian must see new requests immediately

### 🟡 High Priority

3. **Replace mobile polling with SSE** - Reduce battery drain and server load
4. **Standardize refresh mechanisms** - Use consistent pattern across all modules

### 🟢 Nice to Have

5. **Add optimistic updates** - Update UI immediately, sync in background
6. **Add offline support** - Cache and sync when connection restored

---

## Code Changes Required

### Files to Modify

**Web App:**

1. `components/modules/borrow-requests.tsx` - Add SSE listener
2. `components/modules/book-reservations.tsx` - Add SSE listener
3. `components/modules/renewal-requests.tsx` - Add SSE listener (if exists)
4. `components/modules/lost-damaged.tsx` - Add SSE listener (if exists)
5. `components/modules/teacher-requests.tsx` - Add SSE listener (if exists)

**Mobile App:** 6. `utils/StatusSync.js` - Replace polling with SSE or smart polling 7. `app/renewal/requests.jsx` - Connect to actual API (remove dummy data)

**Backend:** 8. `src/app/api/notifications/stream/route.ts` - Add module info to events 9. All API routes that create notifications - Include module in event emission

---

## Conclusion

### Current State:

- ❌ Web tables don't auto-refresh (bad UX)
- ❌ Mobile polls unnecessarily (bad performance)
- ❌ Renewal requests not implemented
- ⚠️ Inconsistent refresh patterns

### After Fixes:

- ✅ Web tables update in real-time
- ✅ Mobile uses efficient event-driven sync
- ✅ All modules fully implemented
- ✅ Consistent real-time architecture

### Estimated Impact:

- **93% reduction in API requests**
- **Sub-second update latency**
- **Better battery life on mobile**
- **Improved librarian workflow**

---

_Generated: $(date)_
_Project: King's College of Marbel Library Management System_
