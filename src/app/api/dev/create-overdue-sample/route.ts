import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Dev helper: create a 4-days-overdue active borrow for a target user.
// Usage: POST /api/dev/create-overdue-sample with optional { userId, bookCopyId, daysOverdue }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({} as any))
    const { userId: bodyUserId, bookCopyId: bodyCopyId, daysOverdue } = body || {}

    // 1) Resolve user. Prefer provided userId; else search by name "RRR Sumalpong"
    let user = null as any
    if (bodyUserId) {
      user = await prisma.user.findUnique({ where: { id: bodyUserId } })
    } else {
      user = await prisma.user.findFirst({
        where: {
          AND: [
            { firstName: { contains: 'RRR', mode: 'insensitive' } },
            { lastName: { contains: 'Sumalpong', mode: 'insensitive' } },
          ],
        },
      })
    }

    if (!user) {
      return NextResponse.json({ error: 'Target user not found' }, { status: 404 })
    }

    // 2) Resolve a book copy. Prefer provided; else pick any AVAILABLE copy
    let copy = null as any
    if (bodyCopyId) {
      copy = await prisma.bookcopy.findUnique({ include: { book: true }, where: { id: bodyCopyId } })
    } else {
      copy = await prisma.bookcopy.findFirst({
        where: { status: 'AVAILABLE' },
        include: { book: true },
        orderBy: { updatedAt: 'desc' },
      })
    }

    if (!copy) {
      return NextResponse.json({ error: 'No available book copy found to borrow' }, { status: 400 })
    }

    // 3) Create an ACTIVE borrow with dueDate X days ago (default 4)
    const now = new Date()
    const days = Number.isFinite(daysOverdue) && daysOverdue > 0 ? Number(daysOverdue) : 4
    const dueDate = new Date(now)
    dueDate.setDate(now.getDate() - days)

    const borrow = await prisma.$transaction(async (tx) => {
      // Ensure copy still available
      const fresh = await tx.bookcopy.findUnique({ where: { id: copy.id } })
      if (!fresh || fresh.status !== 'AVAILABLE') {
        throw new Error('Selected copy is not available')
      }

      const created = await tx.borrowtransaction.create({
        data: {
          id: `seed-bt-${Date.now()}`,
          userId: user.id,
          bookId: copy.bookId,
          bookCopyId: copy.id,
          borrowDate: new Date(now.getTime() - days * 24 * 60 * 60 * 1000),
          dueDate,
          initialCondition: (copy.condition as any) || 'GOOD',
          status: 'ACTIVE',
        },
        include: { user: true, book: true, bookcopy: true },
      })

      await tx.bookcopy.update({ where: { id: copy.id }, data: { status: 'BORROWED' } })
      await tx.book.update({ where: { id: copy.bookId }, data: { availableCopies: { decrement: 1 } } })

      return created
    })

    return NextResponse.json({
      message: `Created ${days}-day overdue borrow for ${user.firstName} ${user.lastName}`,
      borrow,
    })
  } catch (error: any) {
    console.error('Error creating overdue sample:', error)
    return NextResponse.json({ error: 'Failed to create overdue sample' }, { status: 500 })
  }
}


