import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { copyId, expectedReturnDate, initialCondition, conditionNotes, requestNotes } = body

    console.log('Mobile Borrow Request API: User', userId, 'requesting to borrow book', bookId)

    // Validate required fields
    if (!copyId) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUIRED_FIELD', 
            message: 'copyId is required for borrowing requests' 
          } 
        },
        { status: 400 }
      )
    }

    if (!expectedReturnDate) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUIRED_FIELD', 
            message: 'expectedReturnDate is required for borrowing requests' 
          } 
        },
        { status: 400 }
      )
    }

    // Validate condition value only if provided
    if (initialCondition) {
      const validConditions = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED']
      if (!validConditions.includes(initialCondition)) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'INVALID_CONDITION_VALUE', 
              message: 'Invalid condition value. Must be one of: EXCELLENT, GOOD, FAIR, POOR, DAMAGED' 
            } 
          },
          { status: 400 }
        )
      }
    }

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
      where: { id: bookId }
    })

    if (!book) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } },
        { status: 404 }
      )
    }

    // Validate copy exists and belongs to the book
    const bookCopy = await prisma.bookcopy.findFirst({
      where: {
        id: copyId,
        bookId: bookId
      }
    })

    if (!bookCopy) {
      return NextResponse.json(
        { success: false, error: { code: 'COPY_NOT_FOUND', message: 'Book copy not found or does not belong to this book' } },
        { status: 404 }
      )
    }

    // Check if book has available copies
    const availableCopies = await prisma.bookcopy.findMany({
      where: {
        bookId: bookId,
        status: 'AVAILABLE'
      }
    })

    if (availableCopies.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'NO_AVAILABLE_COPIES', 
            message: 'No available copies of this book. Please use the reservation system instead.' 
          } 
        },
        { status: 400 }
      )
    }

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
        { 
          success: false, 
          error: { 
            code: 'OVERDUE_BOOKS', 
            message: 'Cannot request to borrow: You have overdue books' 
          } 
        },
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
        { 
          success: false, 
          error: { 
            code: 'BORROW_LIMIT', 
            message: `Cannot request to borrow: Maximum borrowing limit reached (${activeBorrows}/${maxBorrows} books)` 
          } 
        },
        { status: 400 }
      )
    }

    // Check if user already has this book borrowed
    const activeBorrow = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        returnDate: null
      }
    })

    if (activeBorrow) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'ALREADY_BORROWED', 
            message: 'Cannot request to borrow: You already have this book borrowed' 
          } 
        },
        { status: 400 }
      )
    }

    // Check if user already has a pending borrow request for this book
    const existingRequest = await prisma.borrowrequest.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        status: 'PENDING'
      }
    })

    if (existingRequest) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'DUPLICATE_REQUEST', 
            message: 'You already have a pending borrow request for this book' 
          } 
        },
        { status: 400 }
      )
    }

    // Create borrow request
    const borrowRequest = await prisma.borrowrequest.create({
      data: {
        id: `borrow_req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        bookId: bookId,
        userId: userId,
        expectedReturnDate: new Date(expectedReturnDate),
        status: 'PENDING',
        initialCondition: initialCondition || null,
        conditionNotes: conditionNotes || null,
        requestNotes: requestNotes || null,
        requestDate: new Date()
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
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        }
      }
    })

    console.log('Mobile Borrow Request API: Successfully created borrow request', borrowRequest.id, 'for user', userId)

    return NextResponse.json({
      success: true,
      message: 'Borrow request submitted successfully',
      data: {
        requestId: borrowRequest.id,
        bookId: borrowRequest.bookId,
        userId: borrowRequest.userId,
        requestDate: borrowRequest.requestDate,
        expectedReturnDate: borrowRequest.expectedReturnDate,
        status: borrowRequest.status,
        initialCondition: borrowRequest.initialCondition,
        conditionNotes: borrowRequest.conditionNotes,
        requestNotes: borrowRequest.requestNotes,
        book: borrowRequest.book,
        user: borrowRequest.user
      }
    })

  } catch (error) {
    console.error('Mobile Borrow Request API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'An error occurred while processing the borrow request' 
        } 
      },
      { status: 500 }
    )
  }
}

// Get user's borrow requests
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'

    console.log('Mobile Borrow Request API: Fetching requests for user:', userId, 'book:', bookId, 'status:', status)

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

    // Build where clause
    const whereClause: any = {
      userId: userId,
      bookId: bookId
    }

    // Filter by status
    if (status !== 'all') {
      whereClause.status = status.toUpperCase()
    }

    const borrowRequests = await prisma.borrowrequest.findMany({
      where: whereClause,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true
          }
        }
      },
      orderBy: { requestDate: 'desc' }
    })

    console.log('Mobile Borrow Request API: Found requests:', borrowRequests.length)

    // Transform to mobile API format
    const transformRequest = (request: any) => ({
      id: request.id,
      bookId: request.bookId,
      bookTitle: request.book.title,
      bookAuthor: request.book.author,
      status: request.status,
      requestDate: request.requestDate,
      expectedReturnDate: request.expectedReturnDate,
      processedDate: request.processedDate,
      initialCondition: request.initialCondition,
      conditionNotes: request.conditionNotes,
      requestNotes: request.requestNotes,
      processedBy: request.processedBy,
      rejectionReason: request.rejectionReason
    })

    return NextResponse.json({
      success: true,
      data: {
        requests: borrowRequests.map(transformRequest)
      }
    })

  } catch (error) {
    console.error('Mobile Borrow Request API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'An error occurred while fetching borrow requests' 
        } 
      },
      { status: 500 }
    )
  }
}
