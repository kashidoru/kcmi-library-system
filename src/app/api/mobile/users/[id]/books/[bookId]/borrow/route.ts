import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookConditionService } from '../../../../../../../../lib/services/book-condition-service'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { copyId, expectedReturnDate, initialCondition, conditionNotes } = body

    console.log('Mobile Borrow API: User', userId, 'borrowing book', bookId)
    console.log('Mobile Borrow API: Condition fields are optional - backend will assess conditions')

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

    // Note: In a real mobile app, you would validate the user's authentication token here
    // For now, we trust the userId from the URL path since this is a mobile API
    // In production, you should implement proper JWT token validation

    // Check if user has overdue books
    const overdueBooks = await prisma.borrowtransaction.findMany({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { lt: new Date() }
      }
    })

    if (overdueBooks.length > 0) {
      return NextResponse.json(
        { success: false, error: { code: 'OVERDUE_BOOKS', message: 'Cannot borrow: You have overdue books' } },
        { status: 400 }
      )
    }

    // Check borrowing limit based on user role
    const activeBorrows = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null
      }
    })

    let maxBorrows = 3; // Default for students
    switch (user.role) {
      case 'STUDENT':
        maxBorrows = 3; // Students can borrow 3 books
        break;
      case 'TEACHER':
        maxBorrows = -1; // Teachers have unlimited books
        break;
      case 'LIBRARIAN':
        maxBorrows = 20; // Librarians can borrow up to 20 books
        break;
    }

    if (maxBorrows > 0 && activeBorrows >= maxBorrows) {
      return NextResponse.json(
        { success: false, error: { code: 'BORROW_LIMIT', message: `Cannot borrow: Maximum borrowing limit reached (${activeBorrows}/${maxBorrows} books)` } },
        { status: 400 }
      )
    }

    // Validate copyId is provided
    if (!copyId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_COPY_ID', message: 'copyId is required' } },
        { status: 400 }
      )
    }

    // Find the specific book copy
    const bookCopy = await prisma.bookcopy.findFirst({
      where: {
        id: copyId,
        bookId: bookId
      }
    })

    if (!bookCopy) {
      return NextResponse.json(
        { success: false, error: { code: 'COPY_NOT_FOUND', message: 'Book copy not found' } },
        { status: 404 }
      )
    }

    // Check if copy is available
    if (bookCopy.status !== 'AVAILABLE') {
      return NextResponse.json(
        { success: false, error: { code: 'COPY_UNAVAILABLE', message: 'Book copy is not available for borrowing' } },
        { status: 409 }
      )
    }

    // Calculate due date based on user role
    let dueDate: Date;
    if (expectedReturnDate) {
      dueDate = new Date(expectedReturnDate);
    } else {
      const now = new Date();
      switch (user.role) {
        case 'STUDENT':
          dueDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000); // 3 days
          break;
        case 'TEACHER':
          dueDate = new Date(now.getTime() + 120 * 24 * 60 * 60 * 1000); // 120 days (end of semester)
          break;
        case 'LIBRARIAN':
          dueDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days
          break;
        default:
          dueDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000); // 14 days default
      }
    }

    // Create borrow transaction
    // Use book copy's current condition as the primary source, fallback to user input if provided
    const finalCondition = bookCopy.condition || initialCondition || 'GOOD'
    
    const borrowTransaction = await prisma.borrowtransaction.create({
      data: {
        id: `borrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: userId,
        bookId: bookId,
        bookCopyId: bookCopy.id,
        borrowDate: new Date(),
        dueDate: dueDate,
        initialCondition: finalCondition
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

    // Update book copy status and condition using the condition service
    await prisma.bookcopy.update({
      where: { id: bookCopy.id },
      data: { status: 'BORROWED' }
    })

    // Update book copy condition and record in history
    const conditionUpdated = await BookConditionService.updateConditionOnBorrow({
      bookCopyId: bookCopy.id,
      initialCondition: finalCondition,
      librarianId: userId, // In production, this should be the actual librarian ID
      notes: conditionNotes || 'Condition assessed during borrowing - backend controlled'
    })

    if (!conditionUpdated) {
      console.warn('Mobile Borrow API: Failed to update book condition history')
    }

    console.log('Mobile Borrow API: Successfully borrowed book', bookId, 'for user', userId)

    return NextResponse.json({
      success: true,
      data: {
        id: borrowTransaction.id,
        bookId: borrowTransaction.bookId,
        bookTitle: borrowTransaction.book?.title || 'Unknown',
        bookAuthor: borrowTransaction.book?.author || 'Unknown',
        borrowDate: borrowTransaction.borrowDate,
        dueDate: borrowTransaction.dueDate,
        status: 'borrowed'
      }
    })

  } catch (error) {
    console.error('Mobile Borrow API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
