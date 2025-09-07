## API Specification: Loan Renewal + Lost/Damage Reporting (with Librarian Approval)

This document defines the endpoints, payloads, status transitions, validations, and side effects for implementing loan renewals and lost/damage reporting. It aligns with existing route handlers using Next.js Route Handlers and Prisma (see `src/app/api/borrow-requests/[id]/route.ts`).

### Guiding Principles

- **Approval first**: Patron actions create requests; librarians approve/reject. No auto-processing without approval.
- **Immutable audit trail**: Every state change writes an audit record.
- **Consistent statuses**: Reuse `PENDING`, `APPROVED`, `REJECTED` style where possible.
- **Idempotent actions**: Approve/reject endpoints are idempotent; repeated calls return current state.

---

## Data Model Additions (Prisma)

These models can be merged into your existing schema. Names are suggestions—adapt to your current naming.

```prisma
model Loan {
  id                 String   @id @default(cuid())
  userId             String
  bookId             String
  copyId             String
  borrowedAt         DateTime
  dueAt              DateTime
  returnedAt         DateTime?
  status             LoanStatus // ACTIVE | OVERDUE | RETURNED | LOST | CLOSED
  renewalsCount      Int       @default(0)
  maxRenewalsAllowed Int       @default(2)
  // relations
  renewals           RenewalRequest[]
  incidents          IncidentReport[]
}

enum LoanStatus {
  ACTIVE
  OVERDUE
  RETURNED
  LOST
  CLOSED
}

model RenewalRequest {
  id           String   @id @default(cuid())
  loanId       String
  requestedBy  String   // patron id
  requestedAt  DateTime @default(now())
  status       ApprovalStatus // PENDING | APPROVED | REJECTED | CANCELLED
  approvedBy   String?
  approvedAt   DateTime?
  rejectedBy   String?
  rejectedAt   DateTime?
  rejectionReason String?
  // outcome
  extendedDueAt DateTime? // set when approved
  // relations
  loan         Loan     @relation(fields: [loanId], references: [id])
}

enum ApprovalStatus {
  PENDING
  APPROVED
  REJECTED
  CANCELLED
}

model IncidentReport {
  id             String   @id @default(cuid())
  loanId         String
  type           IncidentType // LOST | DAMAGED
  description    String?
  photos         Json? // array of URLs or metadata
  reportedBy     String    // patron id
  reportedAt     DateTime  @default(now())
  status         ApprovalStatus // PENDING | APPROVED | REJECTED | CANCELLED
  approvedBy     String?
  approvedAt     DateTime?
  rejectedBy     String?
  rejectedAt     DateTime?
  rejectionReason String?
  // resolved outcome
  assessedFeeCents Int? // fee assessed upon approval
  resolutionNotes  String?
  // relations
  loan           Loan      @relation(fields: [loanId], references: [id])
}

enum IncidentType {
  LOST
  DAMAGED
}

model Fine {
  id         String   @id @default(cuid())
  userId     String
  loanId     String?
  amountCents Int
  reason     String
  createdAt  DateTime @default(now())
  status     FineStatus // UNPAID | PAID | WAIVED
}

enum FineStatus {
  UNPAID
  PAID
  WAIVED
}

model AuditLog {
  id        String   @id @default(cuid())
  actorId   String?  // null for system
  action    String   // e.g. RENEWAL_REQUEST_CREATED, INCIDENT_APPROVED
  entity    String   // e.g. RenewalRequest, IncidentReport, Loan
  entityId  String
  metadata  Json?
  createdAt DateTime @default(now())
}
```

Book copy status impacts (existing `BookCopy` model):

- On lost approval: set `BookCopy.status = 'LOST'`.
- On damage approval: set `BookCopy.status = 'DAMAGED'` (or keep `AVAILABLE` with a `condition` downgrade, per your `BookConditionService`).

---

## Endpoint Overview

