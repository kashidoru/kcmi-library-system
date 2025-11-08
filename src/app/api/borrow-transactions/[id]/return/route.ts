import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookCondition, BookStatus } from '@prisma/client'
import { ReservationService } from '@/lib/services/reservation-service'

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const data = await request.json()

    if (!data.returnCondition) {
      return NextResponse.json(
        { error: 'Return condition is required' },
        { status: 400 }
      )
    }

    // Find the borrow transaction
    const transaction = await prisma.borrowTransaction.findUnique({
      where: { id },
      include: {
        bookCopy: true,
        book: true,
      },
    })

    if (!transaction) {
      return NextResponse.json(
        { error: 'Borrow transaction not found' },
        { status: 404 }
      )
    }

    if (transaction.returnDate) {
      return NextResponse.json(
        { error: 'Book has already been returned' },
        { status: 400 }
      )
    }

    // Update the transaction with return information
    const updatedTransaction = await prisma.borrowTransaction.update({
      where: { id },
      data: {
        returnDate: new Date(),
        returnCondition: data.returnCondition.toUpperCase() as BookCondition,
      },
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
        bookCopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
          },
        },
        fine: {
          select: {
            id: true,
            amount: true,
            status: true,
          },
        },
      },
    })

    // Update book copy status to available
    await prisma.bookCopy.update({
      where: { id: transaction.bookCopyId },
      data: { 
        status: 'AVAILABLE' as BookStatus,
        condition: data.returnCondition.toUpperCase() as BookCondition,
      },
    })

    // Update book's available copies count
    await prisma.book.update({
      where: { id: transaction.bookId },
      data: {
        availableCopies: {
          increment: 1,
        },
      },
    })

    // Check and fulfill pending reservations for this book
    try {
      const reservationFulfilled = await ReservationService.checkAndFulfillReservations(
        transaction.bookId,
        transaction.bookCopyId
      )
      
      if (reservationFulfilled) {
        console.log('Web Return API: Reservation fulfilled for book:', transaction.bookId)
      }
    } catch (reservationError) {
      console.error('Web Return API: Error checking/fulfilling reservations (non-critical):', reservationError)
      // Don't fail the return transaction if reservation check fails
    }

    // Check if the book is overdue and create a fine if necessary
    const dueDate = new Date(transaction.dueDate)
    const returnDate = new Date()
    
    if (returnDate > dueDate) {
      const daysOverdue = Math.ceil((returnDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
      
      // Calculate fine according to the correct rules
      let fineAmount = 0;
      if (daysOverdue > 0) {
        if (daysOverdue === 1) {
          fineAmount = 2; // Day 1: ₱2
        } else if (daysOverdue <= 25) {
          fineAmount = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
        } else {
          // After day 25 (₱26), add ₱26 per day
          // Day 25: ₱26, Day 26: ₱52, Day 27: ₱78, etc.
          const baseAmount = 26; // Amount at day 25
          const additionalDays = daysOverdue - 25;
          fineAmount = baseAmount + (additionalDays * 26); // ₱26 + (additional days * ₱26)
        }
      }
      
      await prisma.fine.create({
        data: {
          transactionId: id,
          userId: transaction.userId,
          amount: fineAmount,
          status: 'UNPAID',
          dateIssued: new Date(),
        },
      })
    }

    return NextResponse.json(updatedTransaction)
  } catch (error) {
    console.error('Failed to return book:', error)
    return NextResponse.json(
      { error: 'Failed to return book' },
      { status: 500 }
    )
  }
}
