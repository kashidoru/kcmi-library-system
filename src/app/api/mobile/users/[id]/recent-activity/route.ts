import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '5')

    console.log('Mobile Recent Activity API: Fetching activities for user:', userId, 'limit:', limit)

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

    // Get recent borrow transactions (both active and returned)
    const borrowTransactions = await prisma.borrowtransaction.findMany({
      where: {
        userId: userId
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        }
      },
      orderBy: { borrowDate: 'desc' },
      take: limit * 2 // Get more to account for filtering
    })

    // Get recent book requests
    const bookRequests = await prisma.bookrequest.findMany({
      where: {
        userId: userId
      },
      orderBy: { dateRequested: 'desc' },
      take: limit
    })

    // Transform borrow transactions to activities
    const borrowActivities = borrowTransactions.map(transaction => {
      const dueDate = new Date(transaction.dueDate)
      const now = new Date()
      const isOverdue = dueDate < now && !transaction.returnDate
      const isReturned = !!transaction.returnDate

      let type: string
      let subtitle: string
      let status: string
      let icon: string

      if (isReturned) {
        type = 'returned'
        subtitle = 'Returned successfully'
        status = 'Completed'
        icon = '✅'
      } else if (isOverdue) {
        type = 'overdue'
        subtitle = `Overdue - Fine: $${Math.max(0, Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) * 1.00).toFixed(2)}`
        status = 'Overdue'
        icon = '⏰'
      } else {
        type = 'borrowed'
        const daysRemaining = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        subtitle = `Due in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}`
        status = 'Borrowed'
        icon = '📚'
      }

      return {
        id: `borrow_${transaction.id}`,
        type,
        title: transaction.book.title,
        subtitle,
        status,
        icon,
        date: transaction.borrowDate
      }
    })

    // Transform book requests to activities
    const requestActivities = bookRequests.map(request => {
      let status: string
      let icon: string

      if (request.status === 'APPROVED') {
        status = 'Approved'
        icon = '✅'
      } else if (request.status === 'REJECTED') {
        status = 'Rejected'
        icon = '❌'
      } else {
        status = 'Pending'
        icon = '⏳'
      }

      return {
        id: `request_${request.id}`,
        type: 'requested',
        title: request.bookTitle,
        subtitle: `Status: ${status}`,
        status,
        icon,
        date: request.dateRequested
      }
    })

    // Combine and sort all activities by date
    const allActivities = [...borrowActivities, ...requestActivities]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, limit)

    console.log('Mobile Recent Activity API: Successfully fetched activities for user:', userId)

    return NextResponse.json({
      success: true,
      data: {
        activities: allActivities
      }
    })

  } catch (error) {
    console.error('Mobile Recent Activity API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
