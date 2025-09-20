import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; reservationId: string }> }
) {
  try {
    const { id: userId, reservationId } = await params
    const body = await request.json().catch(() => ({}))
    const { reason } = body

    console.log('Mobile Cancel Reservation API: User', userId, 'cancelling reservation', reservationId)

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

    // Find the reservation
    const reservation = await prisma.bookreservation.findFirst({
      where: {
        id: reservationId,
        userId: userId
      }
    })

    if (!reservation) {
      return NextResponse.json(
        { success: false, error: { code: 'RESERVATION_NOT_FOUND', message: 'Reservation not found' } },
        { status: 404 }
      )
    }

    // Check if reservation can be cancelled
    if (reservation.status === 'FULFILLED') {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'RESERVATION_FULFILLED', 
            message: 'Cannot cancel: Reservation has already been fulfilled' 
          } 
        },
        { status: 400 }
      )
    }

    if (reservation.status === 'CANCELLED') {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'RESERVATION_ALREADY_CANCELLED', 
            message: 'Reservation has already been cancelled' 
          } 
        },
        { status: 400 }
      )
    }

    // Update reservation status
    const updatedReservation = await prisma.bookreservation.update({
      where: { id: reservationId },
      data: {
        status: 'CANCELLED',
        cancelledDate: new Date(),
        cancelledReason: reason || 'Cancelled by user'
      }
    })

    // If this reservation was linked to a specific book copy, release it
    if (reservation.bookCopyId) {
      await prisma.bookcopy.update({
        where: { id: reservation.bookCopyId },
        data: {
          reservedBy: null,
          reservationId: null,
          reservationDate: null
        }
      })
    }

    console.log('Mobile Cancel Reservation API: Successfully cancelled reservation', reservationId, 'for user', userId)

    return NextResponse.json({
      success: true,
      message: 'Reservation cancelled successfully',
      data: {
        reservationId: updatedReservation.id,
        status: updatedReservation.status,
        cancelledDate: updatedReservation.cancelledDate,
        cancelledReason: updatedReservation.cancelledReason
      }
    })

  } catch (error) {
    console.error('Mobile Cancel Reservation API Error:', error)
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    })
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
