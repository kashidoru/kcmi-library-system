import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    console.log('Testing database connection...')
    
    // Test basic Prisma connection
    const userCount = await prisma.user.count()
    console.log('Database connection successful. User count:', userCount)
    
    // Test if the new fields exist in bookreservation
    try {
      const reservationCount = await prisma.bookreservation.count()
      console.log('BookReservation table accessible. Count:', reservationCount)
      
      // Try to create a test reservation to see if the schema is working
      const testReservation = await prisma.bookreservation.create({
        data: {
          id: `test_${Date.now()}`,
          bookId: 'test-book-id',
          userId: 'test-user-id',
          expectedReturnDate: new Date(),
          expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          priority: 1,
          status: 'ACTIVE',
          initialCondition: 'GOOD',
          conditionNotes: 'Test reservation'
        }
      })
      console.log('Test reservation created successfully:', testReservation.id)
      
      // Clean up test reservation
      await prisma.bookreservation.delete({
        where: { id: testReservation.id }
      })
      console.log('Test reservation cleaned up')
      
    } catch (reservationError) {
      console.error('BookReservation schema error:', reservationError)
      return NextResponse.json({
        success: false,
        error: 'BookReservation schema error',
        details: reservationError instanceof Error ? reservationError.message : String(reservationError)
      }, { status: 500 })
    }
    
    return NextResponse.json({
      success: true,
      message: 'Database connection and schema test successful',
      userCount,
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Database test error:', error)
    return NextResponse.json({
      success: false,
      error: 'Database connection failed',
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}