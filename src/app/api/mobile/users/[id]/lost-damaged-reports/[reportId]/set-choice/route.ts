import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import type { Prisma } from '@prisma/client'
import { corsHeaders } from '../../../../../../_utils/cors'

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: userId, reportId } = await params
    const body = await request.json()
    const { resolutionChoice, notes } = body

    console.log('Mobile Set Choice API: User', userId, 'setting choice for report', reportId, 'to', resolutionChoice)

    // Basic Bearer token check
    const authHeader = request.headers.get('authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Validate resolution choice
    if (!resolutionChoice || !['PAY', 'REPLACE'].includes(resolutionChoice)) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: { 
          code: 'INVALID_CHOICE', 
          message: 'Resolution choice must be "PAY" or "REPLACE"' 
        } 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Get the lost/damaged report
    const report = await prisma.lost_damaged_report.findUnique({
      where: { id: reportId },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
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

    // Check if report status allows resolution choice
    if (report.status !== 'PENDING') {
      return new Response(JSON.stringify({ 
        success: false, 
        error: { 
          code: 'INVALID_STATUS', 
          message: 'Report is not in PENDING status. Cannot change resolution choice.' 
        } 
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Prepare update data
    const updateData: any = {
      resolutionChoice: resolutionChoice as any,
      updatedAt: new Date(),
    }

    // Add notes if provided
    if (notes) {
      updateData.resolutionNotes = notes
    }

    // Set replacement status if REPLACE is chosen
    if (resolutionChoice === 'REPLACE') {
      updateData.replacementStatus = 'PENDING_REPLACEMENT'
      updateData.status = 'PENDING' // Keep as PENDING until replacement is verified
    }

    // Update the report
    type ReportWithRelations = Prisma.lost_damaged_reportGetPayload<{
      include: {
        book: { select: { id: true; title: true; author: true; isbn: true } },
      }
    }>

    const updatedReport: ReportWithRelations = await prisma.lost_damaged_report.update({
      where: { id: reportId },
      data: updateData,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
          },
        },
      },
    })

    console.log('Mobile Set Choice API: Successfully updated report', reportId, 'choice to', resolutionChoice)

    return new Response(JSON.stringify({
      success: true,
      data: {
        report: {
          id: updatedReport.id,
          reportType: updatedReport.reportType,
          status: updatedReport.status,
          resolutionChoice: updatedReport.resolutionChoice,
          replacementStatus: updatedReport.replacementStatus,
          resolutionNotes: updatedReport.resolutionNotes,
        },
        book: {
          id: updatedReport.book.id,
          title: updatedReport.book.title,
          author: updatedReport.book.author,
          isbn: updatedReport.book.isbn,
        },
        message: resolutionChoice === 'PAY' 
          ? 'Resolution choice set to PAY. You can now proceed with payment.'
          : 'Resolution choice set to REPLACE. Please bring an identical book to the library for verification.',
      }
    }), { 
      status: 200, 
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } 
    })

  } catch (error) {
    console.error('Mobile Set Choice API Error:', error)
    return new Response(JSON.stringify({ success: false, message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}