- Renewal

  - POST `/api/loans/[loanId]/renew` → Create renewal request (PENDING)
  - PATCH `/api/loans/[loanId]/renew/[renewalId]` → Approve/Reject

- Lost/Damage
  - POST `/api/loans/[loanId]/incident` → Create incident report (LOST or DAMAGED) PENDING
  - PATCH `/api/loans/[loanId]/incident/[incidentId]` → Approve/Reject and apply outcomes

Implementation notes:

- Use `NextResponse.json({ success, data?, error? }, { status })` shape, consistent with `borrow-requests`.
- Require librarian approval on PATCH routes. Support `librarianId` or `'system'` for automation but keep manual approval as default.

---

## Common Validation Rules

- Identify loan: must exist and belong to requesting user for POST endpoints.
- Loan must be `ACTIVE` or `OVERDUE` for renewal; cannot renew `RETURNED`, `LOST`, `CLOSED`.
- Only one `PENDING` renewal per loan at a time.
- Max renewals: `loan.renewalsCount < loan.maxRenewalsAllowed`.
- If overdue beyond a configured grace (e.g., 7 days), disallow renewal.
- If any `PENDING` incident exists on the loan, block renewal until resolved.
- For incidents: cannot file if loan is already `RETURNED` or `CLOSED`.
- PATCH actions accept `action` in {`APPROVE`, `REJECT`}.
- PATCH requires a valid librarian when `processedBy` is not `'system'`.

Error codes (examples):

- `LOAN_NOT_FOUND`, `UNAUTHORIZED`, `INVALID_ACTION`, `REQUEST_ALREADY_PROCESSED`, `VALIDATION_FAILED`.

---

## Renewal: Create Request

POST `/api/loans/[loanId]/renew`

Request body:

```json
{
  "requestedBy": "<userId>",
  "notes": "optional"
}
```

Behavior:

- Validate rules above.
- Create `RenewalRequest` with `status = PENDING`.
- Write `AuditLog` with action `RENEWAL_REQUEST_CREATED`.

Response 201:

```json
{
  "success": true,
  "data": {
    "renewalId": "<id>",
    "status": "PENDING",
    "loanId": "<loanId>"
  }
}
```

---

## Renewal: Approve/Reject

PATCH `/api/loans/[loanId]/renew/[renewalId]`

Request body:

```json
{
  "action": "APPROVE",
  "librarianId": "<userId>",
  "extensionDays": 7
}
```

or

```json
{
  "action": "REJECT",
  "librarianId": "<userId>",
  "rejectionReason": "Overdue beyond limit"
}
```

Approve behavior:

- Ensure renewal status is `PENDING`.
- Calculate new `dueAt = max(now, current dueAt) + extensionDays` with a safe bound (e.g., max 14 days per renewal).
- Update `Loan`:
  - `dueAt = newDueAt`
  - `renewalsCount += 1`
  - If previously `OVERDUE` and now in future, set `status = ACTIVE`.
- Update `RenewalRequest`:
  - `status = APPROVED`, `approvedBy`, `approvedAt`, `extendedDueAt`.
- Write `AuditLog` with action `RENEWAL_APPROVED`.

Reject behavior:

- Set `status = REJECTED`, `rejectedBy`, `rejectedAt`, `rejectionReason`.
- Write `AuditLog` with action `RENEWAL_REJECTED`.

Response 200:

```json
{
  "success": true,
  "message": "Renewal approved.",
  "data": {
    "loanId": "<loanId>",
    "renewalId": "<id>",
    "status": "APPROVED",
    "newDueAt": "2025-01-31T00:00:00.000Z"
  }
}
```

---

## Incident: Create Lost/Damage Report

POST `/api/loans/[loanId]/incident`

Request body:

```json
{
  "type": "LOST", // or "DAMAGED"
  "reportedBy": "<userId>",
  "description": "optional",
  "photos": [{ "url": "https://...", "label": "front cover" }]
}
```

Behavior:

