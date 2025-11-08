import { prisma } from './prisma';
import { getEventBus, EVENT_NAMES } from './event-bus';

export interface CreateNotificationParams {
  type: 'registration' | 'reservation' | 'borrow-request' | 'renewal-request' | 'teacher-request' | 'report' | 'overdue' | 'fine';
  title: string;
  message: string;
  module: string;
  submodule?: string;
  data?: any;
  target?: 'user' | 'admin' | 'both'; // New field to specify target audience
}

export class NotificationService {
  /**
   * Optimize notification data to prevent database column length errors
   * Truncates long strings and keeps only essential fields
   */
  private static optimizeNotificationData(data: any): any {
    if (!data) return null;

    const optimized: any = {};
    const MAX_STRING_LENGTH = 100; // Maximum length for string fields in data

    // Helper to truncate strings
    const truncate = (str: string | null | undefined, maxLen: number): string | null => {
      if (!str) return null;
      if (str.length <= maxLen) return str;
      return str.substring(0, maxLen - 3) + '...';
    };

    // Keep essential IDs (never truncate)
    if (data.reservationId) optimized.reservationId = data.reservationId;
    if (data.requestId) optimized.requestId = data.requestId;
    if (data.transactionId) optimized.transactionId = data.transactionId;
    if (data.bookId) optimized.bookId = data.bookId;
    if (data.userId) optimized.userId = data.userId;
    if (data.fineId) optimized.fineId = data.fineId;

    // Truncate long text fields
    if (data.bookTitle) optimized.bookTitle = truncate(data.bookTitle, MAX_STRING_LENGTH);
    if (data.bookAuthor) optimized.bookAuthor = truncate(data.bookAuthor, MAX_STRING_LENGTH);
    if (data.reason) optimized.reason = truncate(data.reason, MAX_STRING_LENGTH);
    if (data.rejectionReason) optimized.rejectionReason = truncate(data.rejectionReason, MAX_STRING_LENGTH);
    if (data.userName) optimized.userName = truncate(data.userName, MAX_STRING_LENGTH);

    // Keep status and other short fields as-is
    if (data.status) optimized.status = data.status;
    if (data.daysUntilDue !== undefined) optimized.daysUntilDue = data.daysUntilDue;
    if (data.daysOverdue !== undefined) optimized.daysOverdue = data.daysOverdue;
    if (data.amount !== undefined) optimized.amount = data.amount;

    return optimized;
  }

