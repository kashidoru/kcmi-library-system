import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || 'all'
    const userId = searchParams.get('userId')
    const bookCopyId = searchParams.get('bookCopyId')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const whereClause: any = {}

    if (search) {
      whereClause.OR = [
        {
          user: {
            OR: [
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { email: { contains: search } },
            ],
          },
        },
        {
          book: {
            OR: [
              { title: { contains: search } },
              { author: { contains: search } },
              { isbn: { contains: search } },
            ],
          },
        },
      ]
    }

    if (status !== 'all') {
      if (status === 'active') {
        // Active means not returned yet - check returnDate null, not just status
        whereClause.returnDate = null
        whereClause.status = { in: ['ACTIVE', 'OVERDUE'] } // Include both ACTIVE and OVERDUE
      } else if (status === 'returned') {
        whereClause.returnDate = { not: null } // Has return date
      } else if (status === 'overdue') {
        // Include both ACTIVE and OVERDUE statuses for overdue transactions
        whereClause.status = { in: ['ACTIVE', 'OVERDUE'] }
        whereClause.dueDate = { lt: new Date() }
        whereClause.returnDate = null // Not returned yet
      }
    }

    if (userId) {
      whereClause.userId = userId
    }

    if (bookCopyId) {
      whereClause.bookCopyId = bookCopyId
    }

    // Calculate pagination
    const skip = (page - 1) * limit
    
    // Get total count for pagination
    const totalCount = await prisma.borrowtransaction.count({
      where: whereClause,
    })

    const transactions = await prisma.borrowtransaction.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            middleInitial: true,
            lastName: true,
            email: true,
            role: true,
            status: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
          },
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
          },
        },
        fine: {
          select: {
            id: true,
            amount: true,
            status: true,
          },
        },
      },
      orderBy: {
        borrowDate: 'desc',
      },
      skip,
      take: limit,
    })

    // Return paginated response
    return NextResponse.json({
      transactions,
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    })
  } catch (error) {
    console.error('Error fetching borrow transactions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch borrow transactions' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()

    // Validate required fields
    if (!data.userId || !data.bookCopyId || !data.initialCondition) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, bookCopyId, initialCondition' },
        { status: 400 }
      )
    }

    // Check if user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'User account is not active' },
        { status: 400 }
      )
    }

    // Check if book copy exists and is available
    const bookCopy = await prisma.bookcopy.findUnique({
      where: { id: data.bookCopyId },
      include: {
        book: true,
      },
    })

    if (!bookCopy) {
      return NextResponse.json(
        { error: 'Book copy not found' },
        { status: 404 }
      )
    }

    if (bookCopy.status !== 'AVAILABLE') {
      return NextResponse.json(
        { error: 'Book copy is not available for borrowing' },
        { status: 400 }
      )
    }

    // Check if user has any overdue books
    const activeBorrows = await prisma.borrowtransaction.count({
      where: {
        userId: data.userId,
        status: 'ACTIVE',
        dueDate: {
          lt: new Date(),
        },
      },
    })

    if (activeBorrows > 0) {
      return NextResponse.json(
        { error: 'User has overdue books and cannot borrow new ones' },
        { status: 400 }
      )
    }

    // Check if user has reached borrowing limit based on role
    // Use returnDate null (not returned) instead of status to ensure accurate count
    const currentBorrows = await prisma.borrowtransaction.count({
      where: {
        userId: data.userId,
        returnDate: null, // Only count books that haven't been returned
      },
    })

    let maxBorrows = 5; // Default
    switch (user.role) {
      case 'STUDENT':
        maxBorrows = 3; // Students can borrow 3 books
        break;
      case 'TEACHER':
        maxBorrows = 10; // Teachers can borrow 10 books
        break;
      case 'LIBRARIAN':
        maxBorrows = 20; // Librarians can borrow up to 20 books
        break;
    }

    if (currentBorrows >= maxBorrows) {
      return NextResponse.json(
        { error: `User has reached the maximum borrowing limit (${maxBorrows} books)` },
        { status: 400 }
      )
    }

    // Calculate due date based on user role
    const now = new Date();
    let dueDate = new Date(now);
    
    switch (user.role) {
      case 'STUDENT':
        dueDate.setDate(now.getDate() + 3); // 3 days for students
        break;
      case 'TEACHER':
        dueDate.setDate(now.getDate() + 14); // 2 weeks for teachers
        break;
      case 'LIBRARIAN':
        dueDate.setDate(now.getDate() + 90); // End of semester for librarians
        break;
      default:
        dueDate.setDate(now.getDate() + 14); // Default 2 weeks
    }

    // Idempotency and atomic update: ensure only one active borrow per copy/user within short window
    const tenSecondsAgo = new Date(Date.now() - 10_000)

    // If a borrow for this copy by this user was just created, return it
    const recentBorrow = await prisma.borrowtransaction.findFirst({
      where: {
        userId: data.userId,
        bookCopyId: data.bookCopyId,
        status: 'ACTIVE',
        borrowDate: { gte: tenSecondsAgo },
      },
      include: {
        user: { select: { id: true, firstName: true, middleInitial: true, lastName: true, email: true, role: true, status: true } },
        book: { select: { id: true, title: true, author: true, isbn: true } },
        bookcopy: { select: { id: true, copyNumber: true, condition: true, status: true } },
      },
      orderBy: { borrowDate: 'desc' },
    })

    if (recentBorrow) {
      return NextResponse.json(recentBorrow)
    }

    // Perform transactional borrow to avoid race conditions
    const transaction = await prisma.$transaction(async (tx) => {
      // Re-check availability within transaction
      const freshCopy = await tx.bookcopy.findUnique({ where: { id: data.bookCopyId } })
      if (!freshCopy || freshCopy.status !== 'AVAILABLE') {
        throw new Error('Book copy is no longer available')
      }

      const created = await tx.borrowtransaction.create({
        data: {
          id: `bt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          userId: data.userId,
          bookId: bookCopy.bookId,
          bookCopyId: data.bookCopyId,
          borrowDate: new Date(),
          dueDate: dueDate,
          initialCondition: data.initialCondition as any,
          status: 'ACTIVE',
          librarianId: data.librarianId || null,
        },
      })

      await tx.bookcopy.update({ where: { id: data.bookCopyId }, data: { status: 'BORROWED' } })
      await tx.book.update({ where: { id: bookCopy.bookId }, data: { availableCopies: { decrement: 1 } } })

      // Mark reservation as COMPLETED if this borrow is from a reservation
      if (data.reservationId) {
        try {
          await tx.bookreservation.updateMany({
            where: {
              id: data.reservationId,
              userId: data.userId,
              bookId: bookCopy.bookId,
              status: { in: ['READY', 'ACTIVE'] } // Only update if still active/ready
            },
            data: {
              status: 'COMPLETED',
              fulfilledDate: new Date(),
              updated_at: new Date()
            }
          })
          console.log('✅ Marked reservation as COMPLETED:', data.reservationId)
        } catch (reservationError) {
          console.error('Failed to mark reservation as completed (non-critical):', reservationError)
          // Don't fail the borrow transaction if reservation update fails
        }
      }

      return created
    })

    // Return with relations (fetch after transaction)
    const withRelations = await prisma.borrowtransaction.findUnique({
      where: { id: transaction.id },
      include: {
        user: { select: { id: true, firstName: true, middleInitial: true, lastName: true, email: true, role: true, status: true } },
        book: { select: { id: true, title: true, author: true, isbn: true } },
        bookcopy: { select: { id: true, copyNumber: true, condition: true, status: true } },
      },
    })

    return NextResponse.json(withRelations)
  } catch (error) {
    console.error('Failed to create borrow transaction:', error)
    return NextResponse.json(
      { error: 'Failed to create borrow transaction' },
      { status: 500 }
    )
  }
}
