import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Helper function to determine severity of condition change
function getSeverity(previousCondition: string, newCondition: string): "IMPROVEMENT" | "DETERIORATION" | "MAINTENANCE" {
  const conditionOrder = ["DAMAGED", "POOR", "FAIR", "GOOD", "EXCELLENT"]
  const previousIndex = conditionOrder.indexOf(previousCondition)
  const currentIndex = conditionOrder.indexOf(newCondition)

  if (currentIndex > previousIndex) return "IMPROVEMENT"
  if (currentIndex < previousIndex) return "DETERIORATION"
  return "MAINTENANCE"
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const bookId = searchParams.get('bookId')
    const bookCopyId = searchParams.get('bookCopyId')
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100

    // Fetch using Prisma to avoid case-sensitive table name issues in production
    const where: any = {}
    if (bookCopyId) {
      where.bookCopyId = bookCopyId
    }
    if (bookId) {
      // Filter by related book id via relation
      where.bookcopy = { bookId }
    }

    const records = await prisma.conditionchange.findMany({
      where,
      include: {
        bookcopy: {
          include: {
            book: true,
          },
        },
      },
      orderBy: { date: 'desc' },
      take: limit,
    })

    // Batch fetch librarian names
    const librarianIds = Array.from(
      new Set(records.map(r => r.librarianId).filter((id): id is string => Boolean(id)))
    )

    const librarians = librarianIds.length
      ? await prisma.user.findMany({
          where: { id: { in: librarianIds } },
          select: { id: true, firstName: true, lastName: true },
        })
      : []

    const librarianMap = new Map(
      librarians.map(l => [l.id, `${l.firstName} ${l.lastName}`.trim()])
    )

    const transformedHistory = records.map(record => ({
      id: record.id,
      bookCopyId: record.bookCopyId,
      bookTitle: record.bookcopy.book.title,
      copyNumber: record.bookcopy.copyNumber,
      previousCondition: record.previousCondition,
      newCondition: record.newCondition,
      reason: record.reason,
      librarianId: record.librarianId,
      librarianName: librarianMap.get(record.librarianId) || 'Unknown',
      changeDate: record.date,
      severity: getSeverity(record.previousCondition as any, record.newCondition as any),
    }))

    return NextResponse.json(transformedHistory)
  } catch (error) {
    console.error('Error fetching condition history:', error)
    return NextResponse.json(
      { error: 'Failed to fetch condition history' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { bookCopyId, newCondition, reason, librarianId } = body

    // Validate required fields
    if (!bookCopyId || !newCondition || !reason || !librarianId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get the current condition of the book copy using Prisma
    const currentCopy = await prisma.bookcopy.findUnique({
      where: { id: bookCopyId },
      select: { condition: true }
    })

    if (!currentCopy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    const previousCondition = currentCopy.condition

    // Idempotency guard: if an identical change was recorded very recently, skip creating a duplicate
    const tenSecondsAgo = new Date(Date.now() - 10_000)
    const recentDuplicate = await prisma.conditionchange.findFirst({
      where: {
        bookCopyId,
        previousCondition: previousCondition as any,
        newCondition: newCondition as any,
        reason,
        librarianId,
        date: { gte: tenSecondsAgo },
      },
      orderBy: { date: 'desc' },
      select: { id: true },
    })

    if (recentDuplicate) {
      return NextResponse.json(
        { message: 'Duplicate condition change suppressed' },
        { status: 200 }
      )
    }

    // Create condition change record using Prisma
    const conditionChange = await prisma.conditionchange.create({
      data: {
        id: `cc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        bookCopyId: bookCopyId,
        date: new Date(),
        previousCondition: previousCondition as any,
        newCondition: newCondition as any,
        reason: reason,
        librarianId: librarianId,
      },
      include: {
        bookcopy: {
          include: {
            book: true,
          },
        },
      },
    })

    // Get librarian name separately
    const librarian = await prisma.user.findUnique({
      where: { id: librarianId },
      select: { firstName: true, lastName: true }
    })

    // Update the book copy's current condition
    await prisma.bookcopy.update({
      where: { id: bookCopyId },
      data: {
        condition: newCondition as any,
        lastUpdated: new Date(),
      },
    })

    // Transform the response to match the ConditionChange interface
    const transformedRecord = {
      id: conditionChange.id,
      bookCopyId: conditionChange.bookCopyId,
      bookTitle: conditionChange.bookcopy.book.title,
      copyNumber: conditionChange.bookcopy.copyNumber,
      previousCondition: conditionChange.previousCondition,
      newCondition: conditionChange.newCondition,
      reason: conditionChange.reason,
      librarianId: conditionChange.librarianId,
      librarianName: librarian ? 
        `${librarian.firstName} ${librarian.lastName}` : 
        'Unknown',
      changeDate: conditionChange.date,
      severity: getSeverity(conditionChange.previousCondition, conditionChange.newCondition)
    }

    return NextResponse.json(transformedRecord, { status: 201 })
  } catch (error) {
    console.error('Error creating condition change:', error)
    return NextResponse.json(
      { error: 'Failed to create condition change' },
      { status: 500 }
    )
  }
}
