import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { NotificationService } from '@/lib/notification-service'
import { 
  createUserError, 
  createSuccessResponse, 
  handleMobileError,
  validateRequiredFields,
  validateDate,
  validateCondition,
  createValidationError,
  createDateValidationError,
  createConditionValidationError,
  ErrorCodes
} from '@/src/app/api/_utils/error-handler'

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
    const missingField = validateRequiredFields(
      { copyId, expectedReturnDate }, 
      ['copyId', 'expectedReturnDate']
    )
    
    if (missingField) {
      const errorResponse = createValidationError(missingField)
      return NextResponse.json(errorResponse, { status: 400 })
    }

    // Validate date format and future date
    if (!validateDate(expectedReturnDate)) {
      const errorResponse = createDateValidationError()
      return NextResponse.json(errorResponse, { status: 400 })
    }

    // Validate condition value only if provided
    if (initialCondition && !validateCondition(initialCondition)) {
      const errorResponse = createConditionValidationError()
      return NextResponse.json(errorResponse, { status: 400 })
    }

    // Validate user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      const errorResponse = createUserError(ErrorCodes.USER_NOT_FOUND)
      return NextResponse.json(errorResponse, { status: 404 })
    }

    if (user.status !== 'ACTIVE') {
      const errorResponse = createUserError(ErrorCodes.USER_INACTIVE)
      return NextResponse.json(errorResponse, { status: 403 })
    }

    // Validate book exists
    const book = await prisma.book.findUnique({
      where: { id: bookId }
    })

    if (!book) {
      const errorResponse = createUserError(ErrorCodes.BOOK_NOT_FOUND)
      return NextResponse.json(errorResponse, { status: 404 })
    }

    // Validate copy exists and belongs to the book
    const bookCopy = await prisma.bookcopy.findFirst({
      where: {
        id: copyId,
        bookId: bookId
      }
    })

    if (!bookCopy) {
      const errorResponse = createUserError(ErrorCodes.COPY_NOT_FOUND)
      return NextResponse.json(errorResponse, { status: 404 })
    }

    // Check if book has available copies
    const availableCopies = await prisma.bookcopy.findMany({
      where: {
        bookId: bookId,
        status: 'AVAILABLE'
      }
    })

    if (availableCopies.length === 0) {
      const errorResponse = createUserError(ErrorCodes.BOOK_UNAVAILABLE)
      return NextResponse.json(errorResponse, { status: 400 })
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
      const errorResponse = createUserError(ErrorCodes.OVERDUE_BOOKS)
      return NextResponse.json(errorResponse, { status: 400 })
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
      const errorResponse = createUserError(ErrorCodes.BORROW_LIMIT)
      return NextResponse.json(errorResponse, { status: 400 })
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
      const errorResponse = createUserError(ErrorCodes.ALREADY_BORROWED)
      return NextResponse.json(errorResponse, { status: 400 })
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

    // Create notification for librarians
    try {
      console.log('🔔 Mobile Borrow Request API: Attempting to create notification for borrow request:', {
        requestId: borrowRequest.id,
        userId: borrowRequest.userId,
        bookId: borrowRequest.bookId,
        userName: `${borrowRequest.user.firstName} ${borrowRequest.user.lastName}`,
        bookTitle: borrowRequest.book.title
      });
      
      await NotificationService.notifyNewBorrowRequest(
        borrowRequest,
        borrowRequest.user,
        borrowRequest.book
      );
      console.log('✅ Mobile Borrow Request API: Notification created successfully for borrow request');
      
      // Trigger notification count refresh for real-time updates
      try {
        const { RealTimeNotificationService } = await import('@/lib/real-time-notification-service');
        const service = RealTimeNotificationService.getInstance();
        await service.refresh();
        console.log('🔄 Mobile Borrow Request API: Triggered notification count refresh');
      } catch (refreshError) {
        console.log('⚠️ Mobile Borrow Request API: Failed to trigger notification refresh:', refreshError);
      }
    } catch (notificationError) {
      console.error('❌ Mobile Borrow Request API: Failed to create notification:', notificationError);
      // Don't fail the request if notification fails
    }

    const successResponse = createSuccessResponse({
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
    })

    return NextResponse.json(successResponse)

  } catch (error) {
    const errorResponse = handleMobileError(error, 'Borrow Request Creation')
    return NextResponse.json(errorResponse, { status: 500 })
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
