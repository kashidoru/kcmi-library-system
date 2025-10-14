import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { corsHeaders } from '../../../../../_utils/cors'

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: userId, reportId } = await params

    console.log('Mobile Report Details API: User', userId, 'fetching report', reportId)

    // Basic Bearer token check
    const authHeader = request.headers.get('authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Get the lost/damaged report with related entities typed
    type ReportWithRelations = Prisma.lost_damaged_reportGetPayload<{
      include: {
        book: { select: { id: true; title: true; author: true; isbn: true; publisher: true; year: true; edition: true } },
        user_lost_damaged_report_userIdTouser: { select: { id: true; firstName: true; lastName: true; email: true } },
        borrowtransaction: { select: { id: true; borrowDate: true; dueDate: true } },
        user_lost_damaged_report_librarianIdTouser: { select: { id: true; firstName: true; lastName: true } },
        replacementBookCopy: { select: { id: true; copyNumber: true; condition: true; status: true } },
      }
    }>

    const report: ReportWithRelations | null = await prisma.lost_damaged_report.findUnique({
      where: { id: reportId },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            publisher: true,
            year: true,
            edition: true,
          },
        },
        user_lost_damaged_report_userIdTouser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        borrowtransaction: {
          select: {
            id: true,
            borrowDate: true,
            dueDate: true,
          },
        },
        user_lost_damaged_report_librarianIdTouser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        replacementBookCopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
          },
        },
      },
    })

    if (!report) {
      return new Response(JSON.stringify({ success: false, message: 'Report not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Check if the report belongs to the user
    if (report.userId !== userId) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized access to report' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Calculate replacement cost (using fine amount as replacement cost for now)
    const replacementCost = report.replacementCost || report.fineAmount || 0

    // Determine available resolution options
    const availableOptions = []
    if (report.status === 'PENDING') {
      availableOptions.push('PAY', 'REPLACE')
    } else if (report.status === 'RESOLVED') {
      // Report is already resolved
      availableOptions.push('VIEW_ONLY')
    }

    // Check if there's an existing fine for payment option
    let existingFine = null
    if (report.resolutionChoice === 'PAY' || !report.resolutionChoice) {
      existingFine = await prisma.fine.findFirst({
        where: {
          transactionId: report.transactionId,
          userId: report.userId,
        },
        select: {
          id: true,
          amount: true,
          amountPaid: true,
          amountDue: true,
          status: true,
        },
      })
    }

    console.log('Mobile Report Details API: Successfully fetched report', reportId, 'for user', userId)

    return new Response(JSON.stringify({
      success: true,
      data: {
        report: {
          id: report.id,
          reportType: report.reportType,
          status: report.status,
          reportDate: report.reportDate,
          description: report.description,
          resolutionChoice: report.resolutionChoice,
          replacementStatus: report.replacementStatus,
          resolutionType: report.resolutionType,
          resolutionDate: report.resolutionDate,
          resolutionNotes: report.resolutionNotes,
        },
        book: {
          id: report.book.id,
          title: report.book.title,
          author: report.book.author,
          isbn: report.book.isbn,
          publisher: report.book.publisher,
          year: report.book.year,
          edition: report.book.edition,
        },
        borrower: {
          id: report.user_lost_damaged_report_userIdTouser.id,
          name: `${report.user_lost_damaged_report_userIdTouser.firstName} ${report.user_lost_damaged_report_userIdTouser.lastName}`,
          email: report.user_lost_damaged_report_userIdTouser.email,
        },
        transaction: {
          id: report.borrowtransaction.id,
          borrowDate: report.borrowtransaction.borrowDate,
          dueDate: report.borrowtransaction.dueDate,
        },
        librarian: report.user_lost_damaged_report_librarianIdTouser ? {
          id: report.user_lost_damaged_report_librarianIdTouser.id,
          name: `${report.user_lost_damaged_report_librarianIdTouser.firstName} ${report.user_lost_damaged_report_librarianIdTouser.lastName}`,
        } : null,
        replacementBookCopy: report.replacementBookCopy ? {
          id: report.replacementBookCopy.id,
          copyNumber: report.replacementBookCopy.copyNumber,
          condition: report.replacementBookCopy.condition,
          status: report.replacementBookCopy.status,
        } : null,
        costs: {
          replacementCost: replacementCost,
          fineAmount: report.fineAmount || 0,
        },
        availableOptions,
        existingFine,
      }
    }), { 
      status: 200, 
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } 
    })

  } catch (error) {
    console.error('Mobile Report Details API Error:', error)
    return new Response(JSON.stringify({ success: false, message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}

