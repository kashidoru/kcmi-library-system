import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookId } = await params

    console.log('Mobile Book Details API: Fetching book:', bookId)

    // Get book with all copy details
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        bookcopy: {
          where: {
            status: { not: 'LOST' } // Exclude lost copies
          },
          include: {
            borrowtransaction: {
              where: {
                returnDate: null // Only active borrows
              },
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              },
              take: 1,
              orderBy: {
                borrowDate: 'desc'
              }
            }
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

    console.log('Mobile Book Details API: Found book:', book.title)

    // Transform book to mobile API format with copy details
    const transformBook = (book: any) => {
      return {
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        isbn: book.isbn,
        year: book.year,
        publisher: book.publisher,
        edition: book.edition,
        ddcClassification: book.ddcClassification,
        callNumber: book.callNumber,
        shelfLocation: book.shelfLocation,
        pages: book.pages,
        description: book.description || '',
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        coverImage: '', // coverImage field not available in current schema
        copies: book.bookcopy.map((copy: any) => {
          const borrowedBy = copy.borrowtransaction[0]?.user
          const dueDate = copy.borrowtransaction[0]?.dueDate

          return {
            id: copy.id,
            copyNumber: copy.copyNumber,
            status: copy.status.toLowerCase(), // Convert to lowercase for frontend
            location: copy.location,
            condition: copy.condition.toLowerCase(), // Convert to lowercase for frontend
            ...(borrowedBy && {
              borrowedBy: {
                id: borrowedBy.id,
                name: `${borrowedBy.firstName} ${borrowedBy.lastName}`
              }
            }),
            ...(dueDate && { dueDate: dueDate })
          }
        })
      }
    }

    const transformedBook = transformBook(book)

    return NextResponse.json({
      success: true,
      data: transformedBook
    })

  } catch (error) {
    console.error('Mobile Book Details API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
