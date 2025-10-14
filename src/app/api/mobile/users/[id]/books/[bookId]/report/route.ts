import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../../../../../../_utils/cors'

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { reportType, description, reportDate } = body

    console.log('Mobile Report API: User', userId, 'reporting book', bookId, 'type:', reportType)

    // Basic Bearer token check
    const authHeader = request.headers.get('authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Validate report type
    const normalizedType = typeof reportType === 'string' ? reportType.toUpperCase() : ''
    if (!normalizedType || !['LOST', 'DAMAGED'].includes(normalizedType)) {
      return new Response(JSON.stringify({ success: false, error: { code: 'INVALID_REPORT_TYPE', message: 'Report type must be "LOST" or "DAMAGED"' } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Description is optional; if provided, trim it
    const trimmedDescription = typeof description === 'string' ? description.trim() : ''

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
      return new Response(JSON.stringify({ success: false, message: 'You can only report books you have borrowed.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Idempotency: if a PENDING report already exists for this active transaction, return it
    const existingPending = await prisma.lost_damaged_report.findFirst({
      where: {
        transactionId: borrowTransaction.id,
        status: 'PENDING',
        reportType: normalizedType as any
      }
    })

    if (existingPending) {
      return new Response(JSON.stringify({
        success: true,
        data: {
          reportId: existingPending.id,
          bookId: existingPending.bookId,
          reportType: existingPending.reportType,
          description: existingPending.description,
          status: existingPending.status,
          reportDate: existingPending.reportDate
        }
      }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })
    }

    // Create report
    const report = await prisma.lost_damaged_report.create({
      data: {
        id: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: userId,
        bookId: bookId,
        bookCopyId: borrowTransaction.bookCopyId,
        transactionId: borrowTransaction.id,
        reportType: normalizedType as any,
        reportDate: reportDate ? new Date(reportDate) : new Date(),
        reportedBy: 'USER' as any,
        description: trimmedDescription,
        status: 'PENDING' as any
      }
    })

    // Update book copy status based on report type and archive if LOST
    const newStatus = normalizedType === 'LOST' ? 'LOST' : 'DAMAGED'
    await prisma.bookcopy.update({
      where: { id: borrowTransaction.bookCopyId },
      data: {
        status: newStatus,
        ...(normalizedType === 'LOST' ? {
          archiveReason: 'Archived (Lost) — reported via mobile',
          archiveDate: new Date(),
          lastUpdated: new Date()
        } : { lastUpdated: new Date() })
      }
    })

    // Close the borrow transaction so the user no longer holds the book
    await prisma.borrowtransaction.update({
      where: { id: borrowTransaction.id },
      data: { returnDate: new Date() }
    })

    // Recompute and update book availableCopies
    const bookWithCopies = await prisma.book.findUnique({
      where: { id: bookId },
      include: { bookcopy: true }
    })
    if (bookWithCopies) {
      const availableCount = bookWithCopies.bookcopy.filter(c => c.status === 'AVAILABLE').length
      await prisma.book.update({
        where: { id: bookId },
        data: {
          totalCopies: bookWithCopies.bookcopy.length,
          availableCopies: availableCount
        }
      })
    }

    console.log('Mobile Report API: Successfully reported book', bookId, 'as', reportType, 'for user', userId)

    // Calculate replacement cost (using book's estimated value or a default)
    const replacementCost = 500 // Default replacement cost, could be calculated from book data

    return new Response(JSON.stringify({
      success: true,
      data: {
        reportId: report.id,
        bookId: borrowTransaction.bookId,
        reportType: report.reportType,
        description: report.description,
        status: report.status,
        reportDate: report.reportDate,
        replacementCost: replacementCost,
        availableOptions: ['PAY', 'REPLACE'], // Both options available for new reports
        book: {
          id: borrowTransaction.book.id,
          title: borrowTransaction.book.title,
          author: borrowTransaction.book.author,
          isbn: borrowTransaction.book.isbn,
        }
      }
    }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })

  } catch (error) {
    console.error('Mobile Report API Error:', error)
    return new Response(JSON.stringify({ success: false, message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}
