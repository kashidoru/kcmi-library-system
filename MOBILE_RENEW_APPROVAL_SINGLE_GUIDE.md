## Mobile Renew: Approval-First – Single Source of Truth (Frontend + Backend)

This file is the only guide you need. It explains:

- What’s happening now and why you see “renew completed automatically”.
- Who must change what (frontend vs backend) and why.
- Exactly how to switch to approval-first renewals using minimal changes.
- The precise request/response shapes the mobile app must follow.

Short verdict

- The mobile team is currently calling a renew endpoint that immediately extends the due date. That is why renew “completes automatically”. There’s no misunderstanding in their data payload; it’s the endpoint’s behavior.
- To make renew go to librarian approval first, we must change the backend route behavior (server-side) and have mobile show the new PENDING status. Both sides have clear actions below.

---

## 1) Current Behavior vs Desired Behavior

- Current: `POST /api/mobile/users/{id}/books/{bookId}/renew` extends due date immediately (we already removed the 500 by dropping `renewalCount`).
- Desired: The same route should create a renewal REQUEST (status PENDING) without changing due date. Librarian approves/rejects in admin.

Business rules (must be enforced by server and surfaced by mobile):

- Cannot renew if the book is overdue → `OVERDUE_BOOK` (400).
- Cannot renew if the copy is reserved by another user → `RESERVATION_CONFLICT` (409).
- Duplicate pending request is blocked → `REQUEST_EXISTS` (400).

---

## 2) Responsibilities: Who changes what?

- Backend (our side): Change the renew route to create PENDING renewal requests (no due-date change), add a user-facing GET to list requests, and an admin PATCH to approve/reject. Minimal, drop‑in code provided below.
- Mobile (frontend team):
  - Keep sending `{ copyId }` and optional `reason`, `notes` to the same renew URL.
  - Expect a PENDING request response (no immediate due-date change) and show “submitted for approval”.
  - Fetch the user’s renewal requests list to render the status in their app.
  - Handle server error codes (`OVERDUE_BOOK`, `RESERVATION_CONFLICT`, etc.).

If the mobile team keeps calling the old immediate-renew endpoint, it will continue to “complete”. After we apply the backend changes below, their calls will produce PENDING requests instead. They do not need to change endpoints, only UI messaging and status rendering.

---

## 3) Backend – Drop‑in Handlers (Approval-First)

These three handlers switch renew to approval-first. They include a helper to auto‑create the `renewal_request` table (MySQL‑compatible). If you prefer Prisma migrations, delete the auto‑create function and add a proper model later.

Create helper (shared):

