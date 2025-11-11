import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { randomUUID } from 'crypto'
// Removed error handler import to fix build issue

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
    
    // Validate sortBy field to prevent SQL injection and invalid field errors
    const allowedSortFields = ['id', 'title', 'author', 'publisher', 'year', 'category', 'dateAdded', 'totalCopies', 'availableCopies', 'ddcClassification', 'callNumber']
    const validSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'dateAdded'
    const validSortOrder = sortOrder === 'asc' || sortOrder === 'desc' ? sortOrder : 'desc'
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
        { title: { contains: search } },
        { author: { contains: search } },
        { id: { contains: search } }, // Search by ID (which is now ISBN for regular books)
        { isbn: { contains: search } },
        { callNumber: { contains: search } },
        { category: { contains: search } },
        { specialBookType: { contains: search } },
      ]
    }

    // Add special books filter
    const specialBooksFilter = searchParams.get('specialBooks');
    if (specialBooksFilter === 'only') {
      whereClause.isSpecialBook = true;
    } else if (specialBooksFilter === 'exclude') {
      whereClause.isSpecialBook = false;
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
      whereClause.category = { contains: subject }
    }

    // Add DDC filter
    if (ddc && ddc !== 'all') {
      whereClause.ddcClassification = { contains: ddc }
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
            lastUpdated: true,
            _count: {
              select: {
                borrowtransaction: true, // Count ALL borrow transactions (including returned ones) for accurate statistics
              }
            }
          }
        }
      },
      orderBy: { [validSortBy]: validSortOrder },
      skip,
      take: limit
    })

    console.log('Books API: Found books:', booksWithCounts.length)

    // Transform books to include accurate availability data
    const transformedBooks = booksWithCounts.map(book => {
      console.log(`Processing book ${book.id}: bookcopy length = ${book.bookcopy?.length || 0}`)
      const totalCopies = book.bookcopy?.length || 0
      const availableCopies = book.bookcopy?.filter(copy => copy.status === 'AVAILABLE').length || 0
      const borrowedCopies = book.bookcopy?.filter(copy => copy.status === 'BORROWED').length || 0
      const reservedCopies = book.bookcopy?.filter(copy => copy.status === 'RESERVED').length || 0
      const damagedCopies = book.bookcopy?.filter(copy => copy.status === 'DAMAGED').length || 0
      const borrowCount = book.bookcopy?.reduce((sum, copy) => sum + (copy._count?.borrowtransaction || 0), 0) || 0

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
        // Include copies data for frontend display
        copies: book.bookcopy?.map(copy => ({
          id: copy.id,
          copyNumber: copy.copyNumber,
          condition: copy.condition,
          status: copy.status,
          location: copy.location,
          dateAcquired: copy.dateAcquired,
          lastUpdated: copy.lastUpdated
        })) || []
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
        isSpecialBook: (book as any).isSpecialBook,
        specialBookType: (book as any).specialBookType,
        publicationYear: parseInt(book.year) || 2024,
        publisher: book.publisher,
        description: book.subtitle || '',
        coverImage: (() => {
          try {
            const imagesField = (book as any).images;
            if (imagesField) {
              if (typeof imagesField === 'string' && imagesField.trim() !== '') {
                const images = JSON.parse(imagesField);
                return Array.isArray(images) && images.length > 0 ? images[0] : '';
              } else if (Array.isArray(imagesField) && imagesField.length > 0) {
                return imagesField[0];
              }
            }
            return '';
          } catch (error) {
            console.error('Error parsing coverImage for book', book.id, error);
            return '';
          }
        })(), // First image for mobile compatibility
        images: (() => {
          try {
            const imagesField = (book as any).images;
            if (imagesField) {
              if (typeof imagesField === 'string' && imagesField.trim() !== '') {
                const images = JSON.parse(imagesField);
                return Array.isArray(images) ? images : [];
              } else if (Array.isArray(imagesField)) {
                return imagesField;
              }
            }
            return [];
          } catch (error) {
            console.error('Error parsing images for book', book.id, error);
            return [];
          }
        })(), // All images array
        createdAt: book.dateAdded,
        updatedAt: book.dateAdded
      }));
    } else {
      // Web format - full data structure with copies
      responseBooks = filteredBooks.map(book => {
        // Parse images from JSON string - handle null, empty string, or already parsed arrays
        let images: string[] = [];
        try {
          const imagesField = (book as any).images;
          if (imagesField) {
            if (typeof imagesField === 'string') {
              // It's a JSON string, parse it
              if (imagesField.trim() !== '') {
                const parsed = JSON.parse(imagesField);
                images = Array.isArray(parsed) ? parsed : [];
              }
            } else if (Array.isArray(imagesField)) {
              // Already an array (shouldn't happen but handle it)
              images = imagesField;
            }
          }
        } catch (error) {
          console.error('Error parsing images for book', book.id, error);
          images = [];
        }
        
        return {
          ...book,
          images, // Parsed images array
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
        };
      });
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
    console.error('Books API Error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch books. Please try again later.'
    const errorStack = error instanceof Error ? error.stack : String(error)
    console.error('Books API Error Details:', errorStack)
    
    return NextResponse.json(
      { 
        success: false, 
        error: errorMessage,
        details: process.env.NODE_ENV === 'development' ? errorStack : undefined
      }, 
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    
    console.log('Books API: Received data:', data)
    
    // Basic guard rails
    if (!data.title || !data.author || !data.publisher) {
      return NextResponse.json(
        { error: 'Missing required fields: title, author, publisher' },
        { status: 400 }
      )
    }

    // Determine book ID and special book status
    let id: string;
    let isSpecialBook = false;
    let specialBookType: string | null = null;

    if (data.isbn && data.isbn.trim() !== '') {
      // Book has ISBN - use ISBN as ID
      id = String(data.isbn).trim();
      isSpecialBook = false;
      
      // Check if ISBN already exists
      const existingBook = await prisma.book.findUnique({
        where: { id: id },
      });

      if (existingBook) {
        return NextResponse.json(
          { error: 'A book with this ISBN already exists. Please use a different ISBN.' },
          { status: 409 }
        );
      }
    } else {
      // Book has no ISBN - create special book ID
      id = `SPECIAL-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      isSpecialBook = true;
      specialBookType = data.specialBookType || 'General';
      
      if (!data.specialBookType) {
        return NextResponse.json(
          { error: 'Special book type is required when ISBN is not provided' },
          { status: 400 }
        );
      }
    }

    // Get number of copies to create
    const numberOfCopies = Number.isFinite(Number(data.copies)) ? Number(data.copies) : 1

    // Map form fields to database fields
    const bookData: any = {
      id,
      isbn: data.isbn ? String(data.isbn).trim() : null,
      isSpecialBook,
      specialBookType,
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
      images: Array.isArray(data.images) && data.images.length > 0 ? JSON.stringify(data.images) : null, // Store as JSON string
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

      // Generate sequential copy IDs
      const lastCopy = await prisma.bookcopy.findFirst({
        orderBy: { id: 'desc' },
        select: { id: true }
      });
      
      let nextCopyNumber = 1;
      if (lastCopy && lastCopy.id.startsWith('cp')) {
        // Extract number from existing ID (e.g., "cp014" -> 14)
        const lastNumber = parseInt(lastCopy.id.replace('cp', ''));
        nextCopyNumber = lastNumber + 1;
      }

      const copiesToCreate = Array.from({ length: numberOfCopies }, (_, index) => ({
        id: `cp${String(nextCopyNumber + index).padStart(3, '0')}`,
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
    console.error('Books API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create book. Please try again later.' 
      }, 
      { status: 500 }
    )
  }
}