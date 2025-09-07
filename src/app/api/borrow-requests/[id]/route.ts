import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookConditionService } from '../../../../lib/services/book-condition-service'

// Get specific borrow request
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: requestId } = await params

    console.log('Borrow Request API: Fetching request:', requestId)

    const borrowRequest = await prisma.borrowrequest.findUnique({
      where: { id: requestId },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            studentPhoto: true
          }
        },
        processedByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    if (!borrowRequest) {
      return NextResponse.json(
        { success: false, error: { code: 'REQUEST_NOT_FOUND', message: 'Borrow request not found' } },
        { status: 404 }
      )
    }

    // Get available copies for this book
    const availableCopies = await prisma.bookcopy.findMany({
      where: {
        bookId: borrowRequest.bookId,
        status: 'AVAILABLE'
      },
      select: {
        id: true,
        copyNumber: true,
        condition: true,
        status: true
      }
    })

    const transformedRequest = {
      id: borrowRequest.id,
      bookId: borrowRequest.bookId,
      userId: borrowRequest.userId,
      bookTitle: borrowRequest.book.title,
      bookAuthor: borrowRequest.book.author,
      bookIsbn: borrowRequest.book.isbn,
      userFirstName: borrowRequest.user.firstName,
      userLastName: borrowRequest.user.lastName,
      userEmail: borrowRequest.user.email,
      userRole: borrowRequest.user.role,
      userPhoto: borrowRequest.user.studentPhoto,
      status: borrowRequest.status,
      requestDate: borrowRequest.requestDate,
      expectedReturnDate: borrowRequest.expectedReturnDate,
      processedDate: borrowRequest.processedDate,
      initialCondition: borrowRequest.initialCondition,
      conditionNotes: borrowRequest.conditionNotes,
      requestNotes: borrowRequest.requestNotes,
      processedBy: borrowRequest.processedBy,
      processedByName: borrowRequest.processedByUser ? 
        `${borrowRequest.processedByUser.firstName} ${borrowRequest.processedByUser.lastName}` : null,
      rejectionReason: borrowRequest.rejectionReason,
      availableCopies: availableCopies,
      daysSinceRequest: Math.floor((new Date().getTime() - new Date(borrowRequest.requestDate).getTime()) / (1000 * 60 * 60 * 24))
    }

    return NextResponse.json({
      success: true,
      data: transformedRequest
    })

  } catch (error) {
    console.error('Borrow Request API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'An error occurred while fetching the borrow request' 
        } 
      },
      { status: 500 }
    )
  }
}

