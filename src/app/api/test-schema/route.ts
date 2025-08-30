import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Test if we can query the new fields
    const testBook = await prisma.book.findFirst({
      select: {
        id: true,
        title: true,
        shelfLocationPrefix: true,
        courseProgram: true,
        isBorrowable: true
      }
    })

    if (!testBook) {
      return NextResponse.json({
        success: false,
        error: 'No books found in database',
        schema: {
          hasShelfLocationPrefix: false,
          hasCourseProgram: false,
          hasIsBorrowable: false
        }
      })
    }

    // Check if new fields exist and have values
    const hasShelfLocationPrefix = 'shelfLocationPrefix' in testBook
    const hasCourseProgram = 'courseProgram' in testBook
    const hasIsBorrowable = 'isBorrowable' in testBook

    return NextResponse.json({
      success: true,
      message: 'Schema check completed',
      testBook: {
        id: testBook.id,
        title: testBook.title,
        shelfLocationPrefix: testBook.shelfLocationPrefix,
        courseProgram: testBook.courseProgram,
        isBorrowable: testBook.isBorrowable
      },
      schema: {
        hasShelfLocationPrefix,
        hasCourseProgram,
        hasIsBorrowable
      }
    })

  } catch (error) {
    console.error('Schema test error:', error)
    
    return NextResponse.json({
      success: false,
      error: 'Schema test failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      schema: {
        hasShelfLocationPrefix: false,
        hasCourseProgram: false,
        hasIsBorrowable: false
      }
    }, { status: 500 })
  }
}
