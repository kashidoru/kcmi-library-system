import { NextResponse, NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { borrowrequest_status } from '@prisma/client'

// Get all borrow requests (for librarians)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const userId = searchParams.get('userId') // Add userId filter

    console.log('Borrow Requests API: Fetching requests with filters:', { status, page, limit, search, userId })

    // Build where clause
    const whereClause: any = {}

    // Filter by userId if provided (for mobile app)
    if (userId) {
      whereClause.userId = userId
    }

    // Filter by status
    if (status !== 'all') {
      whereClause.status = status.toUpperCase() as borrowrequest_status
    }

    // Add search functionality
    if (search) {
        whereClause.OR = [
          {
            user: {
              OR: [
                { firstName: { contains: search } },
                { lastName: { contains: search } },
                { email: { contains: search } }
              ]
            }
          },
          {
            book: {
              OR: [
                { title: { contains: search } },
                { author: { contains: search } },
                { isbn: { contains: search } }
              ]
            }
          }
        ]
    }

    // Get total count for pagination
    const totalCount = await prisma.borrowrequest.count({
      where: whereClause
    })

    // Get borrow requests with pagination
    const borrowRequests = await prisma.borrowrequest.findMany({
      where: whereClause,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true,
            bookcopy: {
              where: {
                status: 'AVAILABLE'
              },
              select: {
                id: true
              }
            }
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
      },
      orderBy: { requestDate: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    console.log('Borrow Requests API: Found requests:', borrowRequests.length, 'out of', totalCount)

    // Transform to API format
    const transformRequest = (request: any) => ({
      id: request.id,
      bookId: request.bookId,
      userId: request.userId,
      book: {
        id: request.book.id,
        title: request.book.title,
        author: request.book.author,
        isbn: request.book.isbn,
        availableCopies: request.book.bookcopy ? request.book.bookcopy.length : 0
      },
      userFirstName: request.user.firstName,
      userLastName: request.user.lastName,
      userEmail: request.user.email,
      userRole: request.user.role,
      userPhoto: request.user.studentPhoto,
      status: request.status,
      requestDate: request.requestDate,
      expectedReturnDate: request.expectedReturnDate,
      processedDate: request.processedDate,
      initialCondition: request.initialCondition,
      conditionNotes: request.conditionNotes,
      requestNotes: request.requestNotes,
      processedBy: request.processedBy,
      processedByName: request.processedByUser ? 
        `${request.processedByUser.firstName} ${request.processedByUser.lastName}` : null,
      rejectionReason: request.rejectionReason,
      daysSinceRequest: Math.floor((new Date().getTime() - new Date(request.requestDate).getTime()) / (1000 * 60 * 60 * 24))
    })

    return NextResponse.json({
      success: true,
      data: {
        requests: borrowRequests.map(transformRequest),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        }
      }
    })

  } catch (error) {
    console.error('Borrow Requests API Error:', error)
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

// Cancel a borrow request
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const requestId = searchParams.get('requestId')
    const userId = searchParams.get('userId')

    console.log('Borrow Requests API: Cancelling request:', { requestId, userId })

    // Validate required parameters
    if (!requestId || !userId) {
      return NextResponse.json(
        { 
          success: false,
          error: { 
            code: 'MISSING_REQUIRED_FIELDS', 
            message: 'Request ID and User ID are required' 
          } 
        },
        { status: 400 }
      )
    }

    // Find the borrow request
    const borrowRequest = await prisma.borrowrequest.findFirst({
      where: {
        id: requestId,
        userId: userId,
        status: 'PENDING'
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        },
        user: {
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
        { 
          success: false,
          error: { 
            code: 'REQUEST_NOT_FOUND', 
            message: 'Borrow request not found or not pending' 
          } 
        },
        { status: 404 }
      )
    }

    // Update request status to CANCELLED
    const updatedRequest = await prisma.borrowrequest.update({
      where: { id: requestId },
      data: {
        status: 'CANCELLED',
        processedDate: new Date(),
        rejectionReason: 'Cancelled by user'
      }
    })

    console.log('Borrow Requests API: Successfully cancelled request:', requestId)

    return NextResponse.json({
      success: true,
      message: 'Borrow request cancelled successfully',
      requestId: requestId,
      status: 'CANCELLED',
      type: 'request',
      data: {
        requestId: updatedRequest.id,
        bookId: updatedRequest.bookId,
        userId: updatedRequest.userId,
        status: updatedRequest.status,
        processedDate: updatedRequest.processedDate,
        rejectionReason: updatedRequest.rejectionReason,
        book: {
          id: borrowRequest.book.id,
          title: borrowRequest.book.title,
          author: borrowRequest.book.author
        },
        user: {
          id: borrowRequest.user.id,
          firstName: borrowRequest.user.firstName,
          lastName: borrowRequest.user.lastName
        }
      }
    })

  } catch (error) {
    console.error('Borrow Requests API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'An error occurred while cancelling the borrow request' 
        } 
      },
      { status: 500 }
    )
  }
}
