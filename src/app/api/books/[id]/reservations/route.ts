import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'

    console.log('Book Reservations API: Fetching reservations for book:', bookId, 'status:', status)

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

    // Build where clause for reservations
    const whereClause: any = {
      bookId: bookId
    }

    // Filter by status
    if (status !== 'all') {
      whereClause.status = status.toUpperCase()
    }

    const reservations = await prisma.bookreservation.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            studentId: true
          }
        }
      },
      orderBy: { reservationDate: 'asc' } // FIFO order
    })

    console.log('Book Reservations API: Found reservations:', reservations.length)

    // Transform to API format
    const transformReservation = (reservation: any) => {
      const expectedReturnDate = new Date(reservation.expectedReturnDate)
      const now = new Date()
      const daysUntilExpected = Math.ceil((expectedReturnDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      const isExpired = expectedReturnDate < now && reservation.status === 'PENDING'

      return {
        id: reservation.id,
        userId: reservation.userId,
        userFirstName: reservation.user.firstName,
        userLastName: reservation.user.lastName,
        userEmail: reservation.user.email,
        studentId: reservation.user.studentId,
        status: reservation.status,
        reservationDate: reservation.reservationDate,
        expectedReturnDate: reservation.expectedReturnDate,
        daysUntilExpected: daysUntilExpected,
        isExpired,
        initialCondition: reservation.initialCondition,
        conditionNotes: reservation.conditionNotes,
        fulfilledDate: reservation.fulfilledDate,
        cancelledDate: reservation.cancelledDate,
        cancelledReason: reservation.cancelledReason
      }
    }

    const transformedReservations = reservations.map(transformReservation)

    return NextResponse.json({
      success: true,
      data: {
        bookId: bookId,
        bookTitle: book.title,
        totalReservations: transformedReservations.length,
        pendingReservations: transformedReservations.filter(r => r.status === 'PENDING').length,
        activeReservations: transformedReservations.filter(r => r.status === 'ACTIVE').length,
        reservations: transformedReservations
      }
    })

  } catch (error) {
    console.error('Book Reservations API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
