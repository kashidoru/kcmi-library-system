import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string; bookId: string }> }
) {
  try {
    const { userId, bookId } = await params
    const data = await request.json()
    const { expectedReturnDate } = data

    console.log('Borrow API: User', userId, 'borrowing book', bookId)

    // Validate user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { success: false, error: { code: 'USER_INACTIVE', message: 'User account is not active' } },
        { status: 403 }
      )
    }

    // Validate book exists
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        bookcopy: {
          where: { status: 'AVAILABLE' },
          take: 1
        }
      }
    })

    if (!book) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } },
        { status: 404 }
      )
    }

    if (book.bookcopy.length === 0) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_UNAVAILABLE', message: 'No available copies of this book' } },
        { status: 400 }
      )
    }

    // Check if user has overdue books
    const overdueBooks = await prisma.borrowtransaction.count({
      where: {
        userId,
        returnDate: null,
        dueDate: { lt: new Date() }
      }
    })

    if (overdueBooks > 0) {
      return NextResponse.json(
        { success: false, error: { code: 'OVERDUE_BOOKS', message: 'You have overdue books. Please return them before borrowing new ones.' } },
        { status: 400 }
      )
    }

    // Check if user has reached borrowing limit
    const activeBorrows = await prisma.borrowtransaction.count({
      where: {
        userId,
        returnDate: null
      }
    })

    const maxBorrows = 3 // Default borrowing limit
    if (activeBorrows >= maxBorrows) {
      return NextResponse.json(
        { success: false, error: { code: 'BORROW_LIMIT', message: `You have reached your borrowing limit of ${maxBorrows} books` } },
        { status: 400 }
      )
    }

    // Get available copy
    const availableCopy = book.bookcopy[0]

    // Calculate due date (14 days from now by default)
    const dueDate = expectedReturnDate ? new Date(expectedReturnDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)

    // Create borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.create({
      data: {
        id: `bt-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
        userId,
        bookId,
        bookCopyId: availableCopy.id,
        borrowDate: new Date(),
        dueDate,
        returnDate: null,
        initialCondition: availableCopy.condition,
        returnCondition: null,
        status: 'ACTIVE',
        librarianId: null,
        notes: null
      }
    })

    // Get the created transaction with book details
    const borrowTransactionWithDetails = await prisma.borrowtransaction.findUnique({
      where: { id: borrowTransaction.id },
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
      where: { id: availableCopy.id },
      data: { status: 'BORROWED' }
    })

    // Update book available copies count
    await prisma.book.update({
      where: { id: bookId },
      data: {
        availableCopies: Math.max(0, book.availableCopies - 1)
      }
    })

    console.log('Borrow API: Successfully borrowed book')

    const response = {
      success: true,
      data: {
        id: borrowTransactionWithDetails!.id,
        bookId: borrowTransactionWithDetails!.bookId,
        bookTitle: borrowTransactionWithDetails!.book.title,
        bookAuthor: borrowTransactionWithDetails!.book.author,
        bookCover: '', // TODO: Add cover image support
        borrowDate: borrowTransactionWithDetails!.borrowDate,
        dueDate: borrowTransactionWithDetails!.dueDate,
        returnDate: borrowTransactionWithDetails!.returnDate,
        status: 'borrowed',
        daysRemaining: Math.ceil((dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)),
        isOverdue: false,
        fineAmount: 0,
        fineStatus: 'none',
        renewalCount: 0,
        maxRenewals: 2
      }
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error('Borrow API: Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to borrow book',
          details: error instanceof Error ? error.message : 'Unknown error'
        } 
      },
      { status: 500 }
    )
  }
}
