import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const bookId = searchParams.get('bookId')
    const isbn = searchParams.get('isbn')

    console.log('Mobile Book Availability API: Params:', { bookId, isbn })

    if (!bookId && !isbn) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_PARAMS', message: 'Either bookId or isbn is required' } },
        { status: 400 }
      )
    }

    let whereClause: any = {}

    if (bookId) {
      whereClause.id = bookId
    } else if (isbn) {
      whereClause.isbn = isbn
    }

    // Get book with copy information
    const book = await prisma.book.findFirst({
      where: {
        ...whereClause,
        isArchived: false
      },
      include: {
        bookcopy: {
          where: {
            status: { not: 'LOST' } // Exclude lost copies
          },
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
            location: true,
            dateAcquired: true,
            lastUpdated: true
          },
          orderBy: {
            copyNumber: 'asc'
          }
        }
      }
    })

    if (!book) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } },
        { status: 404 }
      )
    }

    console.log('Mobile Book Availability API: Found book:', book.title)

    // Calculate real-time availability
    const totalCopies = book.bookcopy.length
    const availableCopies = book.bookcopy.filter(copy => copy.status === 'AVAILABLE').length
    const borrowedCopies = book.bookcopy.filter(copy => copy.status === 'BORROWED').length
    const reservedCopies = book.bookcopy.filter(copy => copy.status === 'RESERVED').length
    const damagedCopies = book.bookcopy.filter(copy => copy.status === 'DAMAGED').length

    // Get detailed copy information
    const copyDetails = book.bookcopy.map(copy => {
      return {
        id: copy.id,
        copyNumber: copy.copyNumber,
        status: copy.status, // ✅ UPPERCASE as per frontend spec
        condition: copy.condition, // ✅ UPPERCASE as per frontend spec
        location: copy.location,
        dateAcquired: copy.dateAcquired,
        lastUpdated: copy.lastUpdated
      }
    })

    const availabilityInfo = {
      bookId: book.id,
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      totalCopies,
      availableCopies,
      borrowedCopies,
      reservedCopies,
      damagedCopies,
      availabilityStatus: availableCopies > 0 ? 'available' : 'unavailable',
      copyDetails
    }

    return NextResponse.json({
      success: true,
      data: availabilityInfo
    })

  } catch (error) {
    console.error('Mobile Book Availability API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
