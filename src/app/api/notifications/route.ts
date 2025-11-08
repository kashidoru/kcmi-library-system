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
            // Also check for reservationId, bookId, fineId, transactionId that match userId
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
            },
            {
              data: {
                contains: `"transactionId":"${userId}"`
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

    // Return notifications in a format that mobile app expects
    // Mobile app expects array directly, but also supports { data: [...] } format
    return NextResponse.json(notifications, {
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