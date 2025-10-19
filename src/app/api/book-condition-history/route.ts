import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../_utils/cors'

// Helper function to determine severity of condition change
function getSeverity(previousCondition: string, newCondition: string): "IMPROVEMENT" | "DETERIORATION" | "MAINTENANCE" {
  const conditionOrder = ["DAMAGED", "POOR", "FAIR", "GOOD", "EXCELLENT"]
  const previousIndex = conditionOrder.indexOf(previousCondition)
  const currentIndex = conditionOrder.indexOf(newCondition)

  if (currentIndex > previousIndex) return "IMPROVEMENT"
  if (currentIndex < previousIndex) return "DETERIORATION"
  return "MAINTENANCE"
}

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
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

    const transformedHistory = records.map(record => {
      const isRecovery = record.reason.toUpperCase() === 'RECOVERY' || record.reason.toLowerCase().includes('recover');
      return {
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
        severity: isRecovery ? 'RECOVERY' : getSeverity(record.previousCondition as any, record.newCondition as any),
        isRecovery,
      };
    })

    return NextResponse.json(transformedHistory)
  } catch (error) {
    console.error('Error fetching condition history:', error)
    return NextResponse.json(
      { error: 'Failed to fetch condition history' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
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

    // Guard: prevent duplicate entries (same copy, same condition & reason) in short succession
    const latestExisting = await prisma.conditionchange.findFirst({
      where: { bookCopyId },
      orderBy: { date: 'desc' }
    })

    if (latestExisting) {
      const isSameCondition = String(latestExisting.newCondition).toUpperCase() === String(newCondition).toUpperCase()
      const isSameReason = (latestExisting.reason || '').trim() === String(reason).trim()

      // Consider duplicates if same payload within 2 minutes window
      const twoMinutesMs = 2 * 60 * 1000
      const withinWindow = Date.now() - new Date(latestExisting.date).getTime() < twoMinutesMs

      if (isSameCondition && isSameReason && withinWindow) {
        // Return existing record to avoid double-entry
        return NextResponse.json({
          id: latestExisting.id,
          bookCopyId: latestExisting.bookCopyId,
          bookTitle: undefined,
          copyNumber: undefined,
          previousCondition: latestExisting.previousCondition,
          newCondition: latestExisting.newCondition,
          reason: latestExisting.reason,
          librarianId: latestExisting.librarianId,
          librarianName: undefined,
          changeDate: latestExisting.date,
          severity: getSeverity(latestExisting.previousCondition as any, latestExisting.newCondition as any)
        }, { status: 200 })
      }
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

    return NextResponse.json(transformedRecord, {
      status: 201,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  } catch (error) {
    console.error('Error creating condition change:', error)
    return NextResponse.json(
      { error: 'Failed to create condition change' },
      { status: 500 }
    )
  }
}
