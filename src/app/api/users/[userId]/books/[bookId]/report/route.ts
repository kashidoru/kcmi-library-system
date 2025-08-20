import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string; bookId: string }> }
) {
  try {
    const { userId, bookId } = await params
    const data = await request.json()
    const { reportType, description, incidentDate } = data

    console.log('Report API: User', userId, 'reporting book', bookId, 'type:', reportType)

    // Validate required fields
    if (!reportType || !['lost', 'damaged'].includes(reportType)) {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_REPORT_TYPE', message: 'Report type must be "lost" or "damaged"' } },
        { status: 400 }
      )
    }

    if (!description) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_DESCRIPTION', message: 'Description is required' } },
        { status: 400 }
      )
    }

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    // Find active borrow transaction
    const borrowTransaction = await prisma.borrowtransaction.findFirst({
      where: {
        userId,
        bookId,
        returnDate: null
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true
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
        { success: false, error: { code: 'NO_ACTIVE_BORROW', message: 'No active borrow found for this book' } },
        { status: 404 }
      )
    }

    // Check if already reported
    const existingReport = await prisma.lost_damaged_reports.findFirst({
      where: {
        userId,
        bookCopyId: borrowTransaction.bookCopyId,
        status: 'PENDING'
      }
    })

    if (existingReport) {
      return NextResponse.json(
        { success: false, error: { code: 'ALREADY_REPORTED', message: 'This book has already been reported' } },
        { status: 400 }
      )
    }

    // Create report
    const report = await prisma.lost_damaged_reports.create({
      data: {
        id: `report_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
        userId,
        bookId,
        bookCopyId: borrowTransaction.bookCopyId,
        reportType: reportType.toUpperCase(),
        description,
        incidentDate: incidentDate ? new Date(incidentDate) : new Date(),
        status: 'PENDING',
        createdAt: new Date()
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })

    // Update book copy status based on report type
    if (reportType === 'lost') {
      await prisma.bookcopy.update({
        where: { id: borrowTransaction.bookCopyId },
        data: { status: 'LOST' }
      })
    } else if (reportType === 'damaged') {
      await prisma.bookcopy.update({
        where: { id: borrowTransaction.bookCopyId },
        data: { status: 'DAMAGED' }
      })
    }

    // Update book available copies count
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: { availableCopies: true }
    })

    if (book && book.availableCopies > 0) {
      await prisma.book.update({
        where: { id: bookId },
        data: {
          availableCopies: Math.max(0, book.availableCopies - 1)
        }
      })
    }

    console.log('Report API: Successfully created report')

    const response = {
      success: true,
      data: {
        id: report.id,
        bookId: report.bookId,
        bookTitle: report.book.title,
        bookAuthor: report.book.author,
        reportType: report.reportType.toLowerCase(),
        description: report.description,
        incidentDate: report.incidentDate,
        status: report.status,
        createdAt: report.createdAt,
        user: {
          id: report.user.id,
          name: `${report.user.firstName} ${report.user.lastName}`,
          email: report.user.email
        }
      }
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error('Report API: Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to create report',
          details: error instanceof Error ? error.message : 'Unknown error'
        } 
      },
      { status: 500 }
    )
  }
}
