import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookConditionService } from '../../../../../../../../lib/services/book-condition-service'
import { ReservationService } from '../../../../../../../../lib/services/reservation-service'
import { NotificationService } from '@/lib/notification-service'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { copyId, returnDate, condition, notes } = body

    console.log('Mobile Return API: User', userId, 'returning book', bookId)

    // Validate copyId is provided
    if (!copyId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_COPY_ID', message: 'copyId is required' } },
        { status: 400 }
      )
    }

    // Find the borrow transaction for the specific copy
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        bookCopyId: copyId,
        returnDate: null
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true
          }
        }
      }
    })

    if (!borrowTransaction) {
      return NextResponse.json(
        { success: false, error: { code: 'BORROW_NOT_FOUND', message: 'No active borrow found for this book' } },
        { status: 404 }
      )
    }

    const actualReturnDate = returnDate ? new Date(returnDate) : new Date()
    const isOverdue = new Date(borrowTransaction.dueDate) < actualReturnDate
    const overdueDays = isOverdue ? Math.ceil((actualReturnDate.getTime() - new Date(borrowTransaction.dueDate).getTime()) / (1000 * 60 * 60 * 24)) : 0

    // Update borrow transaction
    await prisma.borrowtransaction.update({
      where: { id: borrowTransaction.id },
      data: {
        returnDate: actualReturnDate,
        returnCondition: condition || borrowTransaction.bookcopy.condition,
        notes: notes,
        status: 'RETURNED'
      }
    })

    // Update book copy status
    await prisma.bookcopy.update({
      where: { id: borrowTransaction.bookcopy.id },
      data: { 
        status: 'AVAILABLE'
      }
    })

    // Update book copy condition and record in history using the condition service
    const newCondition = condition || borrowTransaction.bookcopy.condition
    const conditionUpdated = await BookConditionService.updateConditionOnReturn({
      bookCopyId: borrowTransaction.bookcopy.id,
      returnCondition: newCondition,
      librarianId: userId, // In production, this should be the actual librarian ID
      notes: notes || 'Condition assessed during return'
    })

    if (!conditionUpdated) {
      console.warn('Mobile Return API: Failed to update book condition history')
    }

    // Check and fulfill pending reservations for this book
    const reservationFulfilled = await ReservationService.checkAndFulfillReservations(
      bookId, 
      borrowTransaction.bookcopy.id
    )

    if (reservationFulfilled) {
      console.log('Mobile Return API: Reservation fulfilled for book:', bookId)
    }

    // Create fine if overdue using correct calculation
    let fineAmount = 0
    if (isOverdue && overdueDays > 0) {
      // Calculate fine according to the correct rules
      if (overdueDays === 1) {
        fineAmount = 2; // Day 1: ₱2
      } else if (overdueDays <= 25) {
        fineAmount = 2 + (overdueDays - 1); // ₱2 for first day + ₱1 for each additional day
      } else {
        // After ₱25 (day 25), double to ₱50, then add ₱25 per day
        const baseAmount = 25; // Amount at day 25
        const doubledAmount = baseAmount * 2; // ₱50
        const additionalDays = overdueDays - 25;
        const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
        fineAmount = doubledAmount + additionalAmount;
      }
      
      // Create fine record
      const fineRecord = await prisma.fine.create({
        data: {
          id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          transactionId: borrowTransaction.id,
          userId: userId,
          amount: fineAmount,
          amountPaid: 0,
          amountDue: fineAmount,
          fineType: 'Overdue fine',
          daysOverdue: overdueDays,
          status: 'UNPAID',
          dateIssued: new Date(),
          notes: `Overdue book: ${borrowTransaction.book.title} - Returned ${overdueDays} days late`
        }
      })

      // Create notification for fine
      try {
        await NotificationService.notifyNewFine(
          fineRecord,
          borrowTransaction.book,
          { id: userId, firstName: 'User', lastName: 'Mobile' } // Basic user info for notification
        );
      } catch (error) {
        console.error('Failed to create fine notification:', error);
        // Don't fail the return transaction if notification fails
      }
    }

    console.log('Mobile Return API: Successfully returned book', bookId, 'for user', userId)

    return NextResponse.json({
      success: true,
      data: {
        id: borrowTransaction.id,
        bookId: borrowTransaction.bookId,
        returnDate: actualReturnDate,
        condition: condition || borrowTransaction.bookcopy.condition,
        fineAmount,
        message: 'Book returned successfully'
      }
    })

  } catch (error) {
    console.error('Mobile Return API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
