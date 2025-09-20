import { prisma } from '@/lib/prisma'
import { sendReservationReadyEmail } from '@/lib/email-service'

export class ReservationService {
  /**
   * Check and fulfill approved reservations when a book is returned
   */
  static async checkAndFulfillReservations(bookId: string, returnedCopyId: string): Promise<boolean> {
    try {
      console.log('ReservationService: Checking for approved reservations for book:', bookId)

      // Get approved reservations for this book (FIFO order by priority and reservation date)
      const approvedReservations = await prisma.bookreservation.findMany({
        where: {
          bookId: bookId,
          status: 'ACTIVE' // Changed from PENDING to ACTIVE for approved reservations
        },
        orderBy: [
          { priority: 'asc' },
          { reservationDate: 'asc' }
        ],
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true
            }
          },
          book: {
            select: {
              title: true,
              author: true
            }
          }
        }
      })

      if (approvedReservations.length === 0) {
        console.log('ReservationService: No approved reservations found for book:', bookId)
        return false
      }

      // Get the highest priority oldest reservation (FIFO)
      const nextReservation = approvedReservations[0]
      console.log('ReservationService: Fulfilling next reservation:', nextReservation.id)

      // Update reservation status to READY
      await prisma.bookreservation.update({
        where: { id: nextReservation.id },
        data: {
          status: 'READY',
          fulfilledDate: new Date()
        }
      })

      // Update book copy status to RESERVED
      await prisma.bookcopy.update({
        where: { id: returnedCopyId },
        data: {
          status: 'RESERVED',
          reservedBy: nextReservation.userId,
          reservationId: nextReservation.id,
          reservationDate: new Date()
        }
      })

      // Send notification to user
      await this.sendReservationReadyNotification(nextReservation)

      console.log('ReservationService: Successfully fulfilled reservation:', nextReservation.id)
      return true

    } catch (error) {
      console.error('ReservationService: Error fulfilling reservation:', error)
      return false
    }
  }

  /**
   * Send notification when reservation is ready for pickup
   */
  static async sendReservationReadyNotification(reservation: any): Promise<void> {
    try {
      console.log(`ReservationService: Sending notification to ${reservation.user.email} for book "${reservation.book.title}"`)
      
      // Send actual email notification
      const emailSent = await sendReservationReadyEmail(
        reservation.user.email,
        reservation.user.firstName,
        reservation.user.lastName,
        reservation.book.title,
        reservation.book.author,
        reservation.id
      )
      
      if (emailSent) {
        console.log(`ReservationService: Email notification sent successfully to ${reservation.user.email}`)
      } else {
        console.error(`ReservationService: Failed to send email notification to ${reservation.user.email}`)
      }
      
    } catch (error) {
      console.error('ReservationService: Error sending notification:', error)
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
