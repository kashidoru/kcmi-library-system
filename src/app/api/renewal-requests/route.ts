import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureRenewalTable } from "../_shared/renewal-utils";

export async function GET(request: NextRequest) {
  try {
    await ensureRenewalTable();
    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") || "").toUpperCase();
    const userId = searchParams.get("userId") || undefined;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));
    const offset = (page - 1) * limit;

    const whereParts: string[] = [];
    const params: any[] = [];
    if (status && ["PENDING","APPROVED","REJECTED","CANCELLED"].includes(status)) {
      whereParts.push("rr.status = ?");
      params.push(status);
    }
    if (userId) {
      whereParts.push("rr.userId = ?");
      params.push(userId);
    }
    const whereSql = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT rr.*, b.title AS bookTitle, b.author AS bookAuthor, bc.copyNumber AS copyNumber, u.firstName, u.lastName
       FROM renewal_request rr
       LEFT JOIN borrowtransaction bt ON bt.id = rr.borrowTransactionId
       LEFT JOIN book b ON b.id = bt.bookId
       LEFT JOIN bookcopy bc ON bc.id = bt.bookCopyId
       LEFT JOIN user u ON u.id = rr.userId
       ${whereSql}
       ORDER BY rr.requestDate DESC
       LIMIT ${limit} OFFSET ${offset}`,
      ...params
    );

    // total count
    const countRows: any[] = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*) as cnt FROM renewal_request rr ${whereSql}`,
      ...params
    );
    const total = Number(countRows?.[0]?.cnt || 0);

    const data = rows.map(r => ({
      id: r.id,
      userId: r.userId,
      borrowerName: [r.firstName, r.lastName].filter(Boolean).join(" ") || null,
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

    return NextResponse.json({ success: true, data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error("List renewal requests error:", err);
    return NextResponse.json({ success: false, error: { code: "INTERNAL_ERROR", message: "Failed to fetch renewal requests" } }, { status: 500 });
  }
}


