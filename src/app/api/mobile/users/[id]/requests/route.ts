import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureRenewalTable, jsonError } from "../../../../_shared/renewal-utils";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Ensure table, but don't fail hard if unavailable in read path
    try { await ensureRenewalTable(); } catch {}
    const { id: userId } = params;
    const url = new URL(request.url);
    const type = (url.searchParams.get("type") || "all").toLowerCase();

    const out: any = { renewals: [] };
    if (type === "all" || type === "renewals") {
      try {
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
      } catch (e) {
        // If the table doesn't exist or query fails, return empty list rather than 500
        out.renewals = [];
      }
    }
    return NextResponse.json({ success: true, data: out });
  } catch (err) {
    console.error("User requests error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Failed to fetch requests");
  }
}


