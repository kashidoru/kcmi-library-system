# Borrow Request Workflow & Real-Time Updates Implementation

## Overview

This document describes the comprehensive implementation of the new borrow request workflow with READY_FOR_PICKUP status and real-time notifications across all modules.

## New Borrow Request Workflow

### Status Flow

1. **PENDING** → Student/Teacher submits request
2. **APPROVED** → Librarian reviews and approves
3. **READY_FOR_PICKUP** → Librarian prepares book and marks as ready
4. **COMPLETED** → Student arrives, librarian processes the borrowing

### API Actions

- `APPROVE`: PENDING → APPROVED
- `MARK_READY`: APPROVED → READY_FOR_PICKUP
- `PROCESS`: READY_FOR_PICKUP → COMPLETED (creates actual borrow transaction)
- `REJECT`: PENDING → REJECTED

## Changes Made

### 1. Database Schema (`prisma/schema.prisma`)

**Added:**

```prisma
enum borrowrequest_status {
  PENDING
  APPROVED
  READY_FOR_PICKUP  // NEW STATUS
  REJECTED
  CANCELLED
  COMPLETED
}
```

**Migration Required:**

```bash
npx prisma migrate dev --name add_ready_for_pickup_status
npx prisma generate
```

### 2. Progress Indicator (`components/ui/progress-indicator.tsx`)

**Added:** New progress steps for `READY_FOR_PICKUP` status showing:

- ✅ Submitted
- ✅ Under Review
- ✅ Approved
- 🔵 Ready for Pickup (current)
- ⏳ Borrowed (upcoming)

### 3. Borrow Requests API (`src/app/api/borrow-requests/[id]/route.ts`)

**Added:**

- New `MARK_READY` action handler
- Real-time SSE events for all status changes (APPROVE, MARK_READY, REJECT)
- User notifications for mobile app
- Updated `PROCESS` action to only work from READY_FOR_PICKUP status

**Notifications Created:**

- ✅ Approved: "Your request has been approved. Please visit the library."
- 📚 Ready for Pickup: "Your book is ready for pickup at the library."
- ❌ Rejected: "Your request has been rejected. Reason: [reason]"

### 4. Renewal Requests API (`src/app/api/renewal-requests/[id]/route.ts`)

**Added:**

- Real-time SSE events for approve/reject
- User notifications for mobile app

**Notifications Created:**

- ✅ Approved: "Renewal approved. New due date: [date] (+[days] days)"
- ❌ Rejected: "Renewal rejected. Reason: [reason]"

### 5. Book Reservations API (`src/app/api/book-reservations/[id]/route.ts`)

**Added:**

- Real-time SSE events for all status changes (READY when queued, READY when available, REJECTED)
- Existing notifications maintained

**Notifications Already Present:**

- 📚 Approved & Queued: "Reservation approved and queued."
- 📚 Ready: "Your reserved book is ready for pickup."
- ❌ Rejected: "Reservation rejected. Reason: [reason]"

## Real-Time Notification System

### How It Works

1. **Server-Side Events (SSE):** Frontend listens on `/api/notifications/stream`
2. **Event Bus:** Backend emits events when notifications are created
3. **Auto-Refresh:** Frontend automatically refreshes notification counts
4. **Module Sync:** Uses `useModuleRealtimeSync` hook to refresh data

### Modules with Real-Time Updates

✅ **Borrow Requests** - All status changes
✅ **Renewal Requests** - Approve/Reject
✅ **Reservations** - All status changes  
❓ **Lost & Damaged Reports** - No approval API found (may be handled in frontend)

## Frontend Integration

### For Librarians (Web Dashboard)

- **Sidebar Counter:** Updates in real-time when new requests arrive
- **Borrow Requests Module:** Auto-refreshes when requests are created from mobile
- **Progress Bar:** Shows current status with visual indicators

### For Students/Teachers (Mobile App)

- **Notifications:** Receive instant push notifications for status changes
- **My Requests:** Status updates appear immediately
- **Visual Feedback:** Progress indicators show current step

## Testing Checklist

### Borrow Request Workflow

- [ ] Student submits borrow request from mobile
- [ ] Librarian sees request in sidebar counter (should update in real-time)
- [ ] Librarian approves request → Student receives notification
- [ ] Librarian marks as READY_FOR_PICKUP → Student receives notification
- [ ] Student arrives, librarian processes → Creates actual borrow transaction
- [ ] Progress bar shows correct status at each step

### Renewal Requests

- [ ] Student/Teacher submits renewal from mobile
- [ ] Librarian approves/rejects → User receives notification
- [ ] Status updates in real-time on mobile app

### Reservations

- [ ] Student reserves book from mobile/web
- [ ] Librarian marks as READY → User receives notification
- [ ] Status updates in real-time on mobile app

## Migration Guide

### Step 1: Update Database

```bash
cd c:\Users\USERPC\librarynext2
npx prisma migrate dev --name add_ready_for_pickup_status
npx prisma generate
```

### Step 2: Deploy Backend

```bash
git add .
git commit -m "Add READY_FOR_PICKUP workflow and real-time notifications"
git push
```

### Step 3: Restart Services

- Restart backend server (Vercel will auto-deploy)
- No mobile app changes needed (uses existing API)

## API Documentation

### Borrow Request Actions

#### APPROVE

```http
PATCH /api/borrow-requests/[id]
{
  "action": "APPROVE",
  "librarianId": "librarian-001"
}
```

#### MARK_READY

```http
PATCH /api/borrow-requests/[id]
{
  "action": "MARK_READY",
  "librarianId": "librarian-001"
}
```

#### PROCESS

```http
PATCH /api/borrow-requests/[id]
{
  "action": "PROCESS",
  "copyId": "copy-123",
  "librarianId": "librarian-001",
  "initialCondition": "GOOD",
  "conditionNotes": "Book in good condition"
}
```

#### REJECT

```http
PATCH /api/borrow-requests/[id]
{
  "action": "REJECT",
  "librarianId": "librarian-001",
  "rejectionReason": "Book not available"
}
```

## Benefits

### For Librarians

✅ Clear workflow with distinct steps
✅ Prepare books before student arrives
✅ Real-time visibility of new requests
✅ No infinite loading issues

### For Students/Teachers

✅ Instant notification when request is approved
✅ Know when book is ready for pickup
✅ Clear progress indicator showing status
✅ No need to keep checking manually

## Notes

- Lost & Damaged Reports approval API not found - may need to be implemented if required
- All real-time updates use existing SSE infrastructure
- No changes required to mobile app code (uses existing notification APIs)
- System designed to prevent infinite loading by using debounced refresh calls
