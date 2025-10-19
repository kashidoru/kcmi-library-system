import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { recoveryNotes, recoveryCondition } = body

    // Validate required fields
    if (!recoveryNotes || !recoveryCondition) {
      return NextResponse.json(
        { error: 'Recovery notes and condition are required' },
        { status: 400 }
      )
    }

    // Use transaction to restore book and update copies with condition
    const result = await prisma.$transaction(async (tx) => {
      // Restore the book
      const restoredBook = await tx.book.update({
        where: { id },
        data: {
          isArchived: false,
          deletionDate: null,
          deletionReason: null,
        },
      })

      // Update all book copies to AVAILABLE with the new condition
      await tx.bookcopy.updateMany({
        where: { bookId: id },
        data: {
          status: 'AVAILABLE',
          condition: recoveryCondition,
        },
      })

      // Create condition change records for all copies
      const bookCopies = await tx.bookcopy.findMany({
        where: { bookId: id },
      })

      for (const copy of bookCopies) {
        await tx.conditionchange.create({
          data: {
            id: `cc_${Date.now()}_${copy.id}`,
            bookCopyId: copy.id,
            previousCondition: copy.condition,
            newCondition: recoveryCondition,
            changeReason: 'RECOVERY',
            changeNotes: recoveryNotes,
            changedBy: 'SYSTEM', // Could be enhanced to use actual user ID
            changeDate: new Date(),
          },
        })
      }

      return restoredBook
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Failed to restore book:', error)
    return NextResponse.json(
      { error: 'Failed to restore book' }, 
      { status: 500 }
    )
  }
}
