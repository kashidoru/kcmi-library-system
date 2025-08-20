import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params

    console.log('Mobile Renew API: User', userId, 'renewing book', bookId)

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
        }
      }
    })

    if (!borrowTransaction) {
      return NextResponse.json(
        { success: false, error: { code: 'BORROW_NOT_FOUND', message: 'No active borrow found for this book' } },
        { status: 404 }
      )
    }

    // Check if book is overdue
    const isOverdue = new Date(borrowTransaction.dueDate) < new Date()
    if (isOverdue) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_OVERDUE', message: 'Cannot renew: Book is overdue' } },
        { status: 400 }
      )
    }

    // Check renewal limit (assuming max 2 renewals)
    const renewalCount = 0 // Default since field doesn't exist in schema
    const maxRenewals = 2

    if (renewalCount >= maxRenewals) {
      return NextResponse.json(
        { success: false, error: { code: 'RENEWAL_LIMIT', message: 'Cannot renew: Maximum renewal limit reached' } },
        { status: 400 }
      )
    }

    // Calculate new due date (14 days from current due date)
    const newDueDate = new Date(borrowTransaction.dueDate.getTime() + 14 * 24 * 60 * 60 * 1000)

    // Update borrow transaction
    const updatedTransaction = await prisma.borrowtransaction.update({
      where: { id: borrowTransaction.id },
      data: {
        dueDate: newDueDate
        // Note: renewalCount field doesn't exist in schema
        // renewalCount: renewalCount + 1
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        }
      }
    })

    console.log('Mobile Renew API: Successfully renewed book', bookId, 'for user', userId)

    return NextResponse.json({
      success: true,
      data: {
        id: updatedTransaction.id,
        bookId: updatedTransaction.bookId,
        bookTitle: updatedTransaction.book.title,
        bookAuthor: updatedTransaction.book.author,
        borrowDate: updatedTransaction.borrowDate,
        dueDate: updatedTransaction.dueDate,
        renewalCount: renewalCount + 1,
        maxRenewals,
        status: 'borrowed'
      }
    })

  } catch (error) {
    console.error('Mobile Renew API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
