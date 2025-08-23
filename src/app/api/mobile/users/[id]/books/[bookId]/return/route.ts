import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { returnDate, condition, notes } = body

    console.log('Mobile Return API: User', userId, 'returning book', bookId)

    // Find the borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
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
        status: 'AVAILABLE',
        condition: condition || borrowTransaction.bookcopy.condition
      }
    })

    // Create fine if overdue
    let fineAmount = 0
    if (isOverdue && overdueDays > 0) {
      fineAmount = overdueDays * 1.00 // $1 per day
      
      // Create fine record
      await prisma.fine.create({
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
          notes: `Overdue book: ${borrowTransaction.book.title}`
        }
      })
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
