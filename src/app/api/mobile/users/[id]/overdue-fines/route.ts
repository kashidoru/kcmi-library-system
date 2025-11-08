import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '../../../auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const userId = resolvedParams.id;

    // Get overdue books with fines
    // Include both ACTIVE and OVERDUE statuses, and ensure returnDate is null
    const overdueBooks = await prisma.borrowtransaction.findMany({
      where: {
        userId,
        status: { in: ['ACTIVE', 'OVERDUE'] },
        returnDate: null, // Not returned yet
        dueDate: {
          lt: new Date()
        }
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            qrCode: true
          }
        },
        fine: true
      },
      orderBy: {
        dueDate: 'asc'
      }
    });

    // Calculate fines and days overdue
    const processedBooks = overdueBooks.map((transaction) => {
      const dueDate = new Date(transaction.dueDate);
      const today = new Date();
      const daysOverdue = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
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

      return {
        id: transaction.book?.id || 'unknown',
        title: transaction.book?.title || 'Unknown Title',
        author: transaction.book?.author || 'Unknown Author',
        qrCode: transaction.book?.qrCode || 'unknown',
        borrowDate: transaction.borrowDate,
        dueDate: transaction.dueDate,
        daysOverdue,
        fine: {
          id: transaction.fine?.id || `temp-${transaction.id}`,
          amount: fineAmount,
          amountPaid: transaction.fine?.amountPaid || 0,
          amountDue: fineAmount - (transaction.fine?.amountPaid || 0),
          fineType: 'Overdue fine',
          status: transaction.fine?.status || 'UNPAID',
          dateIssued: transaction.fine?.dateIssued || new Date()
        }
      };
    });

    // Calculate summary
    const totalFines = processedBooks.reduce((sum: number, book) => sum + book.fine.amountDue, 0);
    const paidAmount = processedBooks.reduce((sum: number, book) => sum + book.fine.amountPaid, 0);
    const remainingAmount = totalFines - paidAmount;

    const finesSummary = {
      totalFines,
      paidAmount,
      remainingAmount,
      overdueCount: processedBooks.length,
      unpaidFinesCount: processedBooks.filter((book) => book.fine.amountDue > 0).length
    };

    return NextResponse.json({
      success: true,
      data: {
        overdueBooks: processedBooks,
        finesSummary
      }
    });

  } catch (error) {
    console.error('Error fetching overdue fines:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
