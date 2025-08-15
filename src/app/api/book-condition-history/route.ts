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

    let whereClause = ''
    
    if (bookId) {
      // Get condition history for all copies of a specific book
      whereClause = 'WHERE bc.bookId = ?'
    } else if (bookCopyId) {
      // Get condition history for a specific copy
      whereClause = 'WHERE cc.bookCopyId = ?'
    }

    // Build the query dynamically to avoid array parameter issues
    let query = `
      SELECT 
        cc.id,
        cc.bookCopyId,
        cc.date,
        cc.previousCondition,
        cc.newCondition,
        cc.reason,
        cc.librarianId,
        bc.copyNumber,
        b.title as bookTitle,
        b.author as bookAuthor,
        b.isbn as bookIsbn,
        CONCAT(u.firstName, ' ', u.lastName) as librarianName
      FROM ConditionChange cc
      JOIN BookCopy bc ON cc.bookCopyId = bc.id
      JOIN Book b ON bc.bookId = b.id
      LEFT JOIN User u ON cc.librarianId = u.id
      ${whereClause}
      ORDER BY cc.date DESC
      LIMIT ?
    `

    let conditionHistory
    if (bookId) {
      conditionHistory = await prisma.$queryRawUnsafe(query, bookId, limit)
    } else if (bookCopyId) {
      conditionHistory = await prisma.$queryRawUnsafe(query, bookCopyId, limit)
    } else {
      conditionHistory = await prisma.$queryRawUnsafe(query, limit)
    }

    // Transform the data to match the ConditionChange interface expected by the frontend
    const transformedHistory = (conditionHistory as any[]).map(record => ({
      id: record.id,
      bookCopyId: record.bookCopyId,
      bookTitle: record.bookTitle,
      copyNumber: record.copyNumber,
      previousCondition: record.previousCondition,
      newCondition: record.newCondition,
      reason: record.reason,
      librarianId: record.librarianId,
      librarianName: record.librarianName || 'Unknown',
      changeDate: record.date,
      severity: getSeverity(record.previousCondition, record.newCondition)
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

    // Get the current condition of the book copy
    const currentCopy = await prisma.$queryRawUnsafe(`
      SELECT \`condition\` FROM BookCopy WHERE id = ?
    `, bookCopyId)

    if (!currentCopy || (currentCopy as any[]).length === 0) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    const previousCondition = (currentCopy as any[])[0].condition

    // Create condition change record using raw SQL
    await prisma.$queryRawUnsafe(`
      INSERT INTO ConditionChange (id, bookCopyId, date, previousCondition, newCondition, reason, librarianId)
      VALUES (UUID(), ?, NOW(), ?, ?, ?, ?)
    `, bookCopyId, previousCondition, newCondition, reason, librarianId)

    // Update the book copy's current condition
    await prisma.$queryRawUnsafe(`
      UPDATE BookCopy SET \`condition\` = ?, lastUpdated = NOW() WHERE id = ?
    `, newCondition, bookCopyId)

    // Get the created record with full details
    const newRecord = await prisma.$queryRawUnsafe(`
      SELECT 
        cc.id,
        cc.bookCopyId,
        cc.date,
        cc.previousCondition,
        cc.newCondition,
        cc.reason,
        cc.librarianId,
        bc.copyNumber,
        b.title as bookTitle,
        b.author as bookAuthor,
        b.isbn as bookIsbn,
        CONCAT(u.firstName, ' ', u.lastName) as librarianName
      FROM ConditionChange cc
      JOIN BookCopy bc ON cc.bookCopyId = bc.id
      JOIN Book b ON bc.bookId = b.id
      LEFT JOIN User u ON cc.librarianId = u.id
      WHERE cc.bookCopyId = ?
      ORDER BY cc.date DESC
      LIMIT 1
    `, bookCopyId) as any[]

    // Transform the response to match the ConditionChange interface
    const transformedRecord = {
      id: newRecord[0].id,
      bookCopyId: newRecord[0].bookCopyId,
      bookTitle: newRecord[0].bookTitle,
      copyNumber: newRecord[0].copyNumber,
      previousCondition: newRecord[0].previousCondition,
      newCondition: newRecord[0].newCondition,
      reason: newRecord[0].reason,
      librarianId: newRecord[0].librarianId,
      librarianName: newRecord[0].librarianName || 'Unknown',
      changeDate: newRecord[0].date,
      severity: getSeverity(newRecord[0].previousCondition, newRecord[0].newCondition)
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
