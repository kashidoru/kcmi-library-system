# Mobile Reservations API — Frontend Integration Guide (Single Document)

Date: 2025-01-27  
Status: ✅ Ready for integration  
Backend Base URL: `https://kcmi-library-system.vercel.app`

## 1) Scope

This guide documents all mobile reservation endpoints and how the frontend should consume them: list reservations, create a reservation for a book, and cancel a reservation. It includes contracts, validation rules, examples, and recommended UI flows.

## 2) Endpoints

- GET `/api/mobile/users/{userId}/reservations?status={all|ACTIVE|READY|FULFILLED|CANCELLED}` — List user reservations
- POST `/api/mobile/users/{userId}/books/{bookId}/reserve` — Create a reservation for a book
- DELETE `/api/mobile/users/{userId}/reservations/{reservationId}` — Cancel a reservation

All endpoints require the Authorization header:

```
Authorization: Bearer {base64_encoded_token}
```

## 3) Reservations List

GET `/api/mobile/users/{userId}/reservations?status=ACTIVE`

Query params:

- `status` (optional): `all` (default), `ACTIVE`, `READY`, `FULFILLED`, `CANCELLED`

Response example:

```json
{
  "success": true,
  "data": {
    "reservations": [
      {
        "id": "res_abc123",
        "bookId": "book-1",
        "bookTitle": "Book Title",
        "bookAuthor": "Author Name",
        "bookCover": "",
        "status": "ACTIVE",
        "reservationDate": "2025-01-20T03:00:00.000Z",
        "expectedReturnDate": "2025-02-01T03:00:00.000Z",
        "daysUntilExpected": 5,
        "isExpired": false,
        "initialCondition": "GOOD",
        "conditionNotes": null,
        "fulfilledDate": null,
        "cancelledDate": null,
        "cancelledReason": null
      }
    ]
  }
}
```

Notes:

- `daysUntilExpected` is positive if the expected return date is in the future; negative if past.
- `isExpired` is true when `expectedReturnDate` is in the past and `status` is `PENDING` (for mobile we surface it with the computed boolean).

## 4) Create Reservation

POST `/api/mobile/users/{userId}/books/{bookId}/reserve`

Request body:

```json
{
  "expectedReturnDate": "2025-02-01T00:00:00.000Z",
  "initialCondition": "GOOD",
  "conditionNotes": "Slightly worn cover"
}
```

Validation rules and behaviors:

- `expectedReturnDate` is required (ISO date string)
- `initialCondition` is required; one of: `EXCELLENT`, `GOOD`, `FAIR`, `POOR`, `DAMAGED`
- Rejects when:
  - User not found or not ACTIVE
  - Book not found
  - Book has available copies (no reservation needed): `BOOK_AVAILABLE`
  - User already has an ACTIVE/READY reservation for the same book: `DUPLICATE_RESERVATION`
  - User has overdue books: `OVERDUE_BOOKS`
  - User is currently borrowing the same book: `ALREADY_BORROWED`

Successful response example:

```json
{
  "success": true,
  "message": "Book reserved successfully",
  "data": {
    "reservationId": "res_abc123",
    "bookId": "book-1",
    "userId": "user-1",
    "reservationDate": "2025-01-27T03:00:00.000Z",
    "expectedReturnDate": "2025-02-01T00:00:00.000Z",
    "status": "ACTIVE",
    "initialCondition": "GOOD",
    "conditionNotes": "Slightly worn cover"
  }
}
```

## 5) Cancel Reservation

DELETE `/api/mobile/users/{userId}/reservations/{reservationId}`

Request body (JSON):

```json
{ "reason": "No longer needed" }
```

Validation rules and behaviors:

- Rejects when:
  - User not found: `USER_NOT_FOUND`
  - Reservation not found for user: `RESERVATION_NOT_FOUND`
  - Already fulfilled: `RESERVATION_FULFILLED`
  - Already cancelled: `RESERVATION_ALREADY_CANCELLED`
- On success: updates status to `CANCELLED`, sets `cancelledDate`, and persists `cancelledReason`. If a specific copy was reserved, it is released.

Successful response example:

```json
{
  "success": true,
  "message": "Reservation cancelled successfully",
  "data": {
    "reservationId": "res_abc123",
    "status": "CANCELLED",
    "cancelledDate": "2025-01-27T03:00:00.000Z",
    "cancelledReason": "No longer needed"
  }
}
```

## 6) UI/UX Recommendations

- List page: tabs/filters for `All`, `Active`, `Ready`, `Fulfilled`, `Cancelled` mapping to the `status` query.
- Card contents: show `bookTitle`, `bookAuthor`, `reservationDate`, `expectedReturnDate`, and chip for `status`.
- Expiry indicator: use `daysUntilExpected` to show countdown; flag when negative (overdue expected return).
- Cancel action: confirm dialog collecting a short `reason` before sending DELETE.
- Empty states: clear messaging per filter; provide navigation to search/browse books.

## 7) Example Frontend Service (JS)

```javascript
const BASE_URL = "https://kcmi-library-system.vercel.app";
const token = "<base64-json-token>";

export async function listReservations(userId, status = "all") {
  const res = await fetch(
    `${BASE_URL}/api/mobile/users/${userId}/reservations?status=${encodeURIComponent(
      status
    )}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return res.json();
}

export async function createReservation(userId, bookId, payload) {
  const res = await fetch(
    `${BASE_URL}/api/mobile/users/${userId}/books/${bookId}/reserve`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  return res.json();
}

export async function cancelReservation(userId, reservationId, reason) {
  const res = await fetch(
    `${BASE_URL}/api/mobile/users/${userId}/reservations/${reservationId}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ reason }),
    }
  );
  return res.json();
}
```

## 8) Error Handling (Frontend)

- Inspect `response.ok` and surface `error.message` from JSON shape `{ success: false, error: { code, message } }` when present.
- Key codes to handle:
  - `BOOK_AVAILABLE`: redirect to borrow flow when copies exist
  - `DUPLICATE_RESERVATION`: show info that a reservation already exists
  - `OVERDUE_BOOKS`: require resolving overdue items before reserving
  - `ALREADY_BORROWED`: prevent duplicate borrow/reservation
  - `USER_INACTIVE`: prompt user to contact support/admin

## 9) Quick Test Matrix

- Reserve with all valid fields → 200 success
- Reserve with missing `expectedReturnDate` → 400 `MISSING_REQUIRED_FIELD`
- Reserve with invalid `initialCondition` → 400 `INVALID_CONDITION_VALUE`
- Reserve when book has available copies → 400 `BOOK_AVAILABLE`
- Reserve when user has overdue books → 400 `OVERDUE_BOOKS`
- Cancel a reservation (ACTIVE) → 200 success
- Cancel an already cancelled reservation → 400 `RESERVATION_ALREADY_CANCELLED`

---

This document is the single source of truth for Mobile Reservations integration. Share with frontend to implement list, create, and cancel reservations quickly and correctly.