```ts
// File: src/app/api/_shared/renewal-utils.ts
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status }
  );
}

export async function ensureRenewalTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS renewal_request (
      id VARCHAR(255) PRIMARY KEY,
      borrowTransactionId VARCHAR(255) NOT NULL,
      userId VARCHAR(255) NOT NULL,
      bookId VARCHAR(255) NOT NULL,
      bookCopyId VARCHAR(255) NOT NULL,
      currentDueDate DATETIME(3) NOT NULL,
      requestedDueDate DATETIME(3) NOT NULL,
      reason TEXT NULL,
      notes TEXT NULL,
      status ENUM('PENDING','APPROVED','REJECTED','CANCELLED') DEFAULT 'PENDING',
      requestDate DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      approvedDate DATETIME(3) NULL,
      approvedBy VARCHAR(255) NULL,
      rejectionReason TEXT NULL,
      createdAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      updatedAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_renewal_user (userId),
      INDEX idx_renewal_status (status),
      INDEX idx_renewal_date (requestDate)
    );
  `);
}
```

Mobile renew (create request, no due-date change):

```ts
// File: src/app/api/mobile/users/[id]/books/[bookId]/renew/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ensureRenewalTable,
  jsonError,
} from "../../../../../../_shared/renewal-utils";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; bookId: string } }
) {
  try {
    await ensureRenewalTable();

    const { id: userId, bookId } = params;
    const body = await request.json().catch(() => ({}));
    const copyId: string | undefined = body.copyId;
    const reason: string | undefined = body.reason;
    const notes: string | undefined = body.notes;

    if (!copyId) return jsonError(400, "MISSING_COPY_ID", "copyId is required");

    const borrow = await prisma.borrowtransaction.findFirst({
      where: { userId, bookId, bookCopyId: copyId, returnDate: null },
      include: {
        book: { select: { id: true, title: true, author: true } },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            status: true,
            reservedByUserId: true,
          },
        },
      },
    });
    if (!borrow)
      return jsonError(404, "BORROW_NOT_FOUND", "No active borrow found");

    const now = new Date();
    if (borrow.dueDate && borrow.dueDate < now)
      return jsonError(400, "OVERDUE_BOOK", "Cannot renew overdue book");
    if (
      borrow.bookcopy?.reservedByUserId &&
      borrow.bookcopy.reservedByUserId !== userId
    )
      return jsonError(
        409,
        "RESERVATION_CONFLICT",
        "Copy is reserved by another user"
      );

    const pending = await prisma.renewal_request.findFirst({
      where: { borrowTransactionId: borrow.id, status: "PENDING" as any },
      select: { id: true },
    });
    if (pending)
      return jsonError(
        400,
        "REQUEST_EXISTS",
        "Renewal request already pending"
      );

    const requestedDueDate = new Date(
      (borrow.dueDate ?? now).getTime() + 14 * 24 * 60 * 60 * 1000
    );
    const requestId = `rr-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 10)}`;

    const record = await prisma.renewal_request.create({
      data: {
        id: requestId,
        borrowTransactionId: borrow.id,
        userId,
        bookId,
        bookCopyId: copyId,
        currentDueDate: borrow.dueDate ?? now,
        requestedDueDate,
        reason: reason || "Extension requested",
        notes: notes || "",
        status: "PENDING" as any,
        requestDate: new Date(),
      } as any,
    });

    return NextResponse.json({
      success: true,
      data: {
        requestId: record.id,
        status: record.status,
        currentDueDate: record.currentDueDate,
        requestedDueDate: record.requestedDueDate,
        message: "Renewal request submitted for librarian approval",
      },
    });
  } catch (err) {
    console.error("Renew (approval-first) error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Internal server error");
  }
}
```

List a user’s renewal requests (mobile):

```ts
// File: src/app/api/mobile/users/[id]/requests/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureRenewalTable, jsonError } from "../../../_shared/renewal-utils";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await ensureRenewalTable();
    const { id: userId } = params;
    const url = new URL(request.url);
    const type = (url.searchParams.get("type") || "all").toLowerCase();

    const out: any = { renewals: [] };
    if (type === "all" || type === "renewals") {
      const list = await prisma.renewal_request.findMany({
        where: { userId },
        include: {
          borrowtransaction: {
            include: {
              book: { select: { id: true, title: true, author: true } },
              bookcopy: {
                select: { id: true, copyNumber: true, condition: true },
              },
            },
          },
        },
        orderBy: { requestDate: "desc" },
      });
      out.renewals = list.map((r) => ({
        id: r.id,
        bookId: r.bookId,
        copyId: r.bookCopyId,
        bookTitle: r.borrowtransaction?.book?.title,
        bookAuthor: r.borrowtransaction?.book?.author,
        copyNumber: r.borrowtransaction?.bookcopy?.copyNumber,
        currentDueDate: r.currentDueDate,
        requestedDueDate: r.requestedDueDate,
        status: r.status,
        requestDate: r.requestDate,
        reason: r.reason || undefined,
      }));
    }
    return NextResponse.json({ success: true, data: out });
  } catch (err) {
    console.error("User requests error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Failed to fetch requests");
  }
}
```

Admin approve/reject:

```ts
// File: src/app/api/renewal-requests/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureRenewalTable, jsonError } from "../../_shared/renewal-utils";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await ensureRenewalTable();
    const { id } = params;
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || "").toLowerCase();
    const approvedBy: string | undefined = body.approvedBy;
    const rejectionReason: string | undefined = body.reason;

    const req = await prisma.renewal_request.findUnique({ where: { id } });
    if (!req)
      return jsonError(404, "REQUEST_NOT_FOUND", "Renewal request not found");
    if (req.status !== "PENDING")
      return jsonError(400, "INVALID_STATE", "Request is not pending");

    if (action === "approve") {
      await prisma.borrowtransaction.update({
        where: { id: req.borrowTransactionId },
        data: { dueDate: req.requestedDueDate },
      });
      const upd = await prisma.renewal_request.update({
        where: { id },
        data: {
          status: "APPROVED" as any,
          approvedBy: approvedBy || null,
          approvedDate: new Date(),
          rejectionReason: null,
        },
      });
      return NextResponse.json({
        success: true,
        data: {
          id: upd.id,
          status: upd.status,
          approvedDate: upd.approvedDate,
          message: "Renewal approved, due date updated",
        },
      });
    }

    if (action === "reject") {
      const upd = await prisma.renewal_request.update({
        where: { id },
        data: {
          status: "REJECTED" as any,
          approvedBy: approvedBy || null,
          approvedDate: new Date(),
          rejectionReason: rejectionReason || "Not specified",
        },
      });
      return NextResponse.json({
        success: true,
        data: { id: upd.id, status: upd.status, message: "Renewal rejected" },
      });
    }

    return jsonError(400, "INVALID_ACTION", "Action must be approve or reject");
  } catch (err) {
    console.error("Approve/Reject renewal error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Internal server error");
  }
}
```

---

## 4) Mobile – Exactly what to implement

Submit renewal request (same path as before):

```ts
await fetch(`/api/mobile/users/${userId}/books/${bookId}/renew`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ copyId, reason, notes }),
});
// On 200 success:
// {
//   success: true,
//   data: {
//     requestId: string,
//     status: "PENDING",
//     currentDueDate: string,
//     requestedDueDate: string,
//     message: "Renewal request submitted for librarian approval"
//   }
// }
// No due date change in this response by design.
```

Display user requests (Renewal Requests tab in mobile):

```ts
const r = await fetch(`/api/mobile/users/${userId}/requests?type=renewals`);
const { data } = await r.json();
// data.renewals → array of { id, bookId, copyId, bookTitle, currentDueDate, requestedDueDate, status, requestDate }
```

Handle backend errors in the Renew call:

```ts
type RenewErrCode =
  | "MISSING_COPY_ID"
  | "BORROW_NOT_FOUND"
  | "OVERDUE_BOOK"
  | "RESERVATION_CONFLICT"
  | "REQUEST_EXISTS"
  | "INTERNAL_ERROR";
function humanize(code: RenewErrCode) {
  switch (code) {
    case "OVERDUE_BOOK":
      return "Cannot renew overdue book. Please return it first.";
    case "RESERVATION_CONFLICT":
      return "This copy is reserved by another user. Renewal not allowed.";
    case "BORROW_NOT_FOUND":
      return "No active borrow found for this copy.";
    case "REQUEST_EXISTS":
      return "A renewal request is already pending.";
    default:
      return "Something went wrong. Please try again.";
  }
}
```

---

## 5) Rollout Steps (Checklist)

1. Add `src/app/api/_shared/renewal-utils.ts` and the three routes above.
2. Deploy backend (no migration needed thanks to auto‑create).
3. Mobile app adjusts messaging to “submitted for approval” and renders requests from `GET /api/mobile/users/{id}/requests?type=renewals`.
4. (Optional) Admin UI wires Approve/Reject buttons to `PATCH /api/renewal-requests/{id}`.

This will stop immediate renewals and route all renew actions to librarian approval, while keeping error handling consistent with your rules (no renew when overdue or reserved).
