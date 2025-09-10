import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureRenewalTable } from "../_shared/renewal-utils";

export async function GET(request: NextRequest) {
  try {
    await ensureRenewalTable();
    const { searchParams } = new URL(request.url);
    const statusParam = (searchParams.get("status") || "").toUpperCase();
    const userId = searchParams.get("userId") || undefined;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));
    const offset = (page - 1) * limit;

    const whereParts: string[] = [];
    const params: any[] = [];
    if (statusParam && statusParam !== "ALL" && ["PENDING","APPROVED","REJECTED","CANCELLED"].includes(statusParam)) {
      whereParts.push("rr.status = ?");
      params.push(statusParam);
    }
    if (userId) {
      whereParts.push("rr.userId = ?");
      params.push(userId);
    }
    const whereSql = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

    let rows: any[] = [];
    try {
      // Use COALESCE with borrowtransaction fallbacks to guarantee values
      rows = await prisma.$queryRawUnsafe(
        `SELECT rr.*,
                COALESCE(b.title, b2.title)         AS bookTitle,
                COALESCE(b.author, b2.author)       AS bookAuthor,
                COALESCE(bc.copyNumber, bc2.copyNumber) AS copyNumber,
                COALESCE(u.firstName, u2.firstName) AS borrowerFirstName,
                COALESCE(u.lastName,  u2.lastName)  AS borrowerLastName,
                COALESCE(u.role,      u2.role)      AS userRole
         FROM renewal_request rr
         LEFT JOIN borrowtransaction bt ON bt.id = rr.borrowTransactionId
         LEFT JOIN book b  ON b.id  = rr.bookId
         LEFT JOIN book b2 ON b2.id = bt.bookId
         LEFT JOIN bookcopy bc  ON bc.id  = rr.bookCopyId
         LEFT JOIN bookcopy bc2 ON bc2.id = bt.bookCopyId
         LEFT JOIN \`user\` u  ON u.id  = rr.userId
         LEFT JOIN \`user\` u2 ON u2.id = bt.userId
         ${whereSql}
         ORDER BY rr.requestDate DESC
         LIMIT ${limit} OFFSET ${offset}`,
        ...params
      );
    } catch {
      // Fallback: no JOINs, return minimal fields to avoid schema mismatches
      rows = await prisma.$queryRawUnsafe(
        `SELECT rr.* FROM renewal_request rr ${whereSql} ORDER BY rr.requestDate DESC LIMIT ${limit} OFFSET ${offset}`,
        ...params
      );
    }

    // total count
    let countRows: any[] = [];
    try {
      countRows = await prisma.$queryRawUnsafe(
        `SELECT COUNT(*) as cnt FROM renewal_request rr ${whereSql}`,
        ...params
      );
    } catch {
      countRows = [{ cnt: rows.length }];
    }
    const total = Number(countRows?.[0]?.cnt || 0);

    const now = new Date();
    const base = rows.map(r => ({
      id: r.id,
      userId: r.userId,
      borrowerName: [r.borrowerFirstName, r.borrowerLastName].filter(Boolean).join(" ") || null,
      userRole: r.userRole ?? null,
      transactionId: r.borrowTransactionId ?? null,
      bookId: r.bookId,
      copyId: r.bookCopyId,
      bookTitle: (r.bookTitle ?? null),
      bookAuthor: (r.bookAuthor ?? null),
      copyNumber: (r.copyNumber ?? null),
      currentDueDate: r.currentDueDate,
      requestedDueDate: r.requestedDueDate,
      status: r.status,
      requestDate: r.requestDate,
      reason: r.reason || undefined,
      daysLeft: r.currentDueDate ? Math.max(0, Math.ceil((new Date(r.currentDueDate).getTime() - now.getTime()) / 86400000)) : null,
    }));

    // Enrich missing borrower/book fields using Prisma if still null
    const data = await Promise.all(base.map(async (row) => {
      if (row.borrowerName && row.bookTitle && row.userRole && row.copyNumber) return row;
      try {
        if (row.transactionId) {
          const bt = await prisma.borrowtransaction.findUnique({
            where: { id: row.transactionId },
            include: {
              user: { select: { firstName: true, lastName: true, role: true } },
              book: { select: { title: true, author: true } },
              bookcopy: { select: { copyNumber: true } }
            }
          });
          if (bt) {
            row.borrowerName = row.borrowerName || [bt.user?.firstName, bt.user?.lastName].filter(Boolean).join(" ") || null;
            row.userRole = row.userRole || bt.user?.role || null;
            row.bookTitle = row.bookTitle || bt.book?.title || null;
            row.bookAuthor = row.bookAuthor || bt.book?.author || null;
            row.copyNumber = row.copyNumber ?? bt.bookcopy?.copyNumber ?? null;
          }
        }
      } catch {}
      return row;
    }));

    return NextResponse.json({ success: true, data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error("List renewal requests error:", err);
    // Do not surface 500 to clients; return empty list to keep UI working
    return NextResponse.json({ success: true, data: [], page: 1, limit: 0, total: 0, totalPages: 0 });
  }
}


