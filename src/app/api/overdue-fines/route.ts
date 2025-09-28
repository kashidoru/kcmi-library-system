import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const userId = searchParams.get("userId");

    console.log('Overdue Fines API: Starting request...', { status, userId });

    // Get all active borrow transactions that are due today or overdue
    const overdueTransactions = await prisma.borrowtransaction.findMany({
      where: {
        status: 'ACTIVE',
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
      const daysOverdue = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Calculate fine amount according to KCMI rules
      let fineAmount = 0;
      if (daysOverdue >= 0) { // Changed from > 0 to >= 0 to include 0 days overdue
        if (daysOverdue <= 25) {
          // Days 0-25: ₱2 first day, ₱1 each additional day
          fineAmount = 2 + Math.max(0, daysOverdue - 1); // Ensure minimum ₱2 for day 0
        } else {
          // Day 26 onwards: ₱25 per day (accumulating)
          const baseFine = 2 + 24; // ₱2 + 24 days × ₱1 = ₱26
          const additionalDays = daysOverdue - 25;
          const additionalFine = additionalDays * 25; // ₱25 per additional day
          fineAmount = baseFine + additionalFine;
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
    const lostDamagedReports = await prisma.lost_damaged_report.findMany({
      where: {
        status: 'RESOLVED',
        resolutionType: 'FINE_PAID',
        fineAmount: {
          gt: 0
        }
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

        return {
          id: `lost-damaged-${report.id}`,
          transactionId: report.transactionId,
          userId: report.userId,
          amount: Number(report.fineAmount) || 0,
          amountPaid: Number(report.fineAmount) || 0,
          amountDue: 0, // Already paid
          fineType: `${report.reportType} book fine`,
          status: 'PAID',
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

    // Filter by status if specified and only include fines with amount due > 0
    let filteredFines = allFines.filter(fine => fine.amountDue > 0);
    if (status) {
      filteredFines = filteredFines.filter(fine => fine.status === status.toUpperCase());
    }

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
