import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { module } = body;

    if (!module) {
      return NextResponse.json(
        { error: 'Module is required' },
        { status: 400 }
      );
    }

    // Mark all unread notifications for this module as read
    const result = await prisma.notification.updateMany({
      where: {
        module: module,
        read: false,
        OR: [
          { target: 'admin' },
          { target: 'both' }
        ]
      },
      data: {
        read: true
      }
    });

    return NextResponse.json({ 
      success: true, 
      updatedCount: result.count 
    });
  } catch (error) {
    console.error('Error marking module notifications as read:', error);
    return NextResponse.json(
      { error: 'Failed to mark notifications as read' },
      { status: 500 }
    );
  }
}
