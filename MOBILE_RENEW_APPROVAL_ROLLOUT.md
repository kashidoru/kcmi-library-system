## Mobile Renew → Approval-First Rollout (Minimal, Drop‑in)

Goal: When the borrower taps Renew in the mobile app, it should NOT extend the due date immediately. Instead, it must create a renewal request that librarians approve/reject. Also enforce: cannot renew when the book is overdue or the copy is reserved by another user.

This guide provides drop‑in server handlers and client usage notes. Use only what you need; each section is self‑contained.

---

### What you have today (baseline)

- Return API: works.
- Report API: works (requires Bearer token).
- Renew API: currently extends due date immediately (we removed the 500 already). This guide converts Renew to approval‑first.

---

## A) Server changes (Next.js App Router)

Use the handlers below as copy‑paste replacements. They auto‑create a small `renewal_request` table if it doesn’t exist (no migration required). If you prefer migrations, you can ignore the auto‑create and add a Prisma model later.

Files and exports:

- POST `/api/mobile/users/[id]/books/[bookId]/renew` → creates a PENDING renewal request (no due‑date change)
- GET `/api/mobile/users/[id]/requests` → list a user’s renewal requests
- PATCH `/api/renewal-requests/[id]` → approve or reject (admin)

Copy the code blocks into your repo at the indicated paths.

```ts
// File: src/app/api/_shared/renewal-utils.ts (helper you can reuse)
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json(
    { success: false, error: { code, message } },
    { status }
  );
}

export async function ensureRenewalTable() {
  // MySQL-compatible; safe to run multiple times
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

```ts
// A1) File: src/app/api/mobile/users/[id]/books/[bookId]/renew/route.ts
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

    // Active borrow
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
    ) {
      return jsonError(
        409,
        "RESERVATION_CONFLICT",
        "Copy is reserved by another user"
      );
    }

    // Suppress duplicates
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
    const id = `rr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const record = await prisma.renewal_request.create({
      data: {
        id,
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

```ts
// A2) File: src/app/api/mobile/users/[id]/requests/route.ts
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

```ts
// A3) File: src/app/api/renewal-requests/[id]/route.ts (admin approve/reject)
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

## B) Mobile integration (what to send and expect)

1. Submit renewal request

```ts
await fetch(`/api/mobile/users/${userId}/books/${bookId}/renew`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ copyId, reason, notes }),
});
// Success (no due date change): { success:true, data:{ requestId, status:'PENDING', currentDueDate, requestedDueDate } }
// Errors: MISSING_COPY_ID, BORROW_NOT_FOUND, OVERDUE_BOOK, RESERVATION_CONFLICT, REQUEST_EXISTS
```

2. Show pending requests for the user (Renewal Requests tab)

```ts
const res = await fetch(`/api/mobile/users/${userId}/requests?type=renewals`);
const { data } = await res.json();
// data.renewals: [{ id, bookId, copyId, bookTitle, currentDueDate, requestedDueDate, status, requestDate }]
```

3. Admin approval

- Approve: `PATCH /api/renewal-requests/{id}` body `{ action:'approve', approvedBy:'<librarianId>' }`
- Reject: `PATCH /api/renewal-requests/{id}` body `{ action:'reject',  approvedBy:'<librarianId>', reason:'...' }`

---

## C) Business rules (server + client)

- Cannot renew if the book is overdue → server returns `OVERDUE_BOOK` (400); block in UI.
- Cannot renew if the copy is reserved by someone else → `RESERVATION_CONFLICT` (409); block in UI.
- Do not change due date on request creation; only on approval.

---

## D) Rollout steps

1. Add the helper file `_shared/renewal-utils.ts` and the three route handlers above.
2. Deploy backend.
3. Update the mobile app to:
   - Call Renew → show "submitted for approval" on success
   - Fetch `GET /api/mobile/users/{id}/requests?type=renewals` to display status
   - Handle error codes as described
4. (Optional) Wire the Admin UI buttons to call `PATCH /api/renewal-requests/{id}` approve/reject.

This switches Renew from immediate extension to approval‑first with the smallest possible change set.
