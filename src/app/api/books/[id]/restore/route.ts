import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // Restore the book by setting isArchived to false and clearing deletion info
    const restoredBook = await prisma.book.update({
      where: { id },
      data: {
        isArchived: false,
        deletionDate: null,
        deletionReason: null,
      },
    })

    return NextResponse.json(restoredBook)
  } catch (error) {
    console.error('Failed to restore book:', error)
    return NextResponse.json(
      { error: 'Failed to restore book' }, 
      { status: 500 }
    )
  }
}
