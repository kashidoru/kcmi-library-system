import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corsHeaders } from '../../../../_utils/cors'

export const runtime = 'nodejs'

export async function OPTIONS(request: NextRequest) {
  return new Response(null, { status: 204, headers: corsHeaders(request) as HeadersInit })
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'all'
    const includeHistory = searchParams.get('includeHistory') === 'true'

    console.log('Mobile User Books API: Fetching books for user:', userId, 'status:', status)

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return new Response(JSON.stringify({ success: false, message: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
      })
    }

    // Build where clause for borrow transactions
    const whereClause: any = {
      userId: userId,
      returnDate: null // Only active borrows by default
    }

    // Filter by status
    if (status === 'returned') {
      whereClause.returnDate = { not: null }
    } else if (status === 'overdue') {
      whereClause.returnDate = null
      whereClause.dueDate = { lt: new Date() }
    } else if (status === 'borrowed') {
      whereClause.returnDate = null
      whereClause.dueDate = { gte: new Date() }
    } else if (status === 'all' && includeHistory) {
      // Include all transactions (both active and returned)
      delete whereClause.returnDate
    }

    const borrowTransactions = await prisma.borrowtransaction.findMany({
      where: whereClause,
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            qrCode: true
          }
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true
          }
        }
      },
      orderBy: { borrowDate: 'desc' }
    })

    console.log('Mobile User Books API: Found transactions:', borrowTransactions.length)

    // Calculate fine amount according to KCMI rules
    const calculateFineAmount = (daysOverdue: number) => {
      if (daysOverdue <= 0) return 0;
      
      if (daysOverdue <= 25) {
        // Days 1-25: ₱2 first day, ₱1 each additional day
        return 2 + (daysOverdue - 1);
      } else {
        // Day 26 onwards: ₱25 per day (accumulating)
        const baseFine = 2 + 24; // ₱2 + 24 days × ₱1 = ₱26 (by day 25)
        const additionalDays = daysOverdue - 25;
        const additionalFine = additionalDays * 25; // ₱25 per additional day
        return baseFine + additionalFine;
      }
    };

    // Transform to mobile API format
    const transformTransaction = (transaction: any) => {
      const dueDate = new Date(transaction.dueDate)
      const now = new Date()
      const daysRemaining = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      const isOverdue = dueDate < now && !transaction.returnDate
      const daysOverdue = isOverdue ? Math.abs(daysRemaining) : 0

      return {
        id: transaction.id,
        bookId: transaction.bookId,
        copyId: transaction.bookcopy?.id || null, // ✅ REQUIRED: For return/renew operations
        copyNumber: transaction.bookcopy?.copyNumber || null, // ✅ OPTIONAL: Human-readable copy number
        bookTitle: transaction.book.title,
        bookAuthor: transaction.book.author,
        bookCover: '', // TODO: Add cover image support
        borrowDate: transaction.borrowDate,
        dueDate: transaction.dueDate,
        returnDate: transaction.returnDate,
        status: transaction.returnDate ? 'returned' : (isOverdue ? 'overdue' : 'borrowed'),
        daysRemaining: transaction.returnDate ? 0 : daysRemaining,
        isOverdue,
        fineAmount: calculateFineAmount(daysOverdue), // ✅ FIXED: Use KCMI fine calculation rules
        fineStatus: isOverdue ? 'pending' : 'none',
        renewalCount: 0, // Default value since field doesn't exist in schema
        maxRenewals: 2 // Default value since field doesn't exist in schema
      }
    }

    const borrowedBooks = borrowTransactions
      .filter(t => !t.returnDate && new Date(t.dueDate) >= new Date())
      .map(transformTransaction)

    const returnedBooks = borrowTransactions
      .filter(t => t.returnDate)
      .map(transformTransaction)

    const overdueBooks = borrowTransactions
      .filter(t => !t.returnDate && new Date(t.dueDate) < new Date())
      .map(transformTransaction)

    return new Response(JSON.stringify({
      success: true,
      data: {
        borrowedBooks,
        returnedBooks,
        overdueBooks
      }
    }), { status: 200, headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) } })

  } catch (error) {
    console.error('Mobile User Books API Error:', error)
    return new Response(JSON.stringify({ success: false, message: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...(corsHeaders(request) as Record<string, string>) }
    })
  }
}
