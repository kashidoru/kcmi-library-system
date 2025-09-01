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

    if (parsedFilters.category && parsedFilters.category !== 'all') {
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
      } else if (parsedFilters.availability === 'unavailable' || parsedFilters.availability === 'borrowed') {
        whereClause.availableCopies = 0
      }
    }

    if (parsedFilters.ddc) {
      whereClause.ddcClassification = { contains: parsedFilters.ddc, mode: 'insensitive' }
    }

    if (parsedFilters.shelfLocation && parsedFilters.shelfLocation !== 'all') {
      // TODO: This will work after database migration
      // For now, filter by shelfLocation field as fallback
      whereClause.shelfLocation = { contains: parsedFilters.shelfLocation, mode: 'insensitive' }
    }

    // TODO: These filters will work after database migration
    if (parsedFilters.courseProgram && parsedFilters.courseProgram !== 'all') {
      console.log('Course program filter requested but not yet supported in database')
    }
    if (parsedFilters.borrowable && parsedFilters.borrowable !== 'all') {
      console.log('Borrowable filter requested but not yet supported in database')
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

    // Get books with pagination - select fields used by OPAC/Admin modules
    const books = await prisma.book.findMany({
      where: whereClause,
      select: {
        id: true,
        isbn: true,
        title: true,
        subtitle: true,
        author: true,
        category: true,
        ddcClassification: true,
        callNumber: true,
        shelfLocation: true,
        year: true,
        publisher: true,
        edition: true,
        pages: true,
        condition: true,
        availabilityStatus: true,
        qrCode: true,
        dateAdded: true,
        availableCopies: true,
        totalCopies: true
      },
      orderBy: { [validSortBy]: validSortOrder },
      skip,
      take: limit
    })

    console.log('Book Search API: Found books:', books.length)

    // Transform to OPAC/Admin Book shape using actual fields (with safe defaults for not-yet-migrated ones)
    const opacBooks = books.map(book => ({
      id: book.id,
      isbn: book.isbn,
      title: book.title,
      subtitle: book.subtitle || null,
      author: book.author,
      publisher: book.publisher,
      year: book.year,
      edition: book.edition || '',
      category: book.category,
      ddcClassification: book.ddcClassification,
      callNumber: book.callNumber,
              shelfLocation: book.shelfLocation,
        // TODO: These fields will be available after database migration
        shelfLocationPrefix: 'Fi', // Default until migration
        courseProgram: null, // Default until migration
        isBorrowable: true, // Default until migration
      pages: book.pages,
      condition: book.condition,
      availabilityStatus: book.availabilityStatus,
      qrCode: book.qrCode,
      dateAdded: book.dateAdded,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      copies: [] as any[]
    }))

    // Calculate pagination info
    const totalPages = Math.ceil(totalBooks / limit)
    const hasNext = page < totalPages
    const hasPrev = page > 1

    const response = {
      success: true,
      data: {
        books: opacBooks,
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
