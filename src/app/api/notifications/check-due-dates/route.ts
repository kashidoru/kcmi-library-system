import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { NotificationService } from '@/lib/notification-service';

export async function POST(request: NextRequest) {
  try {
    console.log('Due Date Check: Starting due date check...');

    // Get all active borrow transactions
    const activeTransactions = await prisma.borrowtransaction.findMany({
      where: {
        status: 'ACTIVE'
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
            lastName: true,
            email: true
          }
        }
      }
    });

    console.log(`Due Date Check: Found ${activeTransactions.length} active transactions`);

    let remindersSent = 0;
    let overdueNotifications = 0;

    for (const transaction of activeTransactions) {
      const dueDate = new Date(transaction.expectedReturnDate);
      const today = new Date();
      const timeDiff = dueDate.getTime() - today.getTime();
      const daysUntilDue = Math.ceil(timeDiff / (1000 * 3600 * 24));

      console.log(`Due Date Check: Transaction ${transaction.id} - Days until due: ${daysUntilDue}`);

      // Send reminder 3 days before due date
      if (daysUntilDue === 3) {
        try {
          await NotificationService.notifyDueDateReminder(
            transaction,
            transaction.book,
            transaction.user,
            daysUntilDue
          );
          remindersSent++;
          console.log(`Due Date Check: Sent 3-day reminder for transaction ${transaction.id}`);
        } catch (error) {
          console.error(`Due Date Check: Error sending 3-day reminder for transaction ${transaction.id}:`, error);
        }
      }

      // Send reminder 1 day before due date
      if (daysUntilDue === 1) {
        try {
          await NotificationService.notifyDueDateReminder(
            transaction,
            transaction.book,
            transaction.user,
            daysUntilDue
          );
          remindersSent++;
          console.log(`Due Date Check: Sent 1-day reminder for transaction ${transaction.id}`);
        } catch (error) {
          console.error(`Due Date Check: Error sending 1-day reminder for transaction ${transaction.id}:`, error);
        }
      }

      // Send overdue notification if past due date
      if (daysUntilDue < 0) {
        try {
          await NotificationService.notifyOverdueBook(
            transaction,
            transaction.book,
            transaction.user
          );
          overdueNotifications++;
          console.log(`Due Date Check: Sent overdue notification for transaction ${transaction.id}`);
        } catch (error) {
          console.error(`Due Date Check: Error sending overdue notification for transaction ${transaction.id}:`, error);
        }
      }
    }

    console.log(`Due Date Check: Completed - ${remindersSent} reminders sent, ${overdueNotifications} overdue notifications sent`);

    return NextResponse.json({
      success: true,
      message: 'Due date check completed',
      data: {
        activeTransactions: activeTransactions.length,
        remindersSent,
        overdueNotifications
      }
    });

  } catch (error) {
    console.error('Due Date Check: Error:', error);
    return NextResponse.json(
      { error: 'Failed to check due dates' },
      { status: 500 }
    );
  }
}
