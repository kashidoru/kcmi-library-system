import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const category = searchParams.get('category') || ''
    const availability = searchParams.get('availability') || 'all'
    const shelfLocationPrefix = searchParams.get('shelfLocationPrefix') || searchParams.get('shelfLocation') || ''
    const courseProgram = searchParams.get('courseProgram') || ''
    const borrowable = searchParams.get('borrowable') || searchParams.get('isBorrowable') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    console.log('Mobile Book Search API: Search params:', { query, category, availability, shelfLocationPrefix, courseProgram, borrowable, page, limit })

    if (!query.trim()) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_QUERY', message: 'Search query is required' } },
        { status: 400 }
      )
    }

    const whereClause: any = {
      isArchived: false, // Only show active books
      OR: [
        { title: { contains: query } },
        { author: { contains: query } },
        { isbn: { contains: query } },
        { category: { contains: query } },
        { ddcClassification: { contains: query } },
        { callNumber: { contains: query } },
      ]
    }

    // Add category filter
    if (category && category !== 'all') {
      whereClause.category = category
    }

    // Add availability filter
    if (availability !== 'all') {
      if (availability === 'available') {
        whereClause.availableCopies = { gt: 0 }
      } else if (availability === 'unavailable') {
        whereClause.availableCopies = 0
      }
    }

    // Add enhanced filters
    if (shelfLocationPrefix && shelfLocationPrefix !== 'all') {
      whereClause.shelfLocationPrefix = shelfLocationPrefix
    }

    if (courseProgram && courseProgram !== 'all') {
      whereClause.courseProgram = courseProgram
    }

    // Add borrowable filter - allow override via parameter
    if (borrowable !== '') {
      if (borrowable === 'true' || borrowable === '1') {
        whereClause.isBorrowable = true
      } else if (borrowable === 'false' || borrowable === '0') {
        whereClause.isBorrowable = false
      }
    }
    // Note: Removed default isBorrowable filter to avoid issues with books that might not have this field

    console.log('Mobile Book Search API: Where clause:', JSON.stringify(whereClause, null, 2))

    // Calculate pagination
    const skip = (page - 1) * limit

    // Get total count for pagination
    const totalBooks = await prisma.book.count({ where: whereClause })

    // Get books with copy information
    const books = await prisma.book.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        isbn: true,
        year: true,
        totalCopies: true,
        availableCopies: true,
        // Enhanced fields for mobile app
        shelfLocationPrefix: true,
        courseProgram: true,
        isBorrowable: true,
        callNumber: true,
        ddcClassification: true,
        shelfLocation: true,
        // coverImage field doesn't exist in current schema
        bookcopy: {
          where: {
            status: { not: 'LOST' } // Exclude lost copies
          },
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
            location: true
          }
        }
      },
      orderBy: [
        { availableCopies: 'desc' }, // Show available books first
        { title: 'asc' }
      ],
      skip,
      take: limit
    })

    console.log('Mobile Book Search API: Found books:', books.length)

    // Transform books to mobile API format
    const transformBook = (book: any) => {
      return {
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        subject: book.category, // Mobile app expects 'subject' field
        isbn: book.isbn,
        year: book.year,
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        // Enhanced fields for mobile app
        shelfLocationPrefix: book.shelfLocationPrefix || 'Fi',
        courseProgram: book.courseProgram || null,
        isBorrowable: book.isBorrowable !== false,
        callNumber: book.callNumber || '',
        ddc: book.ddcClassification || '',
        shelfLocation: book.shelfLocation || '',
        coverImage: '', // coverImage field not available in current schema
        // Don't include individual copy details in search results - only aggregated counts
      }
    }

    const transformedBooks = books.map(transformBook)

    return NextResponse.json({
      success: true,
      data: transformedBooks,
      pagination: {
        page,
        limit,
        total: totalBooks,
        totalPages: Math.ceil(totalBooks / limit)
      },
      searchInfo: {
        query,
        resultsFound: totalBooks
      }
    })

  } catch (error) {
    console.error('Mobile Book Search API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
