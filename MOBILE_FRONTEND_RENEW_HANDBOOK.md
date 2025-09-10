## Mobile Renew & Report – Frontend Handoff (Single File)

This document is the authoritative reference for the mobile team. All routes are live and return JSON only. Paths are unchanged.

---

### Renew Flow (Approval-First)

- Action: Submit a renewal request for a specific copy. No due-date change on submit; librarian approval updates it.

Endpoint

- POST `/api/mobile/users/{userId}/books/{bookId}/renew`

Request Body

```json
{ "copyId": "BOOK_COPY_ID", "reason": "optional", "notes": "optional" }
```

Success (200)

```json
{
  "success": true,
  "data": {
    "requestId": "rr-...",
    "status": "PENDING",
    "currentDueDate": "2025-09-10T00:00:00.000Z",
    "requestedDueDate": "2025-09-24T00:00:00.000Z",
    "message": "Renewal request submitted for librarian approval"
  }
}
```

Errors

- 400 `MISSING_COPY_ID`: provide `copyId`
- 404 `BORROW_NOT_FOUND`: no active borrow for this user/book/copy
- 400 `OVERDUE_BOOK`: cannot renew overdue loans
- 409 `RESERVATION_CONFLICT`: copy is reserved by another user
- 400 `REQUEST_EXISTS`: one PENDING request already exists

UI Guidance

- On success: show “Submitted for approval”. Do not change due date locally.
- On error: map codes to user-friendly text (see mapping below).

---

### List Renewal Requests (User)

Endpoint

- GET `/api/mobile/users/{userId}/requests?type=renewals`

Success (200)

```json
{
  "success": true,
  "data": {
    "renewals": [
      {
        "id": "rr-...",
        "bookId": "...",
        "copyId": "...",
        "bookTitle": "...",
        "bookAuthor": "...",
        "copyNumber": 1,
        "currentDueDate": "ISO",
        "requestedDueDate": "ISO",
        "status": "PENDING|APPROVED|REJECTED",
        "requestDate": "ISO",
        "reason": "Extension requested"
      }
    ]
  }
}
```

UI Guidance

- Render this list under the “Renewal Requests” tab.
- Status badges: PENDING, APPROVED, REJECTED.
- When status becomes APPROVED, refresh the user’s borrowed items to reflect the new due date.

---

### Admin (Web) – Renewal Requests Tab Data Source

Use the admin listing endpoint (reads from renewal_request):

- GET `/api/renewal-requests?status=PENDING&page=1&limit=50`

Response

```json
{
  "success": true,
  "data": [
    {
      "id": "rr-...",
      "userId": "...",
      "borrowerName": "First Last",
      "bookId": "...",
      "copyId": "...",
      "bookTitle": "...",
      "bookAuthor": "...",
      "copyNumber": 1,
      "currentDueDate": "ISO",
      "requestedDueDate": "ISO",
      "status": "PENDING",
      "requestDate": "ISO",
      "reason": "Extension requested"
    }
  ],
  "page": 1,
  "limit": 50,
  "total": 1,
  "totalPages": 1
}
```

Approve / Reject

- PATCH `/api/renewal-requests/{id}` with `{ "action": "approve", "approvedBy": "<librarianId>" }`
- PATCH `/api/renewal-requests/{id}` with `{ "action": "reject", "approvedBy": "<librarianId>", "reason": "..." }`

Note: If your current tab was querying `bookreservation`, switch it to these endpoints to display the new renewal requests.

### Lost/Damaged Report (unchanged)

Endpoint

- POST `/api/mobile/users/{userId}/books/{bookId}/report`
- Headers: `Authorization: Bearer <token>`

Body

```json
{ "reportType": "LOST" | "DAMAGED", "description": "optional" }
```

Success (200)

```json
{
  "success": true,
  "data": {
    "reportId": "report_...",
    "bookId": "...",
    "reportType": "LOST|DAMAGED",
    "description": "...",
    "status": "PENDING",
    "reportDate": "ISO"
  }
}
```

Errors

- 401 Unauthorized (missing/invalid Bearer token)
- 400 `INVALID_REPORT_TYPE`
- 403 Not a borrower of the book

---

### Error Handling Mapping (Renew)

Recommended messages:

- `OVERDUE_BOOK` → "Cannot renew overdue book. Please return it first."
- `RESERVATION_CONFLICT` → "This copy is reserved by another user. Renewal not allowed."
- `BORROW_NOT_FOUND` → "No active borrow found for this copy."
- `REQUEST_EXISTS` → "A renewal request is already pending."
- Default → "Something went wrong. Please try again."

Type hint

```ts
type RenewErrCode =
  | "MISSING_COPY_ID"
  | "BORROW_NOT_FOUND"
  | "OVERDUE_BOOK"
  | "RESERVATION_CONFLICT"
  | "REQUEST_EXISTS"
  | "INTERNAL_ERROR";
```

---

### Minimal Frontend Pseudocode

Submit Renew

```ts
async function submitRenew(
  userId: string,
  bookId: string,
  copyId: string,
  reason?: string,
  notes?: string
) {
  const res = await fetch(`/api/mobile/users/${userId}/books/${bookId}/renew`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ copyId, reason, notes }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.code || "INTERNAL_ERROR");
  return json.data; // { requestId, status:'PENDING', currentDueDate, requestedDueDate }
}
```

Load Renewal Requests

```ts
async function loadRenewals(userId: string) {
  const res = await fetch(`/api/mobile/users/${userId}/requests?type=renewals`);
  const json = await res.json();
  if (!res.ok) throw new Error("FETCH_FAILED");
  return json.data.renewals as any[];
}
```

---

### QA Checklist

- Renewing an overdue loan returns `OVERDUE_BOOK`.
- Renewing a reserved copy returns `RESERVATION_CONFLICT`.
- Second submit while a request is pending returns `REQUEST_EXISTS`.
- Approved renewals reflect the updated due date in the user’s borrowed list after refresh.
