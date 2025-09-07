### Mobile Frontend Integration: Book Requests (Requesting New Books Not In Inventory)

This API lets teachers (or any user) request new books that are not yet in the library inventory. Different from Borrow Requests.

#### Endpoints

- Create request (mobile):
  - POST `/api/book-requests`
- List requests (filterable):
  - GET `/api/book-requests?status=pending|approved|rejected|all&userId={USER_ID}`
  - Omit `userId` to fetch all requests (admin view)
- Update/review request (admin):
  - PATCH `/api/book-requests`

#### Status & Fields

- `status`: `PENDING` | `APPROVED` | `REJECTED`
- `priority`: `LOW` | `MEDIUM` | `HIGH` (defaults to MEDIUM)
- `adminStatus` and `notes`: optional admin-only fields on review

#### Create Request

Request (JSON):

```json
{
  "userId": "usr_123",
  "bookTitle": "Clean Architecture",
  "author": "Robert C. Martin",
  "isbn": "9780134494166",
  "publisher": "Pearson",
  "edition": "1",
  "estimatedPrice": 2500,
  "justification": "Required for Software Engineering course",
  "priority": "HIGH"
}
```

Response 201 (JSON):

```json
{
  "id": "uuid",
  "userId": "usr_123",
  "bookTitle": "Clean Architecture",
  "author": "Robert C. Martin",
  "isbn": "9780134494166",
  "publisher": "Pearson",
  "edition": "1",
  "estimatedPrice": 2500,
  "justification": "Required for Software Engineering course",
  "priority": "HIGH",
  "status": "PENDING",
  "dateRequested": "2024-09-10T10:11:12.000Z",
  "user": {
    "id": "usr_123",
    "firstName": "Jane",
    "lastName": "Teacher",
    "email": "jane@school.edu",
    "role": "TEACHER",
    "department": "IT"
  }
}
```

Client-side notes:

- Required fields: `userId`, `bookTitle`, `author`, `publisher`, `justification`
- Idempotency: duplicate submissions with the same key fields within ~10 seconds are suppressed and return 200 with `{ "message": "Duplicate book request suppressed" }` — show a non-error toast in this case.

#### List Requests

GET `/api/book-requests?status=pending&userId=usr_123`

Response 200 (JSON):

```json
[
  {
    "id": "uuid",
    "requesterName": "Jane Teacher",
    "requesterEmail": "jane@school.edu",
    "requesterRole": "TEACHER",
    "requesterDepartment": "IT",
    "bookTitle": "Clean Architecture",
    "author": "Robert C. Martin",
    "isbn": "9780134494166",
    "publisher": "Pearson",
    "edition": "1",
    "estimatedPrice": 2500,
    "justification": "Required for Software Engineering course",
    "priority": "HIGH",
    "status": "PENDING",
    "dateRequested": "2024-09-10T10:11:12.000Z",
    "dateReviewed": null,
    "reviewedBy": null,
    "adminStatus": null,
    "notes": null
  }
]
```

UI suggestions:

- Teacher view: filter by `status` and show own requests via `userId`
- Admin view: omit `userId` to show all; add tabs for `All/Pending/Approved/Rejected`

#### Review/Update (Admin)

PATCH `/api/book-requests`

Request (JSON):

```json
{
  "id": "uuid",
  "status": "APPROVED",
  "reviewedBy": "admin_001",
  "adminStatus": "For Q4 procurement",
  "notes": "Approved for purchase"
}
```

Response 200 (JSON): updated request object (same shape as create response).

#### Error Handling

- 400: Missing required fields or invalid payload
- 500: Server error `{ "error": "Failed to ..." }`
- Duplicate suppression (create): 200 with `{ "message": "Duplicate book request suppressed" }`

#### Example Hook (React/TS)

```ts
export async function createBookRequest(payload: {
  userId: string;
  bookTitle: string;
  author: string;
  isbn?: string;
  publisher: string;
  edition?: string;
  estimatedPrice?: number;
  justification: string;
  priority?: "LOW" | "MEDIUM" | "HIGH";
}) {
  const res = await fetch("/api/book-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.status === 200) {
    const json = await res.json();
    if (json?.message?.includes("Duplicate")) return { duplicate: true };
  }
  if (!res.ok) throw new Error("Failed to create book request");
  return res.json();
}

export async function fetchBookRequests(params: {
  status?: string;
  userId?: string;
}) {
  const qs = new URLSearchParams();
  if (params.status) qs.set("status", params.status);
  if (params.userId) qs.set("userId", params.userId);
  const res = await fetch(`/api/book-requests?${qs.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch book requests");
  return res.json();
}

export async function reviewBookRequest(payload: {
  id: string;
  status: "APPROVED" | "REJECTED";
  reviewedBy: string;
  adminStatus?: string | null;
  notes?: string | null;
}) {
  const res = await fetch("/api/book-requests", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update book request");
  return res.json();
}
```
