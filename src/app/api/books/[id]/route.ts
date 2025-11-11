import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookCondition, BookStatus } from '@prisma/client'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const book = await prisma.book.findUnique({
      where: { id: params.id },
      include: {
        bookcopy: {
          include: {
            conditionchange: {
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      },
    })

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' }, 
        { status: 404 }
      )
    }

    // Transform to include condition history at book level
    const allConditionChanges = book.bookcopy.flatMap(copy => 
      copy.conditionchange.map(change => ({
        ...change,
        bookCopyId: copy.id,
        copyNumber: copy.copyNumber
      }))
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    // Calculate correct available copies from actual copy statuses
    const availableCopiesCount = book.bookcopy.filter(copy => copy.status === 'AVAILABLE').length
    const totalCopiesCount = book.bookcopy.length

    // Parse images from JSON string - handle null, empty string, or already parsed arrays
    let images: string[] = [];
    try {
      const imagesField = (book as any).images;
      if (imagesField) {
        if (typeof imagesField === 'string' && imagesField.trim() !== '') {
          // It's a JSON string, parse it
          const parsed = JSON.parse(imagesField);
          images = Array.isArray(parsed) ? parsed : [];
        } else if (Array.isArray(imagesField)) {
          // Already an array (shouldn't happen but handle it)
          images = imagesField;
        }
      }
    } catch (error) {
      console.error('Error parsing images for book', book.id, error);
      images = [];
    }

    const bookWithConditionHistory = {
      ...book,
      images, // Parsed images array
      conditionHistory: allConditionChanges,
      copies: book.bookcopy, // Add copies array for mobile app compatibility
      availableCopies: availableCopiesCount, // Override with correct count
      totalCopies: totalCopiesCount // Override with correct count
    }

    console.log(`Book ${book.id} - Calculated availability: ${availableCopiesCount}/${totalCopiesCount} available, cached was: ${book.availableCopies}`)

    return NextResponse.json(bookWithConditionHistory)
  } catch (error) {
    console.error('Failed to fetch book:', error)
    return NextResponse.json(
      { error: 'Failed to fetch book' }, 
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json()
    
    console.log('API received data:', data)
    console.log('Book ID being updated:', params.id)
    
    const updateData: any = {}
    
    // Only include fields that are provided in the request
    // Note: We exclude system-managed fields like condition, availabilityStatus, qrCode, totalCopies, availableCopies
    if (data.isbn !== undefined) {
      updateData.isbn = data.isbn
    }
    if (data.title !== undefined) {
      updateData.title = data.title
    }
    if (data.subtitle !== undefined) {
      updateData.subtitle = data.subtitle || null
    }
    if (data.author !== undefined) {
      updateData.author = data.author
    }
    if (data.publisher !== undefined) {
      updateData.publisher = data.publisher
    }
    if (data.year !== undefined) {
      updateData.year = data.year || ''
    }
    if (data.edition !== undefined) {
      updateData.edition = data.edition || ''
    }
    if (data.category !== undefined) {
      updateData.category = data.category || ''
    }
    if (data.ddc !== undefined) {
      updateData.ddcClassification = data.ddc || ''
    }
    if (data.callNumber !== undefined) {
      updateData.callNumber = data.callNumber || ''
    }
    if (data.location !== undefined) {
      updateData.shelfLocation = data.location || ''
    }
    if (data.shelfLocationPrefix !== undefined) {
      updateData.shelfLocationPrefix = data.shelfLocationPrefix || 'Fi'
    }
    if (data.courseProgram !== undefined) {
      updateData.courseProgram = data.courseProgram || null
    }
    if (data.isBorrowable !== undefined) {
      updateData.isBorrowable = Boolean(data.isBorrowable)
    }
    if (data.pages !== undefined) {
      updateData.pages = parseInt(data.pages) || 0
    }
    if (data.images !== undefined) {
      updateData.images = Array.isArray(data.images) && data.images.length > 0 ? JSON.stringify(data.images) : null
    }
    
    // Ensure we have at least one field to update
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' }, 
        { status: 400 }
      )
    }
    
    console.log('Update data being sent to database:', updateData)

    const book = await prisma.book.update({
      where: { id: params.id },
      data: updateData,
      include: {
        bookcopy: {
          include: {
            conditionchange: {
              orderBy: {
                date: 'desc'
              }
            }
          }
        }
      },
    })

    // Transform to include condition history at book level
    const allConditionChanges = book.bookcopy.flatMap(copy => 
      copy.conditionchange.map(change => ({
        ...change,
        bookCopyId: copy.id,
        copyNumber: copy.copyNumber
      }))
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const bookWithConditionHistory = {
      ...book,
      conditionHistory: allConditionChanges
    }

    return NextResponse.json(bookWithConditionHistory)
  } catch (error) {
    console.error('Failed to update book:', error)
    
    // Handle specific database errors
    if (error instanceof Error) {
      console.log('Error message:', error.message)
      console.log('Error stack:', error.stack)
      
      // Check for unique constraint violation on ISBN
      if (error.message.includes('Unique constraint') || 
          error.message.includes('Book_isbn_key') ||
          error.message.includes('isbn')) {
        return NextResponse.json(
          { error: 'A book with this ISBN already exists' }, 
          { status: 409 }
        )
      }
      
      // Check for foreign key constraint violations
      if (error.message.includes('Foreign key constraint')) {
        return NextResponse.json(
          { error: 'Invalid book reference' }, 
          { status: 400 }
        )
      }
      
      // Check for null constraint violations
      if (error.message.includes('null constraint') || 
          error.message.includes('NOT NULL')) {
        return NextResponse.json(
          { error: 'Required field cannot be null' }, 
          { status: 400 }
        )
      }
      
      // Check for invalid data type errors
      if (error.message.includes('Invalid value') || 
          error.message.includes('type mismatch')) {
        return NextResponse.json(
          { error: 'Invalid data type provided' }, 
          { status: 400 }
        )
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to update book' }, 
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { reason } = await request.json()

    // Prevent archiving if there are active/overdue borrows for this book
    const activeBorrows = await prisma.borrowtransaction.count({
      where: {
        bookId: params.id,
        status: { in: ['ACTIVE', 'OVERDUE'] },
      },
    })

    if (activeBorrows > 0) {
      return NextResponse.json(
        { error: 'Cannot delete/archive a book that is currently borrowed. Please return all copies first.' },
        { status: 400 }
      )
    }

    // Archive the book instead of deleting it
    const book = await prisma.book.update({
      where: { id: params.id },
      data: {
        isArchived: true,
        deletionReason: reason,
        deletionDate: new Date(),
      },
      include: {
        bookcopy: {
          include: {
            conditionchange: {
              orderBy: {
                date: 'desc',
              },
            },
          },
        },
      },
    })

    // Transform to include condition history at book level
    const allConditionChanges = book.bookcopy
      .flatMap((copy) =>
        copy.conditionchange.map((change) => ({
          ...change,
          bookCopyId: copy.id,
          copyNumber: copy.copyNumber,
        }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    const bookWithConditionHistory = {
      ...book,
      conditionHistory: allConditionChanges,
    }

    return NextResponse.json(bookWithConditionHistory)
  } catch (error) {
    console.error('Failed to archive book:', error)
    return NextResponse.json(
      { error: 'Failed to archive book' }, 
      { status: 500 }
    )
  }
}
