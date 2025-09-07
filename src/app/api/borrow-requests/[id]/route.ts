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
      // New behavior: only mark request as APPROVED; do NOT auto-borrow
      try {
        await prisma.borrowrequest.update({
          where: { id: requestId },
          data: {
            status: 'APPROVED',
            processedDate: new Date(),
            processedBy: processedById === 'system' ? null : processedById
          }
        })

        console.log('Borrow Request API: Marked as APPROVED (no auto-borrow):', requestId)

        return NextResponse.json({
          success: true,
          message: 'Borrow request approved. Complete the borrowing in the Borrow Books tab.',
          data: {
            requestId: requestId,
            status: 'APPROVED'
          }
        })
      } catch (e: any) {
        console.error('Borrow Request API: Approval flagging error:', e)
        return NextResponse.json({
          success: false,
          error: {
            code: 'APPROVAL_FAILED',
            message: e?.message || 'Failed while approving request'
          }
        }, { status: 500 })
      }

    } else {
      // Reject the request
      await prisma.borrowrequest.update({
        where: { id: requestId },
        data: {
          status: 'REJECTED',
          processedDate: new Date(),
          processedBy: (librarianId || 'system') === 'system' ? null : librarianId,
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
