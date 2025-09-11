## Lost & Damaged Books – End-to-End Backend Guide (Current Implementation)

This guide outlines the exact API endpoints and payloads already implemented for handling Lost/Damaged book reports, fines/payment flow, receipts, and resolution. It also points to where the frontend can read each status.

### Auth & CORS

- Some mobile fines endpoints validate `Authorization: Bearer <token>`. Others rely on default behavior.

---

## 1) Report Lost/Damaged

Create a report when a copy is reported lost or damaged.

Preferred (mobile) POST `/api/mobile/users/:userId/books/:bookId/report`

Request body:

```json
{
  "reportType": "LOST|DAMAGED",
  "bookId": "book_abc",
  "bookCopyId": "copy_001",
  "userId": "user_123",
  "transactionId": "bt_123",
  "reportedBy": "LIBRARIAN|BORROWER",
  "description": "notes",
  "replacementCost": 0,
  "fineAmount": 0
}
```

Behavior (current, updated):

- Server infers active borrow and copy; no `transactionId`/`copyId` needed from app.
- Idempotent: if a `PENDING` report already exists for the active transaction and same `reportType`, returns that report (prevents duplicates from rapid taps/debug).
- Sets the copy status to `DAMAGED` or `LOST`. When `LOST`, archives the copy with `archiveReason` and `archiveDate`.
- Closes the active borrow transaction by setting `returnDate` now, so the book is no longer considered borrowed by the user.
- Recomputes and updates the parent book’s `availableCopies`.
- Returns the created/existing report payload.

Success 200: `{ success: true, data: { reportId, bookId, reportType, description, status: 'PENDING', reportDate } }`

Admin module creation (alternate path):

POST `/api/lost-damaged-reports`

List or fetch report(s):

- GET `/api/lost-damaged-reports?status=all|PENDING|RESOLVED&reportType=all|LOST|DAMAGED&userId=<id>`
- GET `/api/lost-damaged-reports/:id`

Notes:

- List response is transformed with enriched fields for frontend (borrower/book/copy/transaction details, status, resolution info).

Sources: `src/app/api/lost-damaged-reports/route.ts`, `src/app/api/lost-damaged-reports/[id]/route.ts`

---

## 2) Set Fine/Payment Setup (Statement Preparation)

There are two paths to set the monetary obligation used as the Statement of Account (SoA).

Option A (Report-scoped): Create a fine from a report

POST `/api/lost-damaged-reports/:id/process-payment`

Request body:

```json
{ "fineAmount": 500, "librarianId": "lib_1", "notes": "Assessed fine" }
```

Behavior (current code):

- Creates a `fine` for the report’s borrow transaction.
- Updates the report immediately to `status: "RESOLVED"`, `resolutionType: "FINE_PAID"` (naming reflects "fine set" but is marked RESOLVED in code).

Success 200: returns `{ fine, report, message }`.

Option B (Generic fine creation):

POST `/api/fines`

Request body:

```json
{
  "userId": "user_123",
  "transactionId": "bt_123",
  "amount": 500,
  "status": "UNPAID",
  "reason": "Lost/Damaged Book - LOST",
  "notes": "Assessed fine"
}
```

Success 201: returns the created fine. If a non-PAID fine already exists for the transaction, returns that fine (idempotency).

List/Fetch fines (for SoA building):

- GET `/api/fines?userId=<id>&status=UNPAID|PARTIAL|PAID` (supports filters; see implementation)
- GET `/api/fines/:id`

Sources: `src/app/api/lost-damaged-reports/[id]/process-payment/route.ts`, `src/app/api/fines/route.ts`, `src/app/api/fines/[id]/route.ts`

---

## 3) Borrower Views Statement of Account (SoA)

Mobile endpoints to show fine(s) and payment history to the borrower.

GET `/api/mobile/users/:userId/fines/:fineId`

Response (success):

```json
{
  "success": true,
  "data": {
    "fine": {
      "id": "fine_123",
      "transactionId": "bt_123",
      "amount": 500,
      "amountPaid": 0,
      "amountDue": 500,
      "fineType": "Lost/Damaged Book - LOST",
      "daysOverdue": 0,
      "status": "UNPAID|PARTIAL|PAID",
      "dateIssued": "...",
      "notes": "...",
      "book": {
        "id": "book_abc",
        "title": "...",
        "author": "...",
        "isbn": "..."
      },
      "borrowTransaction": { "borrowDate": "...", "dueDate": "..." },
      "paymentHistory": [
        {
          "id": 1,
          "amount": 300,
          "paymentMethod": "CASH",
          "datePaid": "...",
          "librarianId": "lib_1",
          "librarianName": "..."
        }
      ]
    }
  }
}
```

GET `/api/mobile/users/:userId/fines/payment-history`

Response (success):

