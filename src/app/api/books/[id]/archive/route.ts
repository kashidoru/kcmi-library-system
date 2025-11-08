import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const data = await request.json()
    const { reason } = data

    // First, check if the book has any copies
    const bookWithCopies = await prisma.book.findUnique({
      where: { id },
      include: {
        bookcopy: {
          where: {
            status: {
              notIn: ['LOST', 'DAMAGED'] // Only count active copies
            }
          }
        }
      }
    })

    if (!bookWithCopies) {
      return NextResponse.json(
        { error: 'Book not found' }, 
        { status: 404 }
      )
    }

    // Archive the book by setting isArchived to true and adding deletion info
    const archivedBook = await prisma.book.update({
      where: { id },
      data: {
        isArchived: true,
        deletionDate: new Date(),
        deletionReason: reason || 'Archived by librarian',
      },
    })

    // Archive all associated book copies with the same reason as the book
    const archiveReason = reason || 'Archived by librarian'
    if (bookWithCopies.bookcopy.length > 0) {
      await prisma.bookcopy.updateMany({
        where: {
          bookId: id,
          status: {
            notIn: ['LOST', 'DAMAGED'] // Only archive active copies
          }
        },
        data: {
          status: 'LOST', // Using LOST status to mark as archived
          archiveReason: archiveReason, // Use the same reason as the book
          archiveDate: new Date(),
          lastUpdated: new Date()
        }
      })
    }

    return NextResponse.json({
      ...archivedBook,
      archivedCopiesCount: bookWithCopies.bookcopy.length
    })
  } catch (error) {
    console.error('Failed to archive book:', error)
    return NextResponse.json(
      { error: 'Failed to archive book' }, 
      { status: 500 }
    )
  }
}
