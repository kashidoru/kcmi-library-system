import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const read = searchParams.get('read');
    const userId = searchParams.get('userId');
    const target = searchParams.get('target'); // 'user', 'admin', or 'both'
    const limit = parseInt(searchParams.get('limit') || '50');

    // Build where clause
    const whereClause: any = {};
    
    if (type) {
      whereClause.type = type;
    }
    
    if (read !== null) {
      whereClause.read = read === 'true';
    }

    // Filter by target audience
    if (target) {
      whereClause.OR = [
        { target: target },
        { target: 'both' }
      ];
    }

    // If userId is provided, filter for user-specific notifications only
    if (userId) {
      whereClause.AND = [
        {
          OR: [
            // Notifications where data contains the userId (exact match)
            {
              data: {
                contains: `"userId":"${userId}"`
              }
            },
            // Notifications where data contains the user ID with space
            {
              data: {
                contains: `"userId": "${userId}"`
              }
            },
            // Notifications where data contains the user ID without quotes
            {
              data: {
                contains: `userId:${userId}`
              }
            },
            // Also check for reservationId, bookId, fineId that match userId
            // Note: transactionId is NOT the userId - it's the transaction ID, so we check if the transaction belongs to the user
            {
              data: {
                contains: `"reservationId":"${userId}"`
              }
            },
            {
              data: {
                contains: `"bookId":"${userId}"`
              }
            },
            {
              data: {
                contains: `"fineId":"${userId}"`
              }
            }
          ]
        },
        // Only show user-targeted notifications
        {
          OR: [
            { target: 'user' },
            { target: 'both' }
          ]
        }
      ];
    }

    // Fetch notifications from database
    const notifications = await prisma.notification.findMany({
      where: whereClause,
      orderBy: {
        timestamp: 'desc'
      },
      take: limit,
    });

    // Post-process to filter notifications that have transactionId in data
    // For notifications with transactionId, we need to verify the transaction belongs to the user
    let filteredNotifications = notifications;
    if (userId) {
      const notificationsWithTransaction = notifications.filter(n => {
        try {
          const data = typeof n.data === 'string' ? JSON.parse(n.data) : (n.data || {});
          return data.transactionId && !data.userId; // Has transactionId but no userId in data
        } catch {
          return false;
        }
      });

      if (notificationsWithTransaction.length > 0) {
        // Get transaction IDs
        const transactionIds = notificationsWithTransaction.map(n => {
          try {
            const data = typeof n.data === 'string' ? JSON.parse(n.data) : (n.data || {});
            return data.transactionId;
          } catch {
            return null;
          }
        }).filter(id => id);

        // Verify transactions belong to the user
        if (transactionIds.length > 0) {
          const userTransactions = await prisma.borrowtransaction.findMany({
            where: {
              id: { in: transactionIds },
              userId: userId
            },
            select: { id: true }
          });

          const validTransactionIds = new Set(userTransactions.map(t => t.id));

          // Filter notifications - keep those with userId in data OR valid transactionId
          filteredNotifications = notifications.filter(n => {
            try {
              const data = typeof n.data === 'string' ? JSON.parse(n.data) : (n.data || {});
              // If it has userId matching the user, it's valid
              if (data.userId === userId) return true;
              // If it has transactionId, check if it's valid
              if (data.transactionId && validTransactionIds.has(data.transactionId)) return true;
              // Don't check reservationId, bookId, or fineId as userId - they are different IDs
              // If notification passed initial filter but doesn't have userId or valid transactionId, exclude it
              return false;
            } catch {
              // If we can't parse, include it if it passed the initial filter
              return true;
            }
          });
        }
      }
    }

    // Return filtered notifications in a format that mobile app expects
    // Mobile app expects array directly, but also supports { data: [...] } format
    return NextResponse.json(filteredNotifications, {
      headers: {
        'Content-Type': 'application/json',
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, title, message, module, submodule, data } = body;

    // Validate required fields
    if (!type || !title || !message || !module) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create notification
    const notification = await prisma.notification.create({
      data: {
        type,
        title,
        message,
        module,
        submodule,
        data: data ? JSON.stringify(data) : null,
        timestamp: new Date(),
        read: false,
      },
    });

    return NextResponse.json(notification, { status: 201 });
  } catch (error) {
    console.error('Error creating notification:', error);
    return NextResponse.json(
      { error: 'Failed to create notification' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, read } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Notification ID is required' },
        { status: 400 }
      );
    }

    // Update notification
    const notification = await prisma.notification.update({
      where: { id },
      data: {
        read: read !== undefined ? read : true,
      },
    });

    return NextResponse.json(notification);
  } catch (error) {
    console.error('Error updating notification:', error);
    return NextResponse.json(
      { error: 'Failed to update notification' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { id, all } = body as { id?: string; all?: boolean };

    if (all) {
      await prisma.notification.deleteMany({});
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json(
        { error: 'Notification ID is required' },
        { status: 400 }
      );
    }

    await prisma.notification.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting notification(s):', error);
    return NextResponse.json(
      { error: 'Failed to delete notification(s)' },
      { status: 500 }
    );
  }
}