import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookConditionService } from '../../../../lib/services/book-condition-service'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const bookId = searchParams.get('bookId')
    const bookCopyId = searchParams.get('bookCopyId')
    const librarianId = searchParams.get('librarianId')
    const condition = searchParams.get('condition')
    const operation = searchParams.get('operation')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100

    console.log('Enhanced Book Condition History API: Params:', {
      bookId, bookCopyId, librarianId, condition, operation, startDate, endDate, limit
    })

    // Build where clause
    const where: any = {}
    
    if (bookCopyId) {
      where.bookCopyId = bookCopyId
    }
    
    if (bookId) {
      where.bookcopy = { bookId }
    }
    
    if (librarianId) {
      where.librarianId = librarianId
    }
    
    if (condition) {
      where.newCondition = condition.toUpperCase()
    }
    
    if (operation) {
      where.operation = operation
    }
    
    if (startDate || endDate) {
      where.date = {}
      if (startDate) {
        where.date.gte = new Date(startDate)
      }
      if (endDate) {
        where.date.lte = new Date(endDate)
      }
    }

    // Fetch condition changes with related data
    const records = await prisma.conditionchange.findMany({
      where,
      include: {
        bookcopy: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                isbn: true,
                category: true
              }
            }
          }
        }
      },
      orderBy: { date: 'desc' },
      take: limit
    })

    // Batch fetch librarian names
    const librarianIds = Array.from(
      new Set(records.map(r => r.librarianId).filter((id): id is string => Boolean(id)))
    )

    const librarians = librarianIds.length
      ? await prisma.user.findMany({
          where: { id: { in: librarianIds } },
          select: { id: true, firstName: true, lastName: true, role: true }
        })
      : []

    const librarianMap = new Map(
      librarians.map(l => [l.id, { name: `${l.firstName} ${l.lastName}`.trim(), role: l.role }])
    )

    // Transform records
    const transformedHistory = records.map(record => {
      const librarian = librarianMap.get(record.librarianId)
      
      return {
        id: record.id,
        bookCopyId: record.bookCopyId,
        bookTitle: record.bookcopy.book.title,
        bookAuthor: record.bookcopy.book.author,
        bookIsbn: record.bookcopy.book.isbn,
        bookCategory: record.bookcopy.book.category,
        copyNumber: record.bookcopy.copyNumber,
        previousCondition: record.previousCondition,
        newCondition: record.newCondition,
        reason: record.reason,
        librarianId: record.librarianId,
        librarianName: librarian?.name || 'Unknown',
        librarianRole: librarian?.role || 'Unknown',
        changeDate: record.date,
        severity: getSeverity(record.previousCondition, record.newCondition),
        conditionChange: getConditionChangeDescription(record.previousCondition, record.newCondition)
      }
    })

    // Get statistics if requested
    let statistics = null
    if (bookId) {
      statistics = await BookConditionService.getBookConditionStats(bookId)
    }

    return NextResponse.json({
      success: true,
      data: {
        history: transformedHistory,
        statistics,
        totalRecords: transformedHistory.length,
        filters: {
          bookId,
          bookCopyId,
          librarianId,
          condition,
          operation,
          startDate,
          endDate
        }
      }
    })

  } catch (error) {
    console.error('Enhanced Book Condition History API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

// Helper function to determine severity
function getSeverity(previousCondition: string, newCondition: string): "IMPROVEMENT" | "DETERIORATION" | "MAINTENANCE" {
  const conditionOrder = ["DAMAGED", "POOR", "FAIR", "GOOD", "EXCELLENT"]
  const previousIndex = conditionOrder.indexOf(previousCondition)
  const currentIndex = conditionOrder.indexOf(newCondition)

  if (currentIndex > previousIndex) return "IMPROVEMENT"
  if (currentIndex < previousIndex) return "DETERIORATION"
  return "MAINTENANCE"
}

// Helper function to get condition change description
function getConditionChangeDescription(previousCondition: string, newCondition: string): string {
  if (previousCondition === newCondition) {
    return "No change"
  }
  
  const severity = getSeverity(previousCondition, newCondition)
  
  switch (severity) {
    case "IMPROVEMENT":
      return `Improved from ${previousCondition} to ${newCondition}`
    case "DETERIORATION":
      return `Deteriorated from ${previousCondition} to ${newCondition}`
    default:
      return `Changed from ${previousCondition} to ${newCondition}`
  }
}
