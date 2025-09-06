import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { 
  createUserError, 
  createSuccessResponse, 
  handleMobileError,
  ErrorCodes
} from '@/src/app/api/_utils/error-handler'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'available'

    console.log('Book Copies API: Fetching copies for book:', bookId, 'status:', status)

    // Validate book exists
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true
      }
    })

    if (!book) {
      const errorResponse = createUserError(ErrorCodes.BOOK_NOT_FOUND)
      return NextResponse.json(errorResponse, { status: 404 })
    }

    // Build where clause for copies
    const whereClause: any = {
      bookId: bookId
    }

    // Filter by status if specified
    if (status !== 'all') {
      whereClause.status = status.toUpperCase()
    }

    // Get book copies
    const copies = await prisma.bookcopy.findMany({
      where: whereClause,
      select: {
        id: true,
        bookId: true,
        copyNumber: true,
        status: true,
        location: true,
        shelfLocation: true,
        condition: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: [
        { status: 'asc' }, // Available copies first
        { copyNumber: 'asc' }
      ]
    })

    console.log('Book Copies API: Found copies:', copies.length)

    // Transform to mobile API format
    const transformCopy = (copy: any) => ({
      id: copy.id,
      bookId: copy.bookId,
      copyNumber: copy.copyNumber,
      status: copy.status.toLowerCase(),
      location: copy.location || 'Library',
      shelfLocation: copy.shelfLocation || 'Not specified',
      condition: copy.condition || 'UNKNOWN',
      createdAt: copy.createdAt,
      updatedAt: copy.updatedAt
    })

    const successResponse = createSuccessResponse({
      book: {
        id: book.id,
        title: book.title,
        author: book.author,
        isbn: book.isbn
      },
      copies: copies.map(transformCopy),
      totalCopies: copies.length,
      availableCopies: copies.filter(c => c.status === 'AVAILABLE').length
    })

    return NextResponse.json(successResponse)

  } catch (error) {
    const errorResponse = handleMobileError(error, 'Book Copies Fetch')
    return NextResponse.json(errorResponse, { status: 500 })
  }
}