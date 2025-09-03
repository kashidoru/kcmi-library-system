import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { NotificationService } from '@/lib/notification-service';

export async function GET() {
  try {
    const returnTransactions = await prisma.return_transaction.findMany({
      include: {
        borrowtransaction: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                middleInitial: true,
                lastName: true,
                email: true,
                role: true,
                status: true,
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
            bookcopy: {
              select: {
                id: true,
                copyNumber: true,
                condition: true,
                status: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            middleInitial: true,
            lastName: true,
            email: true,
            role: true,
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
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
          },
        },
        librarian: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        returnDate: 'desc',
      },
    });

    // Convert Decimal values to numbers for frontend compatibility
    const transformedReturnTransactions = returnTransactions.map((transaction) => ({
      ...transaction,
      fineAmount: Number(transaction.fineAmount) || 0,
    }));

    return NextResponse.json(transformedReturnTransactions);
  } catch (error) {
    console.error('Error fetching return transactions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch return transactions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      borrowTransactionId,
      returnCondition,
      librarianId,
      notes,
    } = body;

    // Validate required fields
    if (!borrowTransactionId || !returnCondition || !librarianId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get the borrow transaction details
    const borrowTransaction = await prisma.borrowtransaction.findUnique({
      where: { id: borrowTransactionId },
      include: {
        user: true,
        book: true,
        bookcopy: true,
      },
    });

    if (!borrowTransaction) {
      return NextResponse.json(
        { error: 'Borrow transaction not found' },
        { status: 404 }
      );
    }

    if (borrowTransaction.returnDate) {
      return NextResponse.json(
        { error: 'Book has already been returned' },
        { status: 400 }
      );
    }

    // Calculate fine if overdue using correct system
    const dueDate = new Date(borrowTransaction.dueDate);
    const returnDate = new Date();
    const daysOverdue = Math.max(0, Math.ceil((returnDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
    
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
    
    // Enum on return_transaction allows only 'PAID' | 'NONE'
    const fineStatus = fineAmount > 0 ? 'PAID' : 'NONE';

    // Create fine record if overdue
    let fineRecord = null;
    if (fineAmount > 0) {
      try {
        fineRecord = await prisma.fine.create({
          data: {
            id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            transactionId: borrowTransactionId,
            userId: borrowTransaction.userId,
            amount: fineAmount,
            amountPaid: 0,
            amountDue: fineAmount,
            fineType: 'Overdue fine',
            daysOverdue: daysOverdue,
            status: 'UNPAID',
            dateIssued: new Date(),
            notes: `Overdue book: ${borrowTransaction.book.title} - Returned ${daysOverdue} days late`,
          },
        });
      } catch (fineError) {
        console.error('Failed to create fine record for overdue return:', fineError);
        // Continue the return process even if fine creation fails to avoid blocking returns
        fineRecord = null;
      }
    }

    // Idempotency guard: if a return for this borrow was just created, return it
    const tenSecondsAgo = new Date(Date.now() - 10_000);
    const recentReturn = await prisma.return_transaction.findFirst({
      where: {
        borrowTransactionId,
        createdAt: { gte: tenSecondsAgo },
      },
      include: {
        borrowtransaction: { include: { user: true, book: true, bookcopy: true } },
        user: true,
        book: true,
        bookcopy: true,
        librarian: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (recentReturn) {
      return NextResponse.json(recentReturn, { status: 200 });
    }

    // Create return transaction
    const returnTransaction = await prisma.return_transaction.create({
      data: {
        id: `rt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Generate unique ID
        borrowTransactionId,
        userId: borrowTransaction.userId,
        bookId: borrowTransaction.bookId,
        bookCopyId: borrowTransaction.bookCopyId,
        returnCondition,
        librarianId,
        notes,
        fineAmount,
        fineStatus,
      },
      include: {
        borrowtransaction: {
          include: {
            user: true,
            book: true,
            bookcopy: true,
          },
        },
        user: true,
        book: true,
        bookcopy: true,
        librarian: true,
      },
    });

    // Update borrow transaction status
    await prisma.borrowtransaction.update({
      where: { id: borrowTransactionId },
      data: {
        status: 'RETURNED',
        returnDate: returnDate,
        returnCondition: returnCondition,
      },
    });

    // Get the current condition of the book copy before updating
    const currentCopy = await prisma.bookcopy.findUnique({
      where: { id: borrowTransaction.bookCopyId },
      select: { condition: true }
    });

    // Update book copy status to available
    await prisma.bookcopy.update({
      where: { id: borrowTransaction.bookCopyId },
      data: {
        status: 'AVAILABLE',
        condition: returnCondition,
      },
    });

    // Create condition history record if condition changed
    if (currentCopy && currentCopy.condition !== returnCondition) {
      await prisma.conditionchange.create({
        data: {
          id: `cc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          bookCopyId: borrowTransaction.bookCopyId,
          date: new Date(),
          previousCondition: currentCopy.condition as any,
          newCondition: returnCondition as any,
          reason: `Book returned - ${notes || 'No specific reason provided'}`,
          librarianId: librarianId,
        },
      });
    }

    // Update book availability count
    await prisma.book.update({
      where: { id: borrowTransaction.bookId },
      data: {
        availableCopies: {
          increment: 1,
        },
      },
    });

    // Create notification for fine if overdue
    if (fineRecord) {
      try {
        await NotificationService.notifyNewFine(
          fineRecord,
          borrowTransaction.book,
          borrowTransaction.user
        );
      } catch (error) {
        console.error('Failed to create fine notification:', error);
        // Don't fail the return transaction if notification fails
      }
    }

    return NextResponse.json(returnTransaction, { status: 201 });
  } catch (error) {
    console.error('Error creating return transaction:', error);
    return NextResponse.json(
      { error: 'Failed to create return transaction' },
      { status: 500 }
    );
  }
}
