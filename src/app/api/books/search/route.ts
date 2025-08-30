import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q') || ''
    const filters = searchParams.get('filters') || '{}'
    const sortBy = searchParams.get('sortBy') || 'title'
    const sortOrder = searchParams.get('sortOrder') || 'asc'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')

    console.log('Book Search API: Query:', q, 'Filters:', filters, 'Sort:', sortBy, sortOrder)

    // Parse filters
    let parsedFilters: any = {}
    try {
      parsedFilters = JSON.parse(filters)
    } catch (e) {
      console.warn('Invalid filters JSON:', filters)
    }

    // Build where clause - only use fields that definitely exist
    const whereClause: any = {
      isArchived: false
    }

    // Add search query
    if (q) {
      whereClause.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { author: { contains: q, mode: 'insensitive' } },
        { isbn: { contains: q, mode: 'insensitive' } },
        { callNumber: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
        { publisher: { contains: q, mode: 'insensitive' } }
      ]
    }

    // Add filters - only use fields that definitely exist
    if (parsedFilters.title) {
      whereClause.title = { contains: parsedFilters.title, mode: 'insensitive' }
    }

    if (parsedFilters.author) {
      whereClause.author = { contains: parsedFilters.author, mode: 'insensitive' }
    }

    if (parsedFilters.category) {
      whereClause.category = { contains: parsedFilters.category, mode: 'insensitive' }
    }

    if (parsedFilters.publisher) {
      whereClause.publisher = { contains: parsedFilters.publisher, mode: 'insensitive' }
    }

    if (parsedFilters.year) {
      whereClause.year = parsedFilters.year
    }

    if (parsedFilters.availability) {
      if (parsedFilters.availability === 'available') {
        whereClause.availableCopies = { gt: 0 }
      } else if (parsedFilters.availability === 'unavailable') {
        whereClause.availableCopies = 0
      }
    }

    if (parsedFilters.ddc) {
      whereClause.ddcClassification = { contains: parsedFilters.ddc, mode: 'insensitive' }
    }

    // Skip new field filters until database is migrated
    // These will be re-enabled after running the migration script
    if (parsedFilters.shelfLocation || parsedFilters.courseProgram || parsedFilters.borrowable) {
      console.log('New field filters requested but skipping until database migration:', {
        shelfLocation: parsedFilters.shelfLocation,
        courseProgram: parsedFilters.courseProgram,
        borrowable: parsedFilters.borrowable
      })
    }

    // Calculate pagination
    const skip = (page - 1) * limit

    // Get total count
    const totalBooks = await prisma.book.count({ where: whereClause })

    // Validate sortBy field - only allow sorting by fields that exist in select
    const allowedSortFields = ['title', 'author', 'category', 'publisher', 'year', 'dateAdded', 'availableCopies', 'totalCopies']
    const validSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'title'
    const validSortOrder = ['asc', 'desc'].includes(sortOrder) ? sortOrder : 'asc'

    console.log('Book Search API: Using sort field:', validSortBy, 'order:', validSortOrder)

    // Get books with pagination - simplified select without bookcopy relation
    const books = await prisma.book.findMany({
      where: whereClause,
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        ddcClassification: true,
        callNumber: true,
        shelfLocation: true,
        isbn: true,
        year: true,
        publisher: true,
        subtitle: true,
        dateAdded: true,
        availableCopies: true,
        totalCopies: true
      },
      orderBy: { [validSortBy]: validSortOrder },
      skip,
      take: limit
    })

    console.log('Book Search API: Found books:', books.length)

    // Transform to mobile API format using existing fields
    const mobileBooks = books.map(book => {
      return {
        id: book.id,
        title: book.title,
        author: book.author,
        subject: book.category,
        ddc: book.ddcClassification,
        location: book.shelfLocation,
        availability: book.availableCopies > 0 ? 'available' : 'unavailable',
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        isbn: book.isbn,
        publicationYear: parseInt(book.year) || 2024,
        publisher: book.publisher,
        description: book.subtitle || '',
        coverImage: '', // TODO: Add cover image support
        createdAt: book.dateAdded,
        updatedAt: book.dateAdded,
        // Add new fields with defaults until database is migrated
        shelfLocationPrefix: 'Fi', // Default value
        courseProgram: null, // Default value
        isBorrowable: true // Default value
      }
    })

    // Calculate pagination info
    const totalPages = Math.ceil(totalBooks / limit)
    const hasNext = page < totalPages
    const hasPrev = page > 1

    const response = {
      success: true,
      data: {
        books: mobileBooks,
        pagination: {
          currentPage: page,
          totalPages,
          totalBooks,
          hasNext,
          hasPrev
        },
        search: {
          query: q,
          filters: parsedFilters,
          sortBy: validSortBy,
          sortOrder: validSortOrder
        }
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Book Search API: Error:', error)
    
    // Return a more detailed error response
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to search books',
          details: error instanceof Error ? error.message : 'Unknown error'
        } 
      },
      { status: 500 }
    )
  }
}