  static async createNotification(params: CreateNotificationParams) {
    try {
      console.log('🔔 Creating notification with params:', {
        type: params.type,
        title: params.title,
        message: params.message,
        module: params.module,
        submodule: params.submodule,
        target: params.target
      });

      // Optimize notification data to prevent length errors
      const optimizedData = this.optimizeNotificationData(params.data);
      const dataString = optimizedData ? JSON.stringify(optimizedData) : null;

      // Check if data string is too long (safety check - most databases have limits)
      const MAX_DATA_LENGTH = 1000; // Conservative limit for notification data
      if (dataString && dataString.length > MAX_DATA_LENGTH) {
        console.warn(`⚠️ Notification data is too long (${dataString.length} chars), further optimizing...`);
        // Further optimize by keeping only IDs
        const minimalData: any = {};
        if (optimizedData.reservationId) minimalData.reservationId = optimizedData.reservationId;
        if (optimizedData.requestId) minimalData.requestId = optimizedData.requestId;
        if (optimizedData.transactionId) minimalData.transactionId = optimizedData.transactionId;
        if (optimizedData.bookId) minimalData.bookId = optimizedData.bookId;
        if (optimizedData.userId) minimalData.userId = optimizedData.userId;
        if (optimizedData.fineId) minimalData.fineId = optimizedData.fineId;
        if (optimizedData.status) minimalData.status = optimizedData.status;
        
        const minimalDataString = JSON.stringify(minimalData);
        if (minimalDataString.length > MAX_DATA_LENGTH) {
          console.error(`❌ Notification data still too long after optimization (${minimalDataString.length} chars), setting to null`);
          // Set to null if still too long - notification will still work, just without metadata
          const notification = await prisma.notification.create({
            data: {
              type: params.type,
              title: params.title,
              message: params.message,
              module: params.module,
              submodule: params.submodule,
              data: null, // Set to null if data is too long
              target: params.target || 'both',
              timestamp: new Date(),
              read: false,
            },
          });
          return notification;
        } else {
          // Use minimal data
          const notification = await prisma.notification.create({
            data: {
              type: params.type,
              title: params.title,
              message: params.message,
              module: params.module,
              submodule: params.submodule,
              data: minimalDataString,
              target: params.target || 'both',
              timestamp: new Date(),
              read: false,
            },
          });
          return notification;
        }
      }

      const notification = await prisma.notification.create({
        data: {
          type: params.type,
          title: params.title,
          message: params.message,
          module: params.module,
          submodule: params.submodule,
          data: dataString,
          target: params.target || 'both', // Default to 'both' for backward compatibility
          timestamp: new Date(),
          read: false,
        },
      });

      console.log(`✅ Notification created successfully: ${params.type} - ${params.title} (ID: ${notification.id})`);

      // Emit server-side event to notify SSE subscribers (web dashboard)
      try {
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id: notification.id,
          type: notification.type,
          module: notification.module,
          target: notification.target,
          timestamp: notification.timestamp.toISOString(),
        });
      } catch (emitErr) {
        console.log('Event emit failed (non-fatal):', emitErr);
      }
      return notification;
    } catch (error) {
      console.error('❌ Error creating notification:', error);
      throw error;
    }
  }

  // Create notification for new user registration
  static async notifyNewRegistration(user: any) {
    const role = user.role?.toLowerCase() || 'user';
    return this.createNotification({
      type: 'registration',
      title: `New ${role} registration`,
      message: `${user.firstName} ${user.lastName} has registered and is pending approval`,
      module: 'user',
      submodule: role === 'student' ? 'students-accounts' : role === 'teacher' ? 'teacher-accounts' : 'librarian-accounts',
      data: { userId: user.id, role: user.role },
      target: 'admin' // Only for librarians
    });
  }

  // Create notification for new borrow request from mobile
  static async notifyNewBorrowRequest(request: any, user: any, book: any) {
    console.log('🔔 Creating notification for borrow request:', {
      requestId: request.id,
      userId: user.id,
      bookId: book.id,
      userName: `${user.firstName} ${user.lastName}`,
      bookTitle: book.title
    });
    
    return this.createNotification({
      type: 'borrow-request',
      title: '📚 New Borrow Request',
      message: `${user.firstName} ${user.lastName} requested to borrow "${book.title}"`,
      module: 'borrow-requests',
      submodule: 'new-borrow-request',
      data: { 
        requestId: request.id, 
        userId: user.id, 
        bookId: book.id,
        userName: `${user.firstName} ${user.lastName}`,
        bookTitle: book.title,
        bookAuthor: book.author
      },
      target: 'admin'
    });
  }

  // Create notification for new renewal request from mobile
  static async notifyNewRenewalRequest(request: any, user: any, book: any) {
    return this.createNotification({
      type: 'renewal-request',
      title: '🔄 New Renewal Request',
      message: `${user.firstName} ${user.lastName} requested to renew "${book.title}"`,
      module: 'renewals',
      submodule: 'new-renewal-request',
      data: { 
        requestId: request.id, 
        userId: user.id, 
        bookId: book.id,
        userName: `${user.firstName} ${user.lastName}`,
        bookTitle: book.title,
        bookAuthor: book.author
      },
      target: 'admin'
    });
  }

  // Create notification for new teacher book request
  static async notifyNewTeacherBookRequest(request: any, user: any, book: any) {
    return this.createNotification({
      type: 'teacher-request',
      title: '👨‍🏫 New Teacher Book Request',
      message: `${user.firstName} ${user.lastName} requested "${book.title}" for teaching`,
      module: 'teacher-requests',
      submodule: 'new-teacher-request',
      data: { 
        requestId: request.id, 
        userId: user.id, 
        bookId: book.id,
        userName: `${user.firstName} ${user.lastName}`,
        bookTitle: book.title,
        bookAuthor: book.author
      },
      target: 'admin'
    });
  }

  // Create notification for new lost/damaged book report
  static async notifyNewLostDamagedReport(report: any, user: any, book: any) {
    return this.createNotification({
      type: 'report',
      title: '⚠️ New Lost/Damaged Book Report',
      message: `${user.firstName} ${user.lastName} reported "${book.title}" as ${report.type}`,
      module: 'lost-damaged',
      data: { 
        reportId: report.id, 
        userId: user.id, 
        bookId: book.id,
        userName: `${user.firstName} ${user.lastName}`,
        bookTitle: book.title,
        reportType: report.type
      },
      target: 'admin'
    });
  }

  // Create notification for new book reservation
  static async notifyNewReservation(reservation: any, book: any, user: any) {
    return this.createNotification({
      type: 'reservation',
      title: 'New book reservation',
      message: `${user.firstName} ${user.lastName} reserved "${book.title}"`,
      module: 'reservations',
      data: { reservationId: reservation.id, bookId: book.id, userId: user.id },
      target: 'admin' // Only for librarians
    });
  }

  // Create notification for new lost/damaged report
  static async notifyNewReport(report: any, book: any, user: any) {
    const reportType = report.reportType?.toLowerCase() || 'issue';
    return this.createNotification({
      type: 'report',
      title: `New ${reportType} report`,
      message: `${reportType} report for "${book.title}" by ${user.firstName} ${user.lastName}`,
      module: 'lost-damaged',
      data: { reportId: report.id, bookId: book.id, userId: user.id, reportType: report.reportType }
    });
  }

  // Create notification for overdue books
  static async notifyOverdueBook(transaction: any, book: any, user: any) {
    return this.createNotification({
      type: 'overdue',
      title: '⚠️ Book Overdue',
      message: `"${book.title}" is overdue. Please return it as soon as possible to avoid additional fines.`,
      module: 'overdue',
      submodule: 'overdue-tracking',
      data: { transactionId: transaction.id, bookId: book.id, userId: user.id },
      target: 'user' // Only for the user
    });
  }

  // Create notification for new fines
  static async notifyNewFine(fine: any, book: any, user: any) {
    return this.createNotification({
      type: 'fine',
      title: '💰 Fine Issued',
      message: `A fine of ₱${fine.amount} has been issued for "${book.title}". Please pay at the library.`,
      module: 'overdue',
      submodule: 'fine-management',
      data: { fineId: fine.id, bookId: book.id, userId: user.id, amount: fine.amount },
      target: 'user' // Only for the user
    });
  }

  // Create notification for photo approval
  static async notifyPhotoApproval(user: any, photoType: string, action: 'approved' | 'rejected') {
    const actionText = action === 'approved' ? 'approved' : 'rejected';
    return this.createNotification({
      type: 'registration',
      title: `Photo ${actionText}`,
      message: `${user.firstName} ${user.lastName}'s ${photoType} has been ${actionText}`,
      module: 'user',
      submodule: 'students-accounts',
      data: { userId: user.id, photoType, action }
    });
  }

  // Create notification for account activation
  static async notifyAccountActivation(user: any) {
    return this.createNotification({
      type: 'registration',
      title: 'Account activated',
      message: `${user.firstName} ${user.lastName}'s account has been activated`,
      module: 'user',
      submodule: 'students-accounts',
      data: { userId: user.id }
    });
  }

  // Create notification for reservation ready
  static async notifyReservationReady(reservation: any, book: any, user: any) {
    return this.createNotification({
      type: 'reservation',
      title: '📚 Your Reserved Book is Ready!',
      message: `"${book.title}" by ${book.author} is now available for pickup. Please visit the library within 7 days.`,
      module: 'reservations',
      submodule: 'reservation-ready',
      data: { 
        reservationId: reservation.id, 
        bookId: book.id, 
        userId: user.id,
        bookTitle: book.title,
        bookAuthor: book.author
      },
      target: 'user' // Only for the user
    });
  }

  // Create notification for due date reminder
  static async notifyDueDateReminder(transaction: any, book: any, user: any, daysUntilDue: number) {
    return this.createNotification({
      type: 'overdue',
      title: '📅 Book Due Soon',
      message: `"${book.title}" is due in ${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'}. Please return it on time.`,
      module: 'overdue',
      submodule: 'due-date-reminder',
      data: { 
        transactionId: transaction.id, 
        bookId: book.id, 
        userId: user.id,
        daysUntilDue: daysUntilDue
      },
      target: 'user' // Only for the user
    });
  }
}
