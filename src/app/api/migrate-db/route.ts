import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const prisma = new PrismaClient();

export async function POST() {
  try {
    console.log('🔄 Starting database migration...');
    
    // Run Prisma migrations
    const { stdout, stderr } = await execAsync('npx prisma db push');
    
    console.log('Migration output:', stdout);
    if (stderr) console.log('Migration stderr:', stderr);
    
    // Test the connection after migration
    await prisma.$connect();
    const userCount = await prisma.user.count();
    
    return NextResponse.json({ 
      message: 'Database migration completed successfully',
      userCount: userCount,
      migrationOutput: stdout,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Migration error:', error);
    return NextResponse.json(
      { 
        error: 'Database migration failed',
        details: error.message,
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
