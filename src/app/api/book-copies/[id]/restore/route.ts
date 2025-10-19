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

    // Use transaction to restore copy and create condition change record
    const result = await prisma.$transaction(async (tx) => {
      // Restore the copy by setting status to AVAILABLE with new condition
      const restoredCopy = await tx.bookcopy.update({
        where: { id },
        data: {
          status: 'AVAILABLE',
          condition: recoveryCondition,
          lastUpdated: new Date(),
        },
      })

      // Create condition change record
      await tx.conditionchange.create({
        data: {
          id: `cc_${Date.now()}_${id}`,
          bookCopyId: id,
          previousCondition: copy.condition,
          newCondition: recoveryCondition,
          changeReason: 'RECOVERY',
          changeNotes: recoveryNotes,
          changedBy: 'SYSTEM', // Could be enhanced to use actual user ID
          changeDate: new Date(),
        },
      })

      // Update book counts
      const book = await tx.book.findUnique({
        where: { id: restoredCopy.bookId },
        include: { bookcopy: true },
      })

      if (book) {
        const availableCopies = book.bookcopy.filter(c => c.status === 'AVAILABLE').length
        
        await tx.book.update({
          where: { id: restoredCopy.bookId },
          data: {
            totalCopies: book.bookcopy.length,
            availableCopies: availableCopies,
          },
        })
      }

      return restoredCopy
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Failed to restore book copy:', error)
    return NextResponse.json(
      { error: 'Failed to restore book copy' }, 
      { status: 500 }
    )
  }
}
