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

    if (!reason) {
      return NextResponse.json(
        { error: 'Archive reason is required' },
        { status: 400 }
      )
    }

    // Check if the copy is currently borrowed
    const copy = await prisma.bookcopy.findUnique({
      where: { id },
      include: {
        borrowtransaction: {
          where: {
            returnDate: null // Only active borrows
          }
        }
      }
    })

    if (!copy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    // Prevent archiving if the copy is currently borrowed
    if (copy.borrowtransaction.length > 0) {
      return NextResponse.json(
        { error: 'Cannot archive a book copy that is currently borrowed. Please return it first.' },
        { status: 400 }
      )
    }

    // Archive the copy by setting status to LOST (which effectively archives it)
    const archivedCopy = await prisma.bookcopy.update({
      where: { id },
      data: {
        status: 'LOST',
        lastUpdated: new Date(),
        archiveReason: reason, // Store the actual reason provided
        archiveDate: new Date(),
      },
    })

    // Update book counts
    const book = await prisma.book.findUnique({
      where: { id: archivedCopy.bookId },
      include: { bookcopy: true },
    })

    if (book) {
      const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
      
      await prisma.book.update({
        where: { id: archivedCopy.bookId },
        data: {
          totalCopies: book.bookcopy.length,
          availableCopies: availableCopies,
        },
      })
    }

    return NextResponse.json(archivedCopy)
  } catch (error) {
    console.error('Failed to archive book copy:', error)
    return NextResponse.json(
      { error: 'Failed to archive book copy' }, 
      { status: 500 }
    )
  }
}
