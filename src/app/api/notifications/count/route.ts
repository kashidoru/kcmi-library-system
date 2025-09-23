import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const module = searchParams.get('module');
    const target = searchParams.get('target') || 'admin';
    const read = searchParams.get('read') === 'false' ? false : undefined;

    console.log('📊 Notification count API called:', { module, target, read });

    // Build where clause
    const whereClause: any = {};

    // Filter by target audience
    if (target) {
      whereClause.OR = [
        { target: target },
        { target: 'both' }
      ];
    }

    // Filter by read status
    if (read !== undefined) {
      whereClause.read = read;
    }

    // Filter by module
    if (module) {
      whereClause.module = module;
    }

    console.log('📊 Where clause:', whereClause);

    // Get count
    const count = await prisma.notification.count({
      where: whereClause
    });

    console.log('📊 Notification count result:', count);

    return NextResponse.json({ count });
  } catch (error) {
    console.error('❌ Error fetching notification count:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notification count' },
      { status: 500 }
    );
  }
}
