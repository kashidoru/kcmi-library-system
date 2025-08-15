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

    // Archive the book by setting isArchived to true and adding deletion info
    const archivedBook = await prisma.book.update({
      where: { id },
      data: {
        isArchived: true,
        deletionDate: new Date(),
        deletionReason: reason || 'Archived by librarian',
      },
    })

    return NextResponse.json(archivedBook)
  } catch (error) {
    console.error('Failed to archive book:', error)
    return NextResponse.json(
      { error: 'Failed to archive book' }, 
      { status: 500 }
    )
  }
}
