import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // Ensure book exists and is archived
    const book = await prisma.book.findUnique({ where: { id } })
    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }
    if (!book.isArchived) {
      return NextResponse.json(
        { error: 'Only archived books can be permanently deleted' },
        { status: 400 }
      )
    }

    // Do not allow permanent delete if any borrow transactions remain active/overdue
    const activeBorrows = await prisma.borrowtransaction.count({
      where: { bookId: id, status: { in: ['ACTIVE', 'OVERDUE'] } },
    })
    if (activeBorrows > 0) {
      return NextResponse.json(
        { error: 'Cannot permanently delete a book that has active or overdue borrows' },
        { status: 400 }
      )
    }

    // Delete all copies first
    await prisma.bookcopy.deleteMany({
      where: { bookId: id },
    })

    // Permanently delete the archived book
    await prisma.book.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to permanently delete book:', error)
    return NextResponse.json(
      { error: 'Failed to permanently delete book' }, 
      { status: 500 }
    )
  }
}
