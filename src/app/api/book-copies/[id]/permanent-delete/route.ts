import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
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

    // Only allow permanent deletion of LOST or DAMAGED copies (our archived statuses)
    if (copy.status !== 'LOST' && copy.status !== 'DAMAGED') {
      return NextResponse.json(
        { error: 'Only archived book copies can be permanently deleted' },
        { status: 400 }
      )
    }

    // Check if there are any active borrow transactions for this copy
    const activeBorrows = await prisma.borrowtransaction.count({
      where: { 
        bookCopyId: id, 
        returnDate: null 
      },
    })

    if (activeBorrows > 0) {
      return NextResponse.json(
        { error: 'Cannot permanently delete a book copy that has active borrows' },
        { status: 400 }
      )
    }

    // Permanently delete the book copy
    await prisma.bookcopy.delete({
      where: { id },
    })

    // Update book counts
    const book = await prisma.book.findUnique({
      where: { id: copy.bookId },
      include: { bookcopy: true },
    })

    if (book) {
      const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
      
      await prisma.book.update({
        where: { id: copy.bookId },
        data: {
          totalCopies: book.bookcopy.length,
          availableCopies: availableCopies,
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to permanently delete book copy:', error)
    return NextResponse.json(
      { error: 'Failed to permanently delete book copy' }, 
      { status: 500 }
    )
  }
}
