import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params

    console.log('Mobile Dashboard Stats API: Fetching stats for user:', userId)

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

    // Get borrowed books count (active borrows)
    const borrowedCount = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { gte: new Date() }
      }
    })

    // Get overdue books count
    const overdueCount = await prisma.borrowtransaction.count({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { lt: new Date() }
      }
    })

    // Get pending book requests count
    const pendingRequestsCount = await prisma.bookrequest.count({
      where: {
        userId: userId,
        status: 'PENDING'
      }
    })

    // Get total fines amount
    const totalFines = await prisma.fine.aggregate({
      where: {
        userId: userId,
        status: { in: ['UNPAID', 'PARTIAL'] }
      },
      _sum: {
        amountDue: true
      }
    })

    // For now, we'll set recommendations count to a default value
    // In the future, this could be based on user's reading history or preferences
    const recommendationsCount = 5

    console.log('Mobile Dashboard Stats API: Successfully fetched stats for user:', userId)

    return NextResponse.json({
      success: true,
      data: {
        borrowedCount,
        overdueCount,
        pendingRequestsCount,
        recommendationsCount,
        totalFines: totalFines._sum.amountDue || 0
      }
    })

  } catch (error) {
    console.error('Mobile Dashboard Stats API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
