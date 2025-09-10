### Mobile Renew: Approval-First – Backend Handoff (Single File)

Purpose: Switch mobile renewals to approval-first without changing paths. Return JSON, never HTML. Use raw SQL via Prisma for `renewal_request` (no Prisma model required).

### Endpoints (unchanged paths)

- POST `/api/mobile/users/[id]/books/[bookId]/renew`

  - Body: `{ copyId: string, reason?: string, notes?: string }`
  - Success (always PENDING):

  ```json
  {
    "success": true,
    "data": {
      "requestId": "rr-...",
      "status": "PENDING",
      "currentDueDate": "ISO",
      "requestedDueDate": "ISO",
      "message": "Renewal request submitted for librarian approval"
    }
  }
  ```

  - Errors: 400 `MISSING_COPY_ID` | 404 `BORROW_NOT_FOUND` | 400 `OVERDUE_BOOK` | 409 `RESERVATION_CONFLICT` | 400 `REQUEST_EXISTS`

- GET `/api/mobile/users/[id]/requests?type=renewals`

  - Success:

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
          "status": "PENDING",
          "requestDate": "ISO",
          "reason": "Extension requested"
        }
      ]
    }
  }
  ```

- PATCH `/api/renewal-requests/[id]`
  - Body: `{ action: "approve"|"reject", approvedBy?: string, reason?: string }`
  - approve: set request APPROVED and update `borrowtransaction.dueDate = requestedDueDate`
  - reject: set request REJECTED with optional reason

### Table (auto-create; MySQL)

```sql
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
```

### Shared helper (add once)

File: `src/app/api/_shared/renewal-utils.ts`

```ts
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

### Handlers (drop-in)

1. File: `src/app/api/mobile/users/[id]/books/[bookId]/renew/route.ts`

```ts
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
      include: { book: true, bookcopy: true },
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

    const dup: any[] = await prisma.$queryRawUnsafe(
      `SELECT id FROM renewal_request WHERE borrowTransactionId = ? AND status = 'PENDING' LIMIT 1`,
      borrow.id
    );
    if (dup?.length)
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

    await prisma.$executeRawUnsafe(
      `INSERT INTO renewal_request (id, borrowTransactionId, userId, bookId, bookCopyId, currentDueDate, requestedDueDate, reason, notes, status, requestDate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      requestId,
      borrow.id,
      userId,
      bookId,
      copyId,
      borrow.dueDate ?? now,
      requestedDueDate,
      reason || "Extension requested",
      notes || "",
      new Date()
    );

    return NextResponse.json({
      success: true,
      data: {
        requestId,
        status: "PENDING",
        currentDueDate: borrow.dueDate ?? now,
        requestedDueDate,
        message: "Renewal request submitted for librarian approval",
      },
    });
  } catch (err) {
    console.error("Renew (approval-first) error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Internal server error");
  }
}
```

2. File: `src/app/api/mobile/users/[id]/requests/route.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ensureRenewalTable,
  jsonError,
} from "../../../../_shared/renewal-utils";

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
      const list: any[] = await prisma.$queryRawUnsafe(
        `SELECT rr.*, b.title AS bookTitle, b.author AS bookAuthor, bc.copyNumber AS copyNumber
         FROM renewal_request rr
         LEFT JOIN borrowtransaction bt ON bt.id = rr.borrowTransactionId
         LEFT JOIN book b ON b.id = bt.bookId
         LEFT JOIN bookcopy bc ON bc.id = bt.bookCopyId
         WHERE rr.userId = ?
         ORDER BY rr.requestDate DESC`,
        userId
      );
      out.renewals = (list || []).map((r: any) => ({
        id: r.id,
        bookId: r.bookId,
        copyId: r.bookCopyId,
        bookTitle: r.bookTitle || null,
        bookAuthor: r.bookAuthor || null,
        copyNumber: r.copyNumber || null,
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

3. File: `src/app/api/renewal-requests/[id]/route.ts`

```ts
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

    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT * FROM renewal_request WHERE id = ? LIMIT 1`,
      id
    );
    const req = rows?.[0] || null;
    if (!req)
      return jsonError(404, "REQUEST_NOT_FOUND", "Renewal request not found");
    if (req.status !== "PENDING")
      return jsonError(400, "INVALID_STATE", "Request is not pending");

    if (action === "approve") {
      await prisma.borrowtransaction.update({
        where: { id: req.borrowTransactionId },
        data: { dueDate: req.requestedDueDate },
      });
      await prisma.$executeRawUnsafe(
        `UPDATE renewal_request SET status='APPROVED', approvedBy = ?, approvedDate = ?, rejectionReason = NULL WHERE id = ?`,
        approvedBy || null,
        new Date(),
        id
      );
      return NextResponse.json({
        success: true,
        data: {
          id,
          status: "APPROVED",
          approvedDate: new Date(),
          message: "Renewal approved, due date updated",
        },
      });
    }

    if (action === "reject") {
      await prisma.$executeRawUnsafe(
        `UPDATE renewal_request SET status='REJECTED', approvedBy = ?, approvedDate = ?, rejectionReason = ? WHERE id = ?`,
        approvedBy || null,
        new Date(),
        rejectionReason || "Not specified",
        id
      );
      return NextResponse.json({
        success: true,
        data: { id, status: "REJECTED", message: "Renewal rejected" },
      });
    }

    return jsonError(400, "INVALID_ACTION", "Action must be approve or reject");
  } catch (err) {
    console.error("Approve/Reject renewal error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Internal server error");
  }
}
```

### Rollout

1. Add helper and three route files above (or update existing ones with this code).
2. Deploy. These routes do not require Prisma schema changes (raw SQL is used).
3. Verify:
   - POST renew returns PENDING and does not change due date.
   - GET requests returns an array (empty until the first renew request).
   - Admin PATCH approve updates due date and marks APPROVED; reject marks REJECTED.
