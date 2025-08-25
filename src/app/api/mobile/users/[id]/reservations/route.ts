import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'

    console.log('Mobile User Reservations API: Fetching reservations for user:', userId, 'status:', status)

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

    // Build where clause for reservations
    const whereClause: any = {
      userId: userId
    }

    // Filter by status
    if (status !== 'all') {
      whereClause.status = status.toUpperCase()
    }

    const reservations = await prisma.bookreservation.findMany({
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
      orderBy: { reservationDate: 'desc' }
    })

    console.log('Mobile User Reservations API: Found reservations:', reservations.length)

    // Transform to mobile API format
    const transformReservation = (reservation: any) => {
      const expectedReturnDate = new Date(reservation.expectedReturnDate)
      const now = new Date()
      const daysUntilExpected = Math.ceil((expectedReturnDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      const isExpired = expectedReturnDate < now && reservation.status === 'PENDING'

      return {
        id: reservation.id,
        bookId: reservation.bookId,
        bookTitle: reservation.book.title,
        bookAuthor: reservation.book.author,
        bookCover: '', // TODO: Add cover image support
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
        reservations: transformedReservations
      }
    })

  } catch (error) {
    console.error('Mobile User Reservations API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