- Validate loan state (not RETURNED/CLOSED).
- Create `IncidentReport` with `status = PENDING`.
- If `type = DAMAGED`, optionally pre-run `BookConditionService` to snapshot current condition.
- Write `AuditLog` with action `INCIDENT_REPORTED`.

Response 201:

```json
{
  "success": true,
  "data": {
    "incidentId": "<id>",
    "status": "PENDING",
    "type": "LOST"
  }
}
```

---

## Incident: Approve/Reject + Outcomes

PATCH `/api/loans/[loanId]/incident/[incidentId]`

Request body (approve lost):

```json
{
  "action": "APPROVE",
  "librarianId": "<userId>",
  "assessedFeeCents": 25000,
  "resolutionNotes": "Replacement fee"
}
```

Request body (approve damage):

```json
{
  "action": "APPROVE",
  "librarianId": "<userId>",
  "assessedFeeCents": 5000,
  "resolutionNotes": "Torn pages; downgraded condition to FAIR"
}
```

Request body (reject):

```json
{
  "action": "REJECT",
  "librarianId": "<userId>",
  "rejectionReason": "Submitted in error"
}
```

Approve behavior (lost):

- Update `IncidentReport` to `APPROVED`, set `assessedFeeCents`, `approvedBy/At`, `resolutionNotes`.
- Update `Loan` to `status = LOST` and set `returnedAt = null`.
- Update `BookCopy.status = 'LOST'`.
- Create `Fine` for `userId` with `reason = 'Book lost'` and `amountCents`.
- Write `AuditLog` with action `INCIDENT_APPROVED`.

Approve behavior (damaged):

- Update `IncidentReport` to `APPROVED` with fee if any.
- Update `BookCopy` condition via `BookConditionService` and optionally set `status = 'DAMAGED'`.
- If damage severe and book cannot circulate, set `Loan.status = CLOSED` and require return replacement; otherwise keep `Loan.status` unchanged.
- Create `Fine` with `reason = 'Book damaged'` when fee > 0.
- Write `AuditLog`.

Reject behavior:

- Set status `REJECTED`, save `rejectionReason`.
- No changes to `Loan` or `BookCopy`.
- Write `AuditLog`.

Response 200:

```json
{
  "success": true,
  "message": "Incident approved.",
  "data": {
    "incidentId": "<id>",
    "status": "APPROVED",
    "assessedFeeCents": 25000
  }
}
```

---

## Security & Authorization

- POST endpoints: user must be the loan owner or a librarian acting on behalf of the user.
- PATCH endpoints: user must be a librarian. Validate `librarianId` exists (`User.role in {LIBRARIAN, ADMIN}`) similar to `borrow-requests`.
- Rate-limit POST endpoints to prevent abuse.

---

## Idempotency & Concurrency

- Use a unique key per request (e.g., header `Idempotency-Key`) to deduplicate POST retries.
- Wrap PATCH approvals in a transaction: recheck current status is `PENDING`; otherwise return `REQUEST_ALREADY_PROCESSED`.

---

## Suggested Route Handler Shapes

File layout (Next.js App Router):

```
src/app/api/loans/[loanId]/renew/route.ts           // POST create renewal
src/app/api/loans/[loanId]/renew/[renewalId]/route.ts // PATCH approve/reject
src/app/api/loans/[loanId]/incident/route.ts        // POST create incident
src/app/api/loans/[loanId]/incident/[incidentId]/route.ts // PATCH approve/reject
```

Handlers should follow the pattern from `borrow-requests`:

- Parse and validate input.
- Load entities including related `loan`, `user`, `book`, `copy`.
- Verify librarian on PATCH (`processedBy` set to `null` when `'system'`).
- Update statuses and write `AuditLog`.
- Return `{ success, data }`.

---

## Response Shapes (canonical)

On success:

```json
{
  "success": true,
  "data": {
    /* entity fields */
  }
}
```

On error:

```json
{
  "success": false,
  "error": { "code": "VALIDATION_FAILED", "message": "Max renewals reached" }
}
```

