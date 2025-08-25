import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { copyId } = body

    console.log('Mobile Renew API: User', userId, 'renewing book', bookId, 'copy', copyId)

    // Validate copyId is provided
    if (!copyId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_COPY_ID', message: 'copyId is required' } },
        { status: 400 }
      )
    }

    // Find the active borrow transaction for the specific copy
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
        { success: false, error: { code: 'BORROW_NOT_FOUND', message: 'No active borrow found for this book copy' } },
        { status: 404 }
      )
    }

    // Check if book is overdue
    const isOverdue = new Date(borrowTransaction.dueDate) < new Date()
    if (isOverdue) {
      return NextResponse.json(
        { success: false, error: { code: 'OVERDUE_BOOK', message: 'Cannot renew overdue book' } },
        { status: 400 }
      )
    }

    // Check renewal limits (assuming max 2 renewals)
    const renewalCount = borrowTransaction.renewalCount || 0
    const maxRenewals = 2

    if (renewalCount >= maxRenewals) {
      return NextResponse.json(
        { success: false, error: { code: 'RENEWAL_LIMIT', message: 'Maximum renewal limit reached' } },
        { status: 400 }
      )
    }

    // Check for conflicting reservations
    const conflictingReservation = await prisma.bookreservation.findFirst({
      where: {
        bookId: bookId,
        bookCopyId: copyId,
        status: 'ACTIVE'
      }
    })

    if (conflictingReservation) {
      return NextResponse.json(
        { success: false, error: { code: 'RESERVATION_CONFLICT', message: 'Cannot renew: Book copy is reserved' } },
        { status: 409 }
      )
    }

    // Calculate new due date (14 days from current due date)
    const newDueDate = new Date(borrowTransaction.dueDate)
    newDueDate.setDate(newDueDate.getDate() + 14)

    // Update borrow transaction with new due date and renewal count
    const updatedTransaction = await prisma.borrowtransaction.update({
      where: { id: borrowTransaction.id },
      data: {
        dueDate: newDueDate,
        renewalCount: renewalCount + 1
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

    console.log('Mobile Renew API: Successfully renewed book', bookId, 'for user', userId)

    return NextResponse.json({
      success: true,
      data: {
        id: updatedTransaction.id,
        bookId: updatedTransaction.bookId,
        bookTitle: updatedTransaction.book?.title || 'Unknown',
        bookAuthor: updatedTransaction.book?.author || 'Unknown',
        copyNumber: updatedTransaction.bookcopy?.copyNumber || 'Unknown',
        dueDate: updatedTransaction.dueDate,
        renewalCount: updatedTransaction.renewalCount,
        maxRenewals: maxRenewals,
        message: 'Book renewed successfully'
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
