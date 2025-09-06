import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { randomUUID } from 'crypto'

// No more mock data - using real database only

export async function GET(request: Request) {
  try {
    console.log('Books API: Starting request...')
    
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || 'all'
    const condition = searchParams.get('condition') || 'all'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const filterBy = searchParams.get('filterBy') || 'all'
    const availability = searchParams.get('availability') || 'all'
    const sortBy = searchParams.get('sortBy') || 'dateAdded'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const format = searchParams.get('format') || 'web' // 'web' or 'mobile'
    const includeBorrowCount = searchParams.get('includeBorrowCount') === 'true'
    const shelfLocation = searchParams.get('shelfLocation') || ''
    const courseProgram = searchParams.get('courseProgram') || ''
    const subject = searchParams.get('subject') || ''
    const ddc = searchParams.get('ddc') || ''

    console.log('Books API: Search params:', { search, status, condition, page, limit, filterBy, availability, sortBy, sortOrder, includeBorrowCount })

    const whereClause: any = {
      isArchived: false, // Only show active (non-archived) books
    }

    // Add search functionality
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search, mode: 'insensitive' } },
        { callNumber: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ]
    }

    // Add availability filter
    if (availability !== 'all') {
      if (availability === 'available') {
        whereClause.availableCopies = { gt: 0 }
      } else if (availability === 'unavailable') {
        whereClause.availableCopies = 0
      } else if (availability === 'borrowed') {
        // For borrowed books, we want books where all copies are borrowed
        whereClause.availableCopies = 0
        whereClause.totalCopies = { gt: 0 }
      }
    }

    // Add shelf location filter
    if (shelfLocation && shelfLocation !== 'all') {
      whereClause.shelfLocationPrefix = shelfLocation
    }

    // Add course program filter
    if (courseProgram && courseProgram !== 'all') {
      whereClause.courseProgram = courseProgram
    }

    // Add subject filter
    if (subject && subject !== 'all') {
      whereClause.category = { contains: subject, mode: 'insensitive' }
    }

    // Add DDC filter
    if (ddc && ddc !== 'all') {
      whereClause.ddcClassification = { contains: ddc, mode: 'insensitive' }
    }

    // Add status filter if not 'all'
    if (status !== 'all') {
      whereClause.availabilityStatus = status.toUpperCase()
    }

    console.log('Books API: Where clause:', JSON.stringify(whereClause, null, 2))

    // Calculate pagination
    const skip = (page - 1) * limit

    // Get total count for pagination
    const totalBooks = await prisma.book.count({ where: whereClause })

    // Use aggregation query to avoid duplicates and get copy counts
    const booksWithCounts = await prisma.book.findMany({
      where: whereClause,
      select: {
        id: true,
        isbn: true,
        title: true,
        subtitle: true,
        author: true,
        publisher: true,
        year: true,
        edition: true,
        category: true,
        ddcClassification: true,
        callNumber: true,
        shelfLocation: true,
        shelfLocationPrefix: true,
        courseProgram: true,
        isBorrowable: true,
        pages: true,
        condition: true,
        availabilityStatus: true,
        qrCode: true,
        totalCopies: true,
        availableCopies: true,
        isArchived: true,
        dateAdded: true,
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
            lastUpdated: true,
            _count: {
              select: {
                borrowtransaction: true,
              }
            }
          }
        }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    console.log('Books API: Found books:', booksWithCounts.length)

    // Transform books to include accurate availability data
    const transformedBooks = booksWithCounts.map(book => {
      const totalCopies = book.bookcopy.length
      const availableCopies = book.bookcopy.filter(copy => copy.status === 'AVAILABLE').length
      const borrowedCopies = book.bookcopy.filter(copy => copy.status === 'BORROWED').length
      const reservedCopies = book.bookcopy.filter(copy => copy.status === 'RESERVED').length
      const damagedCopies = book.bookcopy.filter(copy => copy.status === 'DAMAGED').length
      const borrowCount = book.bookcopy.reduce((sum, copy) => sum + (copy._count?.borrowtransaction || 0), 0)

      // Determine overall availability status
      let availabilityStatus = 'AVAILABLE'
      if (availableCopies === 0 && borrowedCopies > 0) {
        availabilityStatus = 'BORROWED'
      } else if (availableCopies === 0 && reservedCopies > 0) {
        availabilityStatus = 'RESERVED'
      } else if (availableCopies === 0 && damagedCopies > 0) {
        availabilityStatus = 'DAMAGED'
      } else if (totalCopies === 0) {
        availabilityStatus = 'LOST'
      }

      return {
        ...book,
        totalCopies,
        availableCopies,
        borrowedCopies,
        availabilityStatus,
        borrowCount,
        // Remove the bookcopy field to avoid confusion
        bookcopy: undefined
      }
    })

    // Filter out books with 0 borrow count if includeBorrowCount is true (for most borrowed report)
    let filteredBooks = transformedBooks
    if (includeBorrowCount) {
      filteredBooks = transformedBooks.filter(book => book.borrowCount > 0)
      // Sort by borrow count in descending order for most borrowed report
      filteredBooks.sort((a, b) => b.borrowCount - a.borrowCount)
    }

    // Transform books based on requested format
    let responseBooks;
    
    if (format === 'mobile') {
      // Mobile format - simplified data structure
      responseBooks = filteredBooks.map(book => ({
        id: book.id,
        title: book.title,
        author: book.author,
        subject: book.category || 'Uncategorized',
        ddc: book.ddcClassification || '000.0',
        location: book.shelfLocation || 'UNKNOWN',
        availability: book.availabilityStatus?.toLowerCase() || 'available',
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        borrowedCopies: book.borrowedCopies,
        isbn: book.isbn,
        publicationYear: parseInt(book.year) || 2024,
        publisher: book.publisher,
        description: book.subtitle || '',
        coverImage: '', // TODO: Add cover image support
        createdAt: book.dateAdded,
        updatedAt: book.dateAdded
      }));
    } else {
      // Web format - full data structure with copies
      responseBooks = filteredBooks.map(book => ({
        ...book,
        copies: (booksWithCounts.find(b => b.id === book.id)?.bookcopy as any) || [],
        // Ensure all required fields are present
        category: book.category || 'Uncategorized',
        edition: book.edition || '1st Edition',
        pages: book.pages || 0,
        ddcClassification: book.ddcClassification || '000.0',
        callNumber: book.callNumber || 'UNKNOWN',
        shelfLocation: book.shelfLocation || 'UNKNOWN',
        condition: book.condition || 'GOOD',
        availabilityStatus: book.availabilityStatus || 'AVAILABLE'
      }));
    }

    // Calculate pagination info
    const actualTotalBooks = includeBorrowCount ? filteredBooks.length : totalBooks
    const totalPages = Math.ceil(actualTotalBooks / limit)
    const hasNext = page < totalPages
    const hasPrev = page > 1

    const response = {
      success: true,
      data: {
        books: responseBooks,
        pagination: {
          currentPage: page,
          totalPages,
          totalBooks: actualTotalBooks,
          hasNext,
          hasPrev
        }
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Books API: Failed to fetch books:', error)
    console.error('Books API: Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : 'Unknown'
    })
    return NextResponse.json(
      { error: 'Failed to fetch books', details: error instanceof Error ? error.message : 'Unknown error' }, 
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    
    console.log('Books API: Received data:', data)
    
    // Basic guard rails
    if (!data.isbn || !data.title || !data.author || !data.publisher) {
      return NextResponse.json(
        { error: 'Missing required fields: isbn, title, author, publisher' },
        { status: 400 }
      )
    }

    // Check if ISBN already exists
    const existingBook = await prisma.book.findUnique({
      where: { isbn: String(data.isbn) },
    })

    if (existingBook) {
      return NextResponse.json(
        { error: 'A book with this ISBN already exists. Please use a different ISBN.' },
        { status: 409 }
      )
    }

    // Generate ID if not provided
    const id = data.id || `bk_${Date.now()}_${Math.random().toString(36).slice(2,8)}`

    // Get number of copies to create
    const numberOfCopies = Number.isFinite(Number(data.copies)) ? Number(data.copies) : 1

    // Map form fields to database fields
    const bookData = {
      id,
      isbn: String(data.isbn),
      title: String(data.title),
      subtitle: data.subtitle || null,
      author: String(data.author),
      publisher: String(data.publisher),
      year: String(data.year || '2024'),
      edition: String(data.edition || '1'),
      category: String(data.category || 'General'),
      ddcClassification: String(data.ddc || '000'),
      callNumber: String(data.callNumber || `CN-${Math.random().toString(36).slice(2,6)}`),
      // Use explicit shelfLocation (spec) if provided, fallback to legacy 'location'
      shelfLocation: String((data as any).shelfLocation || data.location || ''),
      shelfLocationPrefix: String(data.shelfLocationPrefix || 'Fi'),
      courseProgram: data.courseProgram || null,
      isBorrowable: Boolean(data.isBorrowable !== false), // Default to true
      pages: Number.isFinite(Number(data.pages)) ? Number(data.pages) : 1,
      condition: (data.condition || 'GOOD') as any,
      availabilityStatus: (data.availabilityStatus || 'AVAILABLE') as any,
      qrCode: `QR-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
      totalCopies: numberOfCopies,
      availableCopies: numberOfCopies,
      isArchived: false,
    }

    console.log('Books API: Creating book with data:', bookData)

    // Create book with copies in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create the book
      const createdBook = await tx.book.create({
        data: bookData,
      })

      console.log('Books API: Book created successfully:', createdBook.id)

      // Create the copies
      // Compose copy location from base prefix + optional specification
      const composedCopyLocation = `${bookData.shelfLocationPrefix}${bookData.shelfLocation ? ' ' + bookData.shelfLocation : ''}`

      const copiesToCreate = Array.from({ length: numberOfCopies }, (_, index) => ({
        id: `cp_${Date.now()}_${index}_${Math.random().toString(36).slice(2,6)}`,
        bookId: createdBook.id,
        copyNumber: index + 1,
        condition: (data.condition || 'GOOD') as any,
        status: 'AVAILABLE' as any,
        location: composedCopyLocation,
        dateAcquired: new Date(),
        lastUpdated: new Date(),
      }))

      console.log('Books API: Creating copies:', copiesToCreate.length)

      // Create all copies
      const createdCopies = await Promise.all(
        copiesToCreate.map(copyData => 
          tx.bookcopy.create({
            data: copyData,
          })
        )
      )

      console.log('Books API: Copies created successfully:', createdCopies.length)

      return { book: createdBook, copies: createdCopies }
    })

    return NextResponse.json(result.book, { status: 201 })
  } catch (error) {
    console.error('Books API: Failed to create book:', error)
    
    // Handle specific Prisma errors
    if (error instanceof Error && error.message.includes('Unique constraint failed')) {
      if (error.message.includes('Book_isbn_key')) {
        return NextResponse.json(
          { error: 'A book with this ISBN already exists. Please use a different ISBN.' }, 
          { status: 409 }
        )
      }
      if (error.message.includes('Book_qrCode_key')) {
        return NextResponse.json(
          { error: 'QR code already exists. Please try again.' }, 
          { status: 409 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to create book', details: error instanceof Error ? error.message : 'Unknown error' }, 
      { status: 500 }
    )
  }
}