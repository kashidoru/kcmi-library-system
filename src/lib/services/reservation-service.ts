import { prisma } from '@/lib/prisma'

export class ReservationService {
  /**
   * Check and fulfill pending reservations when a book is returned
   */
  static async checkAndFulfillReservations(bookId: string, returnedCopyId: string): Promise<boolean> {
    try {
      console.log('ReservationService: Checking for pending reservations for book:', bookId)

      // Get pending reservations for this book (FIFO order)
      const pendingReservations = await prisma.bookreservation.findMany({
        where: {
          bookId: bookId,
          status: 'PENDING'
        },
        orderBy: { reservationDate: 'asc' }
      })

      if (pendingReservations.length === 0) {
        console.log('ReservationService: No pending reservations found for book:', bookId)
        return false
      }

      // Get the oldest reservation (FIFO)
      const oldestReservation = pendingReservations[0]
      console.log('ReservationService: Fulfilling oldest reservation:', oldestReservation.id)

      // Update reservation status to ACTIVE
      await prisma.bookreservation.update({
        where: { id: oldestReservation.id },
        data: {
          status: 'ACTIVE',
          fulfilledDate: new Date()
        }
      })

      // Update book copy status to RESERVED
      await prisma.bookcopy.update({
        where: { id: returnedCopyId },
        data: {
          status: 'RESERVED',
          reservedBy: oldestReservation.userId,
          reservationId: oldestReservation.id,
          reservationDate: new Date()
        }
      })

      console.log('ReservationService: Successfully fulfilled reservation:', oldestReservation.id)
      return true

    } catch (error) {
      console.error('ReservationService: Error fulfilling reservation:', error)
      return false
    }
  }

  /**
   * Expire reservations that are past their expected return date
   */
  static async expireOverdueReservations(): Promise<number> {
    try {
      console.log('ReservationService: Checking for overdue reservations')

      const now = new Date()
      
      const expiredReservations = await prisma.bookreservation.updateMany({
        where: {
          status: 'PENDING',
          expectedReturnDate: { lt: now }
        },
        data: {
          status: 'EXPIRED'
        }
      })

      console.log('ReservationService: Expired reservations:', expiredReservations.count)
      return expiredReservations.count

    } catch (error) {
      console.error('ReservationService: Error expiring reservations:', error)
      return 0
    }
  }

  /**
   * Get reservation statistics for a book
   */
  static async getBookReservationStats(bookId: string) {
    try {
      const stats = await prisma.bookreservation.groupBy({
        by: ['status'],
        where: { bookId: bookId },
        _count: { status: true }
      })

      const result: Record<string, number> = {}
      stats.forEach(stat => {
        result[stat.status] = stat._count.status
      })

      return result

    } catch (error) {
      console.error('ReservationService: Error getting reservation stats:', error)
      return {}
    }
  }

  /**
   * Clean up expired reservations (optional maintenance function)
   */
  static async cleanupExpiredReservations(): Promise<number> {
    try {
      console.log('ReservationService: Cleaning up expired reservations')

      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const deletedReservations = await prisma.bookreservation.deleteMany({
        where: {
          status: 'EXPIRED',
          expectedReturnDate: { lt: thirtyDaysAgo }
        }
      })

      console.log('ReservationService: Cleaned up expired reservations:', deletedReservations.count)
      return deletedReservations.count

    } catch (error) {
      console.error('ReservationService: Error cleaning up expired reservations:', error)
      return 0
    }
  }
}
