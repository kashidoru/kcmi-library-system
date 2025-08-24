import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const availability = searchParams.get('availability') || 'all'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    console.log('Mobile Books API: Search params:', { search, category, availability, page, limit })

    const whereClause: any = {
      isArchived: false, // Only show active books
    }

    // Add search functionality
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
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

    console.log('Mobile Books API: Where clause:', JSON.stringify(whereClause, null, 2))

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
      orderBy: { title: 'asc' },
      skip,
      take: limit
    })

    console.log('Mobile Books API: Found books:', books.length)

    // Transform books to mobile API format
    const transformBook = (book: any) => {
      return {
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        isbn: book.isbn,
        year: book.year,
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        coverImage: '', // coverImage field not available in current schema
        // Don't include individual copy details in catalog view - only aggregated counts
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
      }
    })

  } catch (error) {
    console.error('Mobile Books API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
