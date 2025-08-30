import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Test basic database connection
    const bookCount = await prisma.book.count()
    
    // Test conditionchange table
    const conditionChangeCount = await prisma.conditionchange.count()
    
    // Test bookcopy table
    const bookCopyCount = await prisma.bookcopy.count()
    
    // Test user table
    const userCount = await prisma.user.count()

    return NextResponse.json({
      success: true,
      message: 'Database connection successful',
      counts: {
        books: bookCount,
        conditionChanges: conditionChangeCount,
        bookCopies: bookCopyCount,
        users: userCount
      }
    })
  } catch (error) {
    console.error('Database test error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Database connection failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