---

## Notifications (optional but recommended)

- On create PENDING: notify librarians’ queue.
- On approval/rejection: notify patron via email/In-App.

---

## Auditing Examples

- `RENEWAL_REQUEST_CREATED` { loanId, requestedBy }
- `RENEWAL_APPROVED` { renewalId, loanId, approvedBy, extensionDays }
- `INCIDENT_REPORTED` { incidentId, loanId, type }
- `INCIDENT_APPROVED` { incidentId, loanId, type, assessedFeeCents }

---

## Edge Cases

- Loan already returned: reject renewal/incident with `VALIDATION_FAILED`.
- Overlapping approvals: transactionally enforce single `PENDING` item; others become `CANCELLED`.
- Due date in past on renewal approve: extend from `now`.
- Patron with unpaid fines above threshold: block renewal with `UNPAID_FINES_LIMIT`.

---

## Implementation Checklist

- Add models and run migration.
- Implement POST renew and incident endpoints.
- Implement PATCH approve/reject endpoints.
- Add unit tests for validations and transitions.
- Integrate fines and `BookConditionService` where relevant.
- Add audit logging.

This spec is designed to be directly implementable within your current API conventions and approval workflow patterns.

---

## Mobile Integration Mapping (Real Routes + Modules)

To use the real Mobile API and surface items in the correct user-facing tabs, implement the following under `src/app/api/mobile/`:

- Renewals stored under the Reservations module

  - Paths:
    - POST `/api/mobile/users/[id]/books/[bookId]/renew` → create renewal request with `status = PENDING` (no immediate due date change)
    - GET `/api/mobile/users/[id]/books/[bookId]/renew` → list all renewal requests for this book/user
    - PATCH `/api/mobile/users/[id]/books/[bookId]/renew/[renewalId]` → librarian approves/rejects
  - Storage: persist to a `RenewalRequest` table (or equivalent) referencing the active `borrowtransaction`.
  - Reservations tab: update `/api/mobile/users/[id]/reservations` to optionally include `renewals` via `?include=renewals`, or keep renew listing on the renew route. The mobile frontend can show renewal statuses (PENDING/APPROVED/REJECTED) in the Reservations UI.

- Lost/Damaged reports stored under the Lost/Damaged module

  - Paths:
    - POST `/api/mobile/users/[id]/books/[bookId]/report` → create incident report with `status = PENDING` (do not alter `bookcopy.status` yet)
    - GET `/api/mobile/users/[id]/books/[bookId]/report` → list incident reports for this book/user so the user can see statuses
    - PATCH `/api/mobile/users/[id]/books/[bookId]/report/[incidentId]` → librarian approves/rejects and applies outcomes
  - On approval LOST: set `bookcopy.status = 'LOST'`, create fine using existing fines model (same shape as Return), write audit.
  - On approval DAMAGED: update condition via `BookConditionService`, set `bookcopy.status` to `'DAMAGED'` when unfit; optionally keep `AVAILABLE` if minor damage; create fine when applicable; write audit.

- Auth and envelopes

  - Use the existing mobile Bearer flow (`src/app/api/mobile/auth.ts`) where available; keep CORS/OPTIONS on report routes as implemented.
  - Preserve the mobile response envelope `{ success: true, data }` and `{ success: false, error: { code, message } }`.

- Notes on current code adjustments
  - `renew/route.ts`: move due date update and `renewalCount` increment from POST into a new PATCH approval handler.
  - `report/route.ts`: remove immediate `bookcopy.status` mutation from POST and apply it only in the new PATCH approval handler.
  - Add two new PATCH handlers at:
    - `src/app/api/mobile/users/[id]/books/[bookId]/renew/[renewalId]/route.ts`
    - `src/app/api/mobile/users/[id]/books/[bookId]/report/[incidentId]/route.ts`
  - Optional: add GET handlers to list renewals/reports so users can view status in-app.
