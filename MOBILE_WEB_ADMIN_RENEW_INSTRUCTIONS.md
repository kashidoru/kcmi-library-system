## Web Admin – Renewal Requests Tab: Switch to Approval-First Data Source

Use this to wire the admin Renewal Requests tab to the new approval-first backend.

---

### 1) Data Source (REQUIRED)

- Replace the tab’s fetch with:
  - GET `/api/renewal-requests?status=PENDING&page=1&limit=50`
  - Optional filters:
    - `status=ALL|PENDING|APPROVED|REJECTED|CANCELLED`
    - `userId=<borrowerId>`

Expected 200 JSON

```json
{
  "success": true,
  "data": [
    {
      "id": "rr-...",
      "userId": "...",
      "borrowerName": "First Last",
      "userRole": "STUDENT|TEACHER|...",
      "transactionId": "bt-...",
      "bookId": "...",
      "copyId": "...",
      "bookTitle": "...",
      "bookAuthor": "...",
      "copyNumber": 1,
      "currentDueDate": "ISO",
      "requestedDueDate": "ISO",
      "status": "PENDING",
      "requestDate": "ISO",
      "reason": "Extension requested",
      "daysLeft": 12
    }
  ],
  "page": 1,
  "limit": 50,
  "total": 1,
  "totalPages": 1
}
```

---

### 2) UI Mapping (Columns)

- Transaction ID → `id`
- Borrower → `borrowerName` (and show `userRole` as subtext)
- Book → `bookTitle` (include `copyNumber`)
- Current Due Date → `currentDueDate`
- Requested Due Date → `requestedDueDate`
- Days Left → `daysLeft`
- Status → `status`
- Requested On → `requestDate`
- Notes → `reason`

---

### 3) Approve / Reject (Actions)

- Approve:

  - PATCH `/api/renewal-requests/{id}`
  - Body: `{ "action": "approve", "approvedBy": "<librarianId>" }`
  - On 200: refresh list (due date has been updated on the transaction)

- Reject:
  - PATCH `/api/renewal-requests/{id}`
  - Body: `{ "action": "reject", "approvedBy": "<librarianId>", "reason": "<optional text>" }`
  - On 200: refresh list

---

### 4) Minimal Fetch Example (TS/JS)

```ts
// list pending
const res = await fetch(`/api/renewal-requests?status=PENDING&page=1&limit=50`);
const { success, data } = await res.json();
if (success) setRows(data);
else setRows([]);

// approve
await fetch(`/api/renewal-requests/${id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "approve", approvedBy }),
});

// reject
await fetch(`/api/renewal-requests/${id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "reject", approvedBy, reason }),
});
```

---

### 5) Notes

- Do not query `/api/borrow-transactions` for this tab anymore; that endpoint filters active loans and won’t reflect approval-first renewals.
- The mobile app already submits PENDING renewals; after this wiring, they will appear here for approval.

---

### 6) Quick Checklist (Copy/Paste for Devs)

- [ ] Replace fetch with `GET /api/renewal-requests?status=PENDING&page=1&limit=50`.
- [ ] Use `rows = response.data` (array), not `response.data.renewals`.
- [ ] Map columns: `id, borrowerName, userRole, bookTitle, copyNumber, currentDueDate, requestedDueDate, daysLeft, status, requestDate, reason`.
- [ ] Approve → `PATCH /api/renewal-requests/{id}` body `{ action:'approve', approvedBy }`; refetch.
- [ ] Reject → `PATCH /api/renewal-requests/{id}` body `{ action:'reject', approvedBy, reason }`; refetch.
- [ ] Remove any client-side “due within 3 days” filters from this tab.
- [ ] Sanity check in browser: open `/api/renewal-requests?status=PENDING&page=1&limit=50` and confirm `success:true` with data.
