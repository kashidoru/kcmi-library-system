import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Check if the copy exists and is archived
    const copy = await prisma.bookcopy.findUnique({
      where: { id },
    })

    if (!copy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    // Only allow restoring LOST or DAMAGED copies (our archived statuses)
    if (copy.status !== 'LOST' && copy.status !== 'DAMAGED') {
      return NextResponse.json(
        { error: 'Only archived book copies can be restored' },
        { status: 400 }
      )
    }

    // Restore the copy by setting status to AVAILABLE
    const restoredCopy = await prisma.bookcopy.update({
      where: { id },
      data: {
        status: 'AVAILABLE',
        lastUpdated: new Date(),
      },
    })

    // Update book counts
    const book = await prisma.book.findUnique({
      where: { id: restoredCopy.bookId },
      include: { bookcopy: true },
    })

    if (book) {
      const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
      
      await prisma.book.update({
        where: { id: restoredCopy.bookId },
        data: {
          totalCopies: book.bookcopy.length,
          availableCopies: availableCopies,
        },
      })
    }

    return NextResponse.json(restoredCopy)
  } catch (error) {
    console.error('Failed to restore book copy:', error)
    return NextResponse.json(
      { error: 'Failed to restore book copy' }, 
      { status: 500 }
    )
  }
}