// Process borrow request (approve/reject)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: requestId } = await params
    const body = await request.json()
    const { action, copyId, librarianId, rejectionReason, conditionNotes } = body

    console.log('Borrow Request API: Processing request:', requestId, 'action:', action)

    if (!action) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUIRED_FIELDS', 
            message: 'action is required' 
          } 
        },
        { status: 400 }
      )
    }

    if (!['APPROVE', 'REJECT'].includes(action.toUpperCase())) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'INVALID_ACTION', 
            message: 'action must be either APPROVE or REJECT' 
          } 
        },
        { status: 400 }
      )
    }

    // Find the borrow request
    const borrowRequest = await prisma.borrowrequest.findUnique({
      where: { id: requestId },
      include: {
        book: true,
        user: true
      }
    })

    if (!borrowRequest) {
      return NextResponse.json(
        { success: false, error: { code: 'REQUEST_NOT_FOUND', message: 'Borrow request not found' } },
        { status: 404 }
      )
    }

    if (borrowRequest.status !== 'PENDING') {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'REQUEST_ALREADY_PROCESSED', 
            message: 'This request has already been processed' 
          } 
        },
        { status: 400 }
      )
    }

    // Validate librarian exists unless using system automation
    let processedById = librarianId || 'system'
    if (processedById !== 'system') {
      const librarian = await prisma.user.findUnique({
        where: { id: processedById }
      })

      if (!librarian) {
        return NextResponse.json(
          { success: false, error: { code: 'LIBRARIAN_NOT_FOUND', message: 'Librarian not found' } },
          { status: 404 }
        )
      }
    }

    if (action.toUpperCase() === 'APPROVE') {
      // Select copy: use provided copyId if present; otherwise auto-pick first available
      let selectedCopyId = copyId || null
      let bookCopy = null as any
      if (selectedCopyId) {
        bookCopy = await prisma.bookcopy.findFirst({
          where: {
            id: selectedCopyId,
            bookId: borrowRequest.bookId,
            status: 'AVAILABLE'
          }
        })
      } else {
        bookCopy = await prisma.bookcopy.findFirst({
          where: {
            bookId: borrowRequest.bookId,
            status: 'AVAILABLE'
          },
          orderBy: { copyNumber: 'asc' }
        })
        selectedCopyId = bookCopy?.id || null
      }

      if (!bookCopy || !selectedCopyId) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'COPY_NOT_AVAILABLE', 
              message: 'Selected book copy is not available' 
            } 
          },
          { status: 400 }
        )
      }

      // Check if user still has overdue books
      const overdueBooks = await prisma.borrowtransaction.findMany({
        where: {
          userId: borrowRequest.userId,
          returnDate: null,
          dueDate: { lt: new Date() }
        }
      })

      if (overdueBooks.length > 0) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'USER_HAS_OVERDUE_BOOKS', 
              message: 'Cannot approve: User has overdue books' 
            } 
          },
          { status: 400 }
        )
      }

      // Check borrowing limit
      const activeBorrows = await prisma.borrowtransaction.count({
        where: {
          userId: borrowRequest.userId,
          returnDate: null
        }
      })

      if (activeBorrows >= 3) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'BORROW_LIMIT_REACHED', 
              message: 'Cannot approve: User has reached borrowing limit' 
            } 
          },
          { status: 400 }
        )
      }

      // Calculate due date based on user role
      const dueDate = new Date()
      if (borrowRequest.user.role === 'STUDENT') {
        dueDate.setDate(dueDate.getDate() + 14) // 14 days for students
      } else {
        dueDate.setDate(dueDate.getDate() + 30) // 30 days for teachers
      }

      // Create borrow transaction
      const borrowTransaction = await prisma.borrowtransaction.create({
        data: {
          id: `borrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          userId: borrowRequest.userId,
          bookId: borrowRequest.bookId,
          bookCopyId: selectedCopyId,
          borrowDate: new Date(),
          dueDate: dueDate,
          initialCondition: borrowRequest.initialCondition || bookCopy.condition || 'GOOD'
        }
      })

      // Update book copy status
      await prisma.bookcopy.update({
        where: { id: selectedCopyId },
        data: { status: 'BORROWED' }
      })

      // Update book condition if needed
      if (borrowRequest.initialCondition) {
        await BookConditionService.updateConditionOnBorrow({
          bookCopyId: selectedCopyId,
          initialCondition: borrowRequest.initialCondition,
          librarianId: processedById,
          notes: conditionNotes || 'Condition assessed during borrow request approval'
        })
      }

      // Update borrow request status
      await prisma.borrowrequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          processedDate: new Date(),
          processedBy: processedById
        }
      })

      console.log('Borrow Request API: Successfully approved request:', requestId)

      return NextResponse.json({
        success: true,
        message: 'Borrow request approved successfully',
        data: {
          requestId: requestId,
          borrowTransactionId: borrowTransaction.id,
          status: 'APPROVED',
          dueDate: dueDate
        }
      })

    } else {
      // Reject the request
      await prisma.borrowrequest.update({
        where: { id: requestId },
        data: {
          status: 'REJECTED',
          processedDate: new Date(),
          processedBy: librarianId,
          rejectionReason: rejectionReason || 'Request rejected by librarian'
        }
      })

      console.log('Borrow Request API: Successfully rejected request:', requestId)

      return NextResponse.json({
        success: true,
        message: 'Borrow request rejected successfully',
        data: {
          requestId: requestId,
          status: 'REJECTED',
          rejectionReason: rejectionReason || 'Request rejected by librarian'
        }
      })
    }

  } catch (error) {
    console.error('Borrow Request API Error:', error)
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
