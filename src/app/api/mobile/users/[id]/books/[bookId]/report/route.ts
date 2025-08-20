import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { reportType, description, incidentDate } = body

    console.log('Mobile Report API: User', userId, 'reporting book', bookId, 'type:', reportType)

    // Validate report type
    if (!reportType || !['lost', 'damaged'].includes(reportType)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_REPORT_TYPE', message: 'Report type must be "lost" or "damaged"' } },
        { status: 400 }
      )
    }

    // Find the borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        returnDate: null
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true
          }
        }
      }
    })

    if (!borrowTransaction) {
      return NextResponse.json(
        { success: false, error: { code: 'BORROW_NOT_FOUND', message: 'No active borrow found for this book' } },
        { status: 404 }
      )
    }

    // Create report
    const report = await prisma.lost_damaged_report.create({
      data: {
        id: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: userId,
        bookId: bookId,
        bookCopyId: borrowTransaction.bookCopyId,
        transactionId: borrowTransaction.id,
        reportType: reportType.toUpperCase() as any,
        reportDate: incidentDate ? new Date(incidentDate) : new Date(),
        reportedBy: 'USER' as any,
        description: description || `Book reported as ${reportType}`,
        status: 'PENDING' as any
      }
    })

    // Update book copy status based on report type
    const newStatus = reportType === 'lost' ? 'LOST' : 'DAMAGED'
    await prisma.bookcopy.update({
      where: { id: borrowTransaction.bookCopyId },
      data: { status: newStatus }
    })

    console.log('Mobile Report API: Successfully reported book', bookId, 'as', reportType, 'for user', userId)

    return NextResponse.json({
      success: true,
      data: {
        id: report.id,
        bookId: borrowTransaction.bookId,
        bookTitle: borrowTransaction.book.title,
        bookAuthor: borrowTransaction.book.author,
        reportType: report.reportType,
        description: report.description,
        reportDate: report.reportDate,
        status: report.status
      }
    })

  } catch (error) {
    console.error('Mobile Report API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
