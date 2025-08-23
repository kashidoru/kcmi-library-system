import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = params;
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "5");

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "User account is not active" },
        { status: 403 }
      );
    }

    // Get recent borrow transactions
    const recentBorrows = await prisma.borrowTransaction.findMany({
      where: {
        userId: userId
      },
      include: {
        book: true,
        bookcopy: true
      },
      orderBy: {
        borrowDate: "desc"
      },
      take: limit * 2 // Get more to filter and sort properly
    });

    // Get recent return transactions
    const recentReturns = await prisma.returnTransaction.findMany({
      where: {
        borrowTransaction: {
          userId: userId
        }
      },
      include: {
        borrowTransaction: {
          include: {
            book: true,
            bookcopy: true
          }
        }
      },
      orderBy: {
        returnDate: "desc"
      },
      take: limit * 2
    });

    // Get recent book requests
    const recentRequests = await prisma.bookRequest.findMany({
      where: {
        userId: userId
      },
      include: {
        book: true
      },
      orderBy: {
        requestDate: "desc"
      },
      take: limit * 2
    });

    // Combine and format all activities
    const activities = [];

    // Add borrow activities
    for (const borrow of recentBorrows) {
      const dueDate = new Date(borrow.dueDate);
      const today = new Date();
      const daysOverdue = Math.max(0, Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
      const isOverdue = daysOverdue > 0 && borrow.bookcopy.status === "BORROWED";

      if (isOverdue) {
        // Calculate fine for overdue books
        let fineAmount = 0;
        if (daysOverdue > 0) {
          if (daysOverdue === 1) {
            fineAmount = 2; // Day 1: ₱2
          } else if (daysOverdue <= 25) {
            fineAmount = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
          } else {
            // After ₱25 (day 25), double to ₱50, then add ₱25 per day
            const baseAmount = 25; // Amount at day 25
            const doubledAmount = baseAmount * 2; // ₱50
            const additionalDays = daysOverdue - 25;
            const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
            fineAmount = doubledAmount + additionalAmount;
          }
        }

        activities.push({
          id: `overdue_${borrow.id}`,
          type: "overdue",
          title: borrow.book.title,
          subtitle: `Overdue - Fine: ₱${fineAmount.toFixed(2)}`,
          status: "Overdue",
          icon: "⏰",
          date: borrow.dueDate,
          fineAmount: fineAmount,
          daysOverdue: daysOverdue
        });
      } else if (borrow.bookcopy.status === "BORROWED") {
        const daysRemaining = Math.max(0, Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
        
        activities.push({
          id: `borrowed_${borrow.id}`,
          type: "borrowed",
          title: borrow.book.title,
          subtitle: daysRemaining > 0 ? `Due in ${daysRemaining} days` : "Due today",
          status: "Borrowed",
          icon: "📚",
          date: borrow.borrowDate,
          dueDate: borrow.dueDate
        });
      }
    }

    // Add return activities
    for (const returnTx of recentReturns) {
      activities.push({
        id: `returned_${returnTx.id}`,
        type: "returned",
        title: returnTx.borrowTransaction.book.title,
        subtitle: "Returned successfully",
        status: "Completed",
        icon: "✅",
        date: returnTx.returnDate
      });
    }

    // Add request activities
    for (const request of recentRequests) {
      let status = "Pending";
      let icon = "📋";
      
      if (request.status === "APPROVED") {
        status = "Approved";
        icon = "✅";
      } else if (request.status === "REJECTED") {
        status = "Rejected";
        icon = "❌";
      }

      activities.push({
        id: `requested_${request.id}`,
        type: "requested",
        title: request.book.title,
        subtitle: `Request ${status.toLowerCase()}`,
        status: status,
        icon: icon,
        date: request.requestDate
      });
    }

    // Sort all activities by date (most recent first) and limit results
    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const limitedActivities = activities.slice(0, limit);

    return NextResponse.json({
      success: true,
      data: {
        activities: limitedActivities
      }
    });

  } catch (error) {
    console.error("Error fetching recent activity:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
