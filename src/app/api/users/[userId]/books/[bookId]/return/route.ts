import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string; bookId: string }> }
) {
  try {
    const { userId, bookId } = await params
    const data = await request.json()
    const { returnDate, condition, notes } = data

    console.log('Return API: User', userId, 'returning book', bookId)

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    // Find active borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId,
        bookId,
        returnDate: null
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true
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
        { success: false, error: { code: 'NO_ACTIVE_BORROW', message: 'No active borrow found for this book' } },
        { status: 404 }
      )
    }

    // Calculate return date
    const actualReturnDate = returnDate ? new Date(returnDate) : new Date()
    const dueDate = new Date(borrowTransaction.dueDate)
    const isOverdue = actualReturnDate > dueDate
    const overdueDays = isOverdue ? Math.ceil((actualReturnDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : 0
    const fineAmount = overdueDays > 0 ? overdueDays * 1.00 : 0 // $1 per day overdue

    // Update borrow transaction
    const updatedTransaction = await prisma.borrowtransaction.update({
      where: { id: borrowTransaction.id },
      data: {
        returnDate: actualReturnDate,
        returnCondition: condition || borrowTransaction.bookcopy.condition,
        status: 'RETURNED',
        notes: notes || null
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true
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

    // Update book copy status
    await prisma.bookcopy.update({
      where: { id: borrowTransaction.bookcopy.id },
      data: { 
        status: 'AVAILABLE',
        condition: condition || borrowTransaction.bookcopy.condition
      }
    })

    // Update book available copies count
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: { availableCopies: true }
    })

    if (book) {
      await prisma.book.update({
        where: { id: bookId },
        data: {
          availableCopies: book.availableCopies + 1
        }
      })
    }

    // Create fine record if overdue
    if (fineAmount > 0) {
      await prisma.fine.create({
        data: {
          id: `fine_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
          userId,
          borrowtransaction: { connect: { id: borrowTransaction.id } },
          amount: fineAmount,
          reason: `Overdue return - ${overdueDays} days late`,
          status: 'PENDING' as any,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days to pay
          createdAt: new Date()
        }
      })
    }

    console.log('Return API: Successfully returned book')

    const response = {
      success: true,
      data: {
        id: updatedTransaction.id,
        bookId: updatedTransaction.bookId,
        bookTitle: updatedTransaction.book.title,
        bookAuthor: updatedTransaction.book.author,
        bookCover: '', // TODO: Add cover image support
        borrowDate: updatedTransaction.borrowDate,
        dueDate: updatedTransaction.dueDate,
        returnDate: updatedTransaction.returnDate,
        status: 'returned',
        daysRemaining: 0,
        isOverdue: isOverdue,
        fineAmount,
        fineStatus: fineAmount > 0 ? 'pending' : 'none',
        renewalCount: 0, // Default value since field doesn't exist in schema
        maxRenewals: 2, // Default value since field doesn't exist in schema
        overdueDays,
        returnCondition: updatedTransaction.returnCondition
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Return API: Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to return book',
          details: error instanceof Error ? error.message : 'Unknown error'
        } 
      },
      { status: 500 }
    )
  }
}
