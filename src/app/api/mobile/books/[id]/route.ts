import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../../../_utils/cors'
import { generateQRCodeDataURL } from '@/lib/qr-utils'

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: bookId } = await params

    console.log('Mobile Book Details API: Fetching book:', bookId)

    // Basic Bearer token check
    const authHeader = request.headers.get('authorization') || ''
    if (!authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Get book with all copy details
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        isbn: true,
        year: true,
        publisher: true,
        edition: true,
        ddcClassification: true,
        callNumber: true,
        shelfLocation: true,
        // Enhanced fields for mobile app
        shelfLocationPrefix: true,
        courseProgram: true,
        isBorrowable: true,
        pages: true,
        totalCopies: true,
        availableCopies: true,
        bookcopy: {
          where: {
            status: { not: 'LOST' } // Exclude lost copies
          },
          include: {
            borrowtransaction: {
              where: {
                returnDate: null // Only active borrows
              },
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              },
              take: 1,
              orderBy: {
                borrowDate: 'desc'
              }
            }
          },
          orderBy: {
            copyNumber: 'asc'
          }
        }
      }
    })

    if (!book) {
      return new Response(JSON.stringify({ success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    console.log('Mobile Book Details API: Found book:', book.title)

    // Transform book to mobile API format with copy details
    const transformBook = (book: any) => {
      return {
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        subject: book.category, // Mobile app expects 'subject' field
        isbn: book.isbn,
        year: book.year,
        publisher: book.publisher,
        edition: book.edition,
        ddcClassification: book.ddcClassification,
        ddc: book.ddcClassification, // Mobile app expects 'ddc' field
        callNumber: book.callNumber,
        shelfLocation: book.shelfLocation,
        // Enhanced fields for mobile app
        shelfLocationPrefix: book.shelfLocationPrefix || 'Fi',
        courseProgram: book.courseProgram || null,
        isBorrowable: book.isBorrowable !== false,
        pages: book.pages,
        description: '', // Description field not available in current schema
        totalCopies: book.totalCopies,
        availableCopies: book.availableCopies,
        coverImage: '', // coverImage field not available in current schema
        copies: book.bookcopy.map((copy: any) => {
          const borrowedBy = copy.borrowtransaction[0]?.user
          const dueDate = copy.borrowtransaction[0]?.dueDate

          // Build QR payload consistent with mobile spec
          const qrPayload = {
            type: 'LIBRARY_BOOK',
            bookId: book.id,
            copyId: copy.id,
            title: book.title,
            copyNumber: copy.copyNumber,
            status: copy.status,
            location: copy.location,
            condition: copy.condition,
            timestamp: new Date().getTime()
          }

          return {
            id: copy.id,
            copyNumber: copy.copyNumber,
            status: copy.status, // Keep uppercase as per spec
            location: copy.location,
            condition: copy.condition, // Keep uppercase as per spec
            qrCodeData: qrPayload,
            // qrCodeImage generated per-copy below; default empty if generation fails
            qrCodeImage: '' as string,
            borrowedBy: borrowedBy ? {
              id: borrowedBy.id,
              name: `${borrowedBy.firstName} ${borrowedBy.lastName}`
            } : null,
            dueDate: dueDate || null,
            reservedBy: null // TODO: Add reservation logic when implemented
          }
        })
      }
    }

    const transformedBook = transformBook(book)

    // Generate QR images for each copy (best-effort)
    try {
      for (const c of transformedBook.copies) {
        try {
          const dataString = JSON.stringify(c.qrCodeData)
          c.qrCodeImage = await generateQRCodeDataURL(dataString, { width: 200, margin: 2 })
        } catch (e) {
          // leave qrCodeImage empty on failure
        }
      }
    } catch (_) {}

    return new Response(JSON.stringify({
      success: true,
      data: transformedBook
    }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })

  } catch (error) {
    console.error('Mobile Book Details API Error:', error)
    return new Response(JSON.stringify({ success: false, message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}
