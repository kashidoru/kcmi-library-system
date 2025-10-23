import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureRenewalTable, jsonError } from "../../_shared/renewal-utils";
import { getEventBus, EVENT_NAMES } from "@/lib/event-bus";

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
      // Enforce renewal policy by role
      const borrowTx = await prisma.borrowtransaction.findUnique({
        where: { id: req.borrowTransactionId },
        select: { id: true, userId: true, dueDate: true }
      });
      if (!borrowTx) return jsonError(404, "BORROW_NOT_FOUND", "Borrow transaction not found");

      const user = await prisma.user.findUnique({
        where: { id: borrowTx.userId },
        select: { role: true }
      });

      // Base date for extension is the greater of current dueDate or now
      const base = new Date(Math.max(new Date(borrowTx.dueDate).getTime(), Date.now()));

      let extensionDays = 0;
      if (user?.role === 'STUDENT') {
        extensionDays = 3; // Students: +3 days
      } else if (user?.role === 'TEACHER') {
        extensionDays = 120; // Teachers: ~1 semester (~4 months)
      } else {
        // Fallback for other roles
        extensionDays = 14;
      }

      const newDueDate = new Date(base.getTime() + extensionDays * 24 * 60 * 60 * 1000);

      await prisma.borrowtransaction.update({
        where: { id: req.borrowTransactionId },
        data: { dueDate: newDueDate },
      });
      await prisma.$executeRawUnsafe(
        `UPDATE renewal_request SET status='APPROVED', approvedBy = ?, approvedDate = ?, rejectionReason = NULL WHERE id = ?`,
        approvedBy || null,
        new Date(),
        id
      );

      // Create notification for the user (mobile app)
      try {
        const book = await prisma.borrowtransaction.findUnique({
          where: { id: req.borrowTransactionId },
          include: { book: { select: { title: true } } }
        });
        
        await prisma.notification.create({
          data: {
            type: 'renewal-request',
            title: '✅ Renewal Request Approved',
            message: `Your renewal request for "${book?.book?.title || 'your book'}" has been approved. New due date: ${newDueDate.toLocaleDateString()}`,
            module: 'renewals',
            submodule: 'renewal-approved',
            data: JSON.stringify({ 
              requestId: id, 
              userId: borrowTx.userId,
              bookTitle: book?.book?.title,
              newDueDate: newDueDate.toISOString(),
              extensionDays
            }),
            target: 'user',
            timestamp: new Date(),
            read: false,
          },
        });
        console.log('✅ Created user notification for approved renewal request:', id);
        
        // Emit event for real-time updates
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id,
          type: 'renewal-request',
          module: 'renewals',
          target: 'user',
          userId: borrowTx.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time event for renewal approval');
      } catch (notifErr) {
        console.error('Failed to create user notification:', notifErr);
      }

      return NextResponse.json({ success: true, data: { id, status: "APPROVED", approvedDate: new Date(), message: `Renewal approved (+${extensionDays} days)` } });
    }

    if (action === "reject") {
      // Get user info before rejection
      const borrowTx = await prisma.borrowtransaction.findUnique({
        where: { id: req.borrowTransactionId },
        include: { book: { select: { title: true } } }
      });

      await prisma.$executeRawUnsafe(
        `UPDATE renewal_request SET status='REJECTED', approvedBy = ?, approvedDate = ?, rejectionReason = ? WHERE id = ?`,
        approvedBy || null,
        new Date(),
        rejectionReason || "Not specified",
        id
      );

      // Create notification for the user (mobile app)
      try {
        await prisma.notification.create({
          data: {
            type: 'renewal-request',
            title: '❌ Renewal Request Rejected',
            message: `Your renewal request for "${borrowTx?.book?.title || 'your book'}" has been rejected. Reason: ${rejectionReason || 'Not specified'}`,
            module: 'renewals',
            submodule: 'renewal-rejected',
            data: JSON.stringify({ 
              requestId: id, 
              userId: borrowTx?.userId,
              bookTitle: borrowTx?.book?.title,
              rejectionReason: rejectionReason || 'Not specified'
            }),
            target: 'user',
            timestamp: new Date(),
            read: false,
          },
        });
        console.log('✅ Created user notification for rejected renewal request:', id);
        
        // Emit event for real-time updates
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id,
          type: 'renewal-request',
          module: 'renewals',
          target: 'user',
          userId: borrowTx?.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time event for renewal rejection');
      } catch (notifErr) {
        console.error('Failed to create user notification:', notifErr);
      }

      return NextResponse.json({ success: true, data: { id, status: "REJECTED", message: "Renewal rejected" } });
    }

    return jsonError(400, "INVALID_ACTION", "Action must be approve or reject");
  } catch (err) {
    console.error("Approve/Reject renewal error:", err);
    return jsonError(500, "INTERNAL_ERROR", "Internal server error");
  }
}


