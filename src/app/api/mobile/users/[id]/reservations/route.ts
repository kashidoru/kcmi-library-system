import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params;
    const userId = resolvedParams.id;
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
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      },
      orderBy: { reservationDate: 'desc' }
    })

    console.log('Mobile User Reservations API: Found reservations:', reservations.length)
    
    // Filter out reservations with missing books (orphaned reservations)
    const validReservations = reservations.filter(r => r.book !== null);
    
    if (validReservations.length < reservations.length) {
      console.log(`⚠️ Filtered out ${reservations.length - validReservations.length} reservations with missing books`);
    }

    // Transform to mobile API format
    const transformReservation = (reservation: any) => {
      // Handle missing expectedReturnDate (nullable field)
      const expectedReturnDate = reservation.expectedReturnDate 
        ? new Date(reservation.expectedReturnDate) 
        : null;
      const now = new Date();
      
      // Calculate days until expected return (only if expectedReturnDate exists)
      const daysUntilExpected = expectedReturnDate
        ? Math.ceil((expectedReturnDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        : null;
      
      // Check if expired (only if expectedReturnDate exists and status is PENDING)
      const isExpired = expectedReturnDate 
        ? (expectedReturnDate < now && reservation.status === 'PENDING')
        : false;

      return {
        id: reservation.id,
        bookId: reservation.bookId,
        bookTitle: reservation.book?.title || 'Unknown Book',
        bookAuthor: reservation.book?.author || 'Unknown Author',
        bookCover: '', // TODO: Add cover image support
        status: reservation.status || 'PENDING',
        reservationDate: reservation.reservationDate || new Date().toISOString(),
        expectedReturnDate: reservation.expectedReturnDate || null,
        daysUntilExpected: daysUntilExpected,
        isExpired,
        initialCondition: reservation.initialCondition || 'GOOD',
        conditionNotes: reservation.conditionNotes || null,
        fulfilledDate: reservation.fulfilledDate || null,
        cancelledDate: reservation.cancelledDate || null,
        cancelledReason: reservation.cancelledReason || null
      }
    }

    const transformedReservations = validReservations.map(transformReservation)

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
