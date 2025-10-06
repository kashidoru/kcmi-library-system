import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { borrowrequest_status } from '@prisma/client'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'

    console.log('Mobile User Borrow Requests API: Fetching requests for user:', userId, 'status:', status)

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
      userId: userId
    }

    // Filter by status
    if (status !== 'all') {
      whereClause.status = status.toUpperCase() as borrowrequest_status
    }

    const borrowRequests = await prisma.borrowrequest.findMany({
      where: whereClause,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true
          }
        }
      },
      orderBy: { requestDate: 'desc' }
    })

    console.log('Mobile User Borrow Requests API: Found requests:', borrowRequests.length)

    // Transform to mobile API format
    const transformRequest = (request: any) => ({
      id: request.id,
      bookId: request.bookId,
      bookTitle: request.book.title,
      bookAuthor: request.book.author,
      bookCover: request.book.qrCode || '',
      status: request.status,
      requestDate: request.requestDate,
      expectedReturnDate: request.expectedReturnDate,
      processedDate: request.processedDate,
      initialCondition: request.initialCondition,
      conditionNotes: request.conditionNotes,
      requestNotes: request.requestNotes,
      processedBy: request.processedBy,
      rejectionReason: request.rejectionReason,
      daysUntilExpected: request.expectedReturnDate ? 
        Math.ceil((new Date(request.expectedReturnDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null
    })

    return NextResponse.json({
      success: true,
      data: {
        requests: borrowRequests.map(transformRequest)
      }
    })

  } catch (error) {
    console.error('Mobile User Borrow Requests API Error:', error)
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
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params
    const body = await request.json()
    const { requestId, reason } = body

    console.log('Mobile Cancel Borrow Request API: User', userId, 'cancelling request', requestId)

    if (!requestId) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUEST_ID', 
            message: 'requestId is required' 
          } 
        },
        { status: 400 }
      )
    }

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

    // Find the borrow request
    const borrowRequest = await prisma.borrowrequest.findFirst({
      where: {
        id: requestId,
        userId: userId
      }
    })

    if (!borrowRequest) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'REQUEST_NOT_FOUND', 
            message: 'Borrow request not found' 
          } 
        },
        { status: 404 }
      )
    }

    // Check if request can be cancelled
    if (borrowRequest.status === 'APPROVED') {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'REQUEST_ALREADY_APPROVED', 
            message: 'Cannot cancel: Request has already been approved' 
          } 
        },
        { status: 400 }
      )
    }

    if (borrowRequest.status === 'REJECTED') {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'REQUEST_ALREADY_REJECTED', 
            message: 'Cannot cancel: Request has already been rejected' 
          } 
        },
        { status: 400 }
      )
    }

    if (borrowRequest.status === 'CANCELLED') {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'REQUEST_ALREADY_CANCELLED', 
            message: 'Request has already been cancelled' 
          } 
        },
        { status: 400 }
      )
    }

    // Update request status to cancelled
    const updatedRequest = await prisma.borrowrequest.update({
      where: { id: requestId },
      data: {
        status: 'CANCELLED',
        processedDate: new Date(),
        rejectionReason: reason || 'Cancelled by user'
      }
    })

    console.log('Mobile Cancel Borrow Request API: Successfully cancelled request', requestId)

    return NextResponse.json({
      success: true,
      message: 'Borrow request cancelled successfully',
      data: {
        requestId: updatedRequest.id,
        status: updatedRequest.status,
        processedDate: updatedRequest.processedDate
      }
    })

  } catch (error) {
    console.error('Mobile Cancel Borrow Request API Error:', error)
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
