import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const userId = searchParams.get("userId");

    console.log('Overdue Fines API: Starting request...', { status, userId });

    // Get all active borrow transactions that are due today or overdue
    // Must check returnDate null (not returned) and include both ACTIVE and OVERDUE statuses
    const overdueTransactions = await prisma.borrowtransaction.findMany({
      where: {
        returnDate: null, // Not returned yet - this is the definitive check
        status: { in: ['ACTIVE', 'OVERDUE'] }, // Include both ACTIVE and OVERDUE statuses
        dueDate: {
          lte: new Date() // Due date is today or in the past
        },
        ...(userId && { userId })
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
          },
        },
        fine: true // Include existing fine if any
      },
      orderBy: {
        dueDate: 'asc'
      }
    });

    console.log('Overdue Fines API: Found overdue transactions:', overdueTransactions.length);

    // Calculate fines for each overdue transaction
    const processedFines = overdueTransactions.map((transaction) => {
      const dueDate = new Date(transaction.dueDate);
      const today = new Date();
      // Reset time to midnight for accurate day comparison
      today.setHours(0, 0, 0, 0);
      dueDate.setHours(0, 0, 0, 0);
      
      // Calculate days overdue - if due date is today or past, it's at least 1 day overdue
      const daysDiff = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      const daysOverdue = daysDiff <= 0 ? 1 : daysDiff; // At least 1 day if due today or past
      
      // Calculate fine amount according to KCMI rules
      // ₱2 on the first day, ₱1 on the following days, daily rate capped at ₱26
      let fineAmount = 0;
      if (daysOverdue > 0) {
        if (daysOverdue <= 25) {
          // Days 1-25: ₱2 first day, ₱1 each additional day
          fineAmount = 2 + (daysOverdue - 1);
        } else {
          // Day 26 onwards: Base ₱26 + ₱26 per additional day
          const baseFine = 26; // Fine accumulated up to day 25
          const additionalDays = daysOverdue - 25;
          fineAmount = baseFine + (additionalDays * 26); // ₱26 per day after day 25
        }
      }

      // Use existing fine if available, otherwise create a virtual fine
      const existingFine = transaction.fine;
      const amountPaid = existingFine ? Number(existingFine.amountPaid) || 0 : 0;
      const amountDue = fineAmount - amountPaid;

      return {
        id: existingFine?.id || `temp-${transaction.id}`,
        transactionId: transaction.id,
        userId: transaction.userId,
        amount: fineAmount,
        amountPaid: amountPaid,
        amountDue: amountDue,
        fineType: 'Overdue fine',
        status: existingFine?.status || 'UNPAID',
        dateIssued: existingFine?.dateIssued || transaction.dueDate,
        daysOverdue: daysOverdue,
        notes: existingFine?.notes || `Overdue book: ${transaction.book.title}`,
        user: transaction.user,
        book: transaction.book,
        borrowDate: transaction.borrowDate,
        dueDate: transaction.dueDate
      };
    });

    // Get lost/damaged reports with fines
    // Include both RESOLVED (paid) and ON_PROCESS (fine set but not paid) reports
    const lostDamagedReports = await prisma.lost_damaged_report.findMany({
      where: {
        OR: [
          {
            status: 'RESOLVED',
            resolutionType: 'FINE_PAID',
            fineAmount: { gt: 0 }
          },
          {
            status: 'ON_PROCESS',
            resolutionChoice: 'PAY',
            fineAmount: { gt: 0 }
          },
          {
            status: 'RESOLVED',
            resolutionType: 'FINE_PAID_COMPLETE',
            fineAmount: { gt: 0 }
          }
        ]
      },
      orderBy: {
        resolutionDate: 'desc'
      }
    });

    // Fetch related data separately
    const lostDamagedFines = await Promise.all(
      lostDamagedReports.map(async (report) => {
        const [user, book] = await Promise.all([
          prisma.user.findUnique({
            where: { id: report.userId },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          }),
          prisma.book.findUnique({
            where: { id: report.bookId },
            select: {
              id: true,
              title: true,
              author: true,
              isbn: true,
            },
          }),
        ]);

        // Determine status and amount due based on report status
        const fineAmount = Number(report.fineAmount) || 0;
        const isPaid = report.status === 'RESOLVED' && report.resolutionType === 'FINE_PAID_COMPLETE';
        const amountPaid = isPaid ? fineAmount : 0;
        const amountDue = fineAmount - amountPaid;
        
        return {
          id: `lost-damaged-${report.id}`,
          transactionId: report.transactionId,
          userId: report.userId,
          amount: fineAmount,
          amountPaid: amountPaid,
          amountDue: amountDue,
          fineType: `${report.reportType} book fine`,
          status: isPaid ? 'PAID' : 'UNPAID', // UNPAID if ON_PROCESS, PAID if FINE_PAID_COMPLETE
          dateIssued: report.resolutionDate || report.reportDate,
          daysOverdue: 0,
          notes: `Lost/Damaged book: ${book?.title || 'Unknown'}`,
          user,
          book,
          borrowDate: null,
          dueDate: null
        };
      })
    );

    // Combine overdue fines and lost/damaged fines
    const allFines = [...processedFines, ...lostDamagedFines];

    // Filter by status if specified
    // Include all fines (both paid and unpaid) for comprehensive reporting
    // Only filter by amountDue > 0 if we want to show only active fines
    let filteredFines = allFines;
    if (status) {
      filteredFines = filteredFines.filter(fine => fine.status === status.toUpperCase());
    }
    
    // If no status filter, show all fines (both paid and unpaid) for complete reporting
    // But if user wants only active fines, they can filter by status=UNPAID

    console.log('Overdue Fines API: Returning fines:', filteredFines.length);

    return NextResponse.json({
      success: true,
      data: filteredFines,
      count: filteredFines.length
    });
  } catch (error) {
    console.error("Overdue Fines API: Error fetching overdue fines:", error);
    return NextResponse.json(
      { error: "Failed to fetch overdue fines", details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
