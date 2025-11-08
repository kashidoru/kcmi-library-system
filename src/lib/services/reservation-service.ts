import { prisma } from '@/lib/prisma'
import { NotificationService } from '@/lib/notification-service'
import { getEventBus, EVENT_NAMES } from '@/lib/event-bus'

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
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
          book: {
            select: {
              id: true,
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

      // Send notification to librarians about available book with reservation
      await this.sendBookAvailableNotification(nextReservation.book, nextReservation)

      // Emit real-time event for reservation status update
      try {
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.ReservationUpdated, {
          id: nextReservation.id,
          status: 'READY',
          bookId: bookId,
          userId: nextReservation.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time event for reservation ready');
      } catch (eventErr) {
        console.log('Event emit failed (non-fatal):', eventErr);
      }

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
      console.log(`ReservationService: Creating notification for user ${reservation.user.id} for book "${reservation.book.title}"`)
      
      // Create in-app notification
      await NotificationService.notifyReservationReady(
        reservation,
        reservation.book,
        reservation.user
      )
      
      console.log(`ReservationService: Notification created successfully for user ${reservation.user.id}`)
      
    } catch (error) {
      console.error('ReservationService: Error creating notification:', error)
    }
  }

  /**
   * Send notification to librarians when book becomes available for reservation
   */
  static async sendBookAvailableNotification(book: any, reservation: any): Promise<void> {
    try {
      console.log(`ReservationService: Creating librarian notification for book "${book.title}" with reservation`)
      
      // Create notification for librarians
      await NotificationService.createNotification({
        type: 'reservation',
        title: '📚 Book Available for Reservation',
        message: `"${book.title}" is now available and has been assigned to ${reservation.user.firstName} ${reservation.user.lastName}'s reservation.`,
        module: 'reservations',
        submodule: 'book-available',
        data: {
          bookId: book.id,
          bookTitle: book.title,
          bookAuthor: book.author,
          reservationId: reservation.id,
          userId: reservation.user.id,
          userName: `${reservation.user.firstName} ${reservation.user.lastName}`
        },
        target: 'admin' // Only for librarians
      })
      
      console.log(`ReservationService: Librarian notification created successfully for book "${book.title}"`)
      
    } catch (error) {
      console.error('ReservationService: Error creating librarian notification:', error)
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
