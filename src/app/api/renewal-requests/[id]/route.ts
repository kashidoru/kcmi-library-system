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
    if (!req) return jsonError(404, "REQUEST_NOT_FOUND", "Renewal request not found");
    if (req.status !== "PENDING") return jsonError(400, "INVALID_STATE", "Request is not pending");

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
      return NextResponse.json({ success: true, data: { id, status: "APPROVED", approvedDate: new Date(), message: "Renewal approved, due date updated" } });
    }

    if (action === "reject") {
      await prisma.$executeRawUnsafe(
        `UPDATE renewal_request SET status='REJECTED', approvedBy = ?, approvedDate = ?, rejectionReason = ? WHERE id = ?`,
        approvedBy || null,
        new Date(),
        rejectionReason || "Not specified",
        id
      );
      return NextResponse.json({ success: true, data: { id, status: "REJECTED", message: "Renewal rejected" } });
    }

    return jsonError(400, "INVALID_ACTION", "Action must be approve or reject");
  } catch (err) {
    console.error("Approve/Reject renewal error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Internal server error");
  }
}


