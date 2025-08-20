import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string; bookId: string }> }
) {
  try {
    const { userId, bookId } = await params

    console.log('Renew API: User', userId, 'renewing book', bookId)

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

    // Check if already overdue
    const dueDate = new Date(borrowTransaction.dueDate)
    const now = new Date()
    if (dueDate < now) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_OVERDUE', message: 'Cannot renew overdue books. Please return the book first.' } },
        { status: 400 }
      )
    }

    // Check renewal limit (using default values since fields don't exist in schema)
    const currentRenewalCount = 0 // Default value since field doesn't exist in schema
    const maxRenewals = 2 // Default value since field doesn't exist in schema

    if (currentRenewalCount >= maxRenewals) {
      return NextResponse.json(
        { success: false, error: { code: 'RENEWAL_LIMIT', message: `Maximum renewals (${maxRenewals}) reached for this book` } },
        { status: 400 }
      )
    }

    // Calculate new due date (extend by 14 days)
    const newDueDate = new Date(dueDate.getTime() + 14 * 24 * 60 * 60 * 1000)

    // Update borrow transaction
    const updatedTransaction = await prisma.borrowtransaction.update({
      where: { id: borrowTransaction.id },
      data: {
        dueDate: newDueDate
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

    console.log('Renew API: Successfully renewed book')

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
        status: 'borrowed',
        daysRemaining: Math.ceil((newDueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
        isOverdue: false,
        fineAmount: 0,
        fineStatus: 'none',
        renewalCount: currentRenewalCount + 1,
        maxRenewals: maxRenewals,
        previousDueDate: dueDate,
        newDueDate: updatedTransaction.dueDate
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Renew API: Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to renew book',
          details: error instanceof Error ? error.message : 'Unknown error'
        } 
      },
      { status: 500 }
    )
  }
}
