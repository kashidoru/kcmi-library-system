## Mobile Return, Renew, and Report API – Implementation Guide (Current Backend)

This guide documents ONLY the endpoints and behaviors that exist in the system right now, so the mobile app can implement correctly and avoid object/shape errors.

### Base URL

Use your deployed base URL. Examples below assume:
`https://kcmi-library-system.vercel.app`

---

## 1) Return Book

- Method: POST
- Path: `/api/mobile/users/{userId}/books/{bookId}/return`
- Auth: Not enforced in code
- Body (JSON):

```json
{
  "copyId": "<bookCopyId>",
  "returnDate": "2025-09-10T12:00:00Z", // optional, defaults to now
  "condition": "GOOD", // optional
  "notes": "Returned via mobile" // optional
}
```

- Success Response (200):

```json
{
  "success": true,
  "data": {
    "id": "<borrowTransactionId>",
    "bookId": "<bookId>",
    "returnDate": "2025-09-10T12:00:00.000Z",
    "condition": "GOOD",
    "fineAmount": 0,
    "message": "Book returned successfully"
  }
}
```

- Expected Errors:
  - 400: `{ "success": false, "error": { "code": "MISSING_COPY_ID", "message": "copyId is required" } }`
  - 404: `{ "success": false, "error": { "code": "BORROW_NOT_FOUND", "message": "No active borrow found for this book" } }`
  - 500: `{ "success": false, "error": { "code": "INTERNAL_ERROR", "message": "Internal server error" } }`

Notes:

- If overdue, an UNPAID fine is automatically created; mobile should refresh fines after return.

---

## 2) Renew Book

- Method: POST
- Path: `/api/mobile/users/{userId}/books/{bookId}/renew`
- Auth: Not enforced in code
- Body (JSON):

```json
{
  "copyId": "<bookCopyId>"
}
```

- Success Response (200):

```json
{
  "success": true,
  "data": {
    "id": "<borrowTransactionId>",
    "bookId": "<bookId>",
    "bookTitle": "<title>",
    "bookAuthor": "<author>",
    "copyNumber": "<copyNumber>",
    "dueDate": "2025-09-24T00:00:00.000Z",
    "renewalCount": null, // NOTE: field currently returns null/omitted depending on runtime
    "maxRenewals": 2,
    "message": "Book renewed successfully"
  }
}
```

- Expected Errors:
  - 400: `{ "success": false, "error": { "code": "MISSING_COPY_ID" } }`
  - 404: `{ "success": false, "error": { "code": "BORROW_NOT_FOUND" } }`
  - 400: `{ "success": false, "error": { "code": "OVERDUE_BOOK" } }`
  - 409: `{ "success": false, "error": { "code": "RESERVATION_CONFLICT" } }`
  - 500: `{ "success": false, "error": { "code": "INTERNAL_ERROR" } }`

Important backend constraint (current):

- The backend attempts to use a field named `renewalCount` on `borrowtransaction`, but this column does not exist in the database schema. This can cause a 500 with `{ "code": "INTERNAL_ERROR" }` even when your request is correct. Mobile must handle 5xx gracefully (show a generic retry message). No client-side workaround is possible; the backend will remove/update that field.

---

## 3) Report Lost/Damaged Book

- Method: POST
- Path: `/api/mobile/users/{userId}/books/{bookId}/report`
- Auth: Required Bearer token in `Authorization` header
  - Example: `Authorization: Bearer <token>`
- Body (JSON):

```json
{
  "reportType": "LOST", // or "DAMAGED"
  "description": "...", // optional but recommended
  "reportDate": "2025-09-10T12:00:00Z" // optional
}
```

- Success Response (200):

```json
{
  "success": true,
  "data": {
    "reportId": "<id>",
    "bookId": "<bookId>",
    "reportType": "LOST",
    "description": "...",
    "status": "PENDING",
    "reportDate": "2025-09-10T12:00:00.000Z"
  }
}
```

- Expected Errors:
  - 401: `{ "success": false, "message": "Unauthorized" }` (missing/invalid Bearer token)
  - 400: `{ "success": false, "error": { "code": "INVALID_REPORT_TYPE" } }`
  - 403: `{ "success": false, "message": "You can only report books you have borrowed." }`
  - 500: `{ "success": false, "message": "Internal server error" }`

Notes:

- On report creation, the backend updates the book copy status to `LOST` or `DAMAGED` immediately.

---

## Curl Examples

Return:

```bash
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER123/books/BOOK123/return" \
  -H "Content-Type: application/json" \
  -d '{"copyId":"COPY123","notes":"Returned via mobile"}'
```

Renew:

```bash
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER123/books/BOOK123/renew" \
  -H "Content-Type: application/json" \
  -d '{"copyId":"COPY123"}'
```

Report:

```bash
curl -X POST "https://kcmi-library-system.vercel.app/api/mobile/users/USER123/books/BOOK123/report" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"reportType":"DAMAGED","description":"Cover torn"}'
```

---

## Mobile Integration Checklist (Now)

- Return

  - Send `copyId` in body
  - Handle success and show message
  - If success, refresh borrowed list and fines

- Renew

  - Send `copyId` in body
  - Handle possible 400/404/409
  - Handle 500 gracefully (backend will patch the renew route)

- Report
  - Include `Authorization: Bearer <token>`
  - Send `reportType` as `LOST` or `DAMAGED`
  - Handle 401/403/400/500 responses

---

## Known Current Backend Behaviors

- Return: Creates an overdue fine automatically when applicable.
- Renew: Extends due date by 14 days immediately if allowed; may 500 due to `renewalCount` usage.
- Report: Creates a pending lost/damaged report and sets book copy status to LOST/DAMAGED.