```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": 1,
        "fineId": "fine_123",
        "amount": 300,
        "paymentMethod": "CASH",
        "datePaid": "...",
        "librarianId": "lib_1",
        "bookTitle": "...",
        "fineType": "Lost/Damaged Book - LOST"
      }
    ],
    "summary": { "totalPaid": 300, "paymentCount": 1, "lastPaymentDate": "..." }
  }
}
```

Sources: `src/app/api/mobile/users/[id]/fines/[fineId]/route.ts`, `src/app/api/mobile/users/[id]/fines/payment-history/route.ts`

---

## 4) Borrower Pays and Receives Receipt

Mobile payment endpoint (logs payment and returns a receipt number):

POST `/api/mobile/users/:userId/fines/:fineId/pay`

Request body:

```json
{ "amount": 300, "paymentMethod": "CASH|GCASH|OTHER", "notes": "optional" }
```

Behavior:

- Validates auth and amounts.
- Updates fine `amountPaid`, `amountDue`, `status` (`PAID` if cleared, else `PARTIAL`).
- Creates `transaction_log` record.
- Returns `receiptNumber` like `RCP-YYYY-###`.

Success (excerpt):

```json
{
  "success": true,
  "data": {
    "payment": {
      "id": 123,
      "fineId": "fine_123",
      "amount": 300,
      "paymentMethod": "CASH",
      "datePaid": "...",
      "remainingBalance": 200,
      "receiptNumber": "RCP-2025-001"
    },
    "message": "Payment processed successfully"
  }
}
```

Source: `src/app/api/mobile/users/[id]/fines/[fineId]/pay/route.ts`

---

## 5) Librarian Marks Report Resolved

There are two resolution flows present in code:

- Flow A: If you used `process-payment` (Step 2A), the report is immediately updated to `RESOLVED` with `resolutionType: "FINE_PAID"` as soon as the fine is created. No further action is required to mark resolved (this is current behavior in code).

- Flow B: If you created a fine separately and only want to resolve once the fine is actually PAID:
  1. Borrower pays via mobile pay endpoint (Step 4). The fine `status` becomes `PAID` when balance is cleared.
  2. Librarian resolves the report after payment:

POST `/api/lost-damaged-reports/:id/resolve`

Request body:

```json
{ "librarianId": "lib_1", "notes": "Paid in full" }
```

Behavior:

- Requires the related fine for this transaction to exist and be `PAID`.
- Only works when report `status` is `PENDING`; otherwise returns an error.
- Sets report to `RESOLVED` with `resolutionType: "FINE_PAID"`.

Alternative admin update (transaction-scoped):

PATCH `/api/lost-damaged-reports/update-status`

Request body:

```json
{ "transactionId": "bt_123", "status": "WAIVED|FINE_PAID_COMPLETE", "notes": "optional" }
``;

Behavior:
- Finds the report by `transactionId` and sets `status: "RESOLVED"` with `resolutionType: "WAIVED"` or `"FINE_PAID_COMPLETE"`.

Sources: `src/app/api/lost-damaged-reports/[id]/resolve/route.ts`, `src/app/api/lost-damaged-reports/update-status/route.ts`

---

## 6) Frontend Status Visibility – Where to Read From

- Reports list/row status, resolution dates/types, and librarian: GET `/api/lost-damaged-reports` (transformed fields for UI), GET `/api/lost-damaged-reports/:id`.
- Fine balances and status for SoA: GET `/api/fines?userId=...` and/or mobile GET `/api/mobile/users/:userId/fines/:fineId`.
- Payment receipts and history: GET `/api/mobile/users/:userId/fines/payment-history` and payment response from POST `/api/mobile/users/:userId/fines/:fineId/pay`.

---

## Practical Flow (Recommended Usage Given Current Code)

1) Create Lost/Damaged report (status becomes `PENDING`).
2) Set fine:
   - If you want the report auto-marked RESOLVED immediately with the fine creation, call `POST /api/lost-damaged-reports/:id/process-payment` (note: report becomes `RESOLVED` right away per current code).
   - If you want to resolve only after payment clears, create the fine via `POST /api/fines` and skip `process-payment`.
3) Borrower views SoA and pays using mobile pay endpoint `POST /api/mobile/users/:userId/fines/:fineId/pay` (receives `receiptNumber`).
4) If you followed the separate-fine path, finalize resolution using `POST /api/lost-damaged-reports/:id/resolve` (requires fine `PAID`), or `PATCH /api/lost-damaged-reports/update-status` with an appropriate `resolutionType`.
5) Frontend reads statuses from the endpoints listed in section 6.

---

## Notes
- The `process-payment` endpoint name suggests payment, but as implemented it creates a fine and immediately marks the report RESOLVED. Use the generic fines flow if you need resolution strictly after payment confirmation.


```
