import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || 'all'
    const userId = searchParams.get('userId')
    const bookCopyId = searchParams.get('bookCopyId')

    const whereClause: any = {}

    if (search) {
      whereClause.OR = [
        {
          user: {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
        {
          book: {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { author: { contains: search, mode: 'insensitive' } },
              { isbn: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ]
    }

    if (status !== 'all') {
      if (status === 'active') {
        whereClause.status = 'ACTIVE'
      } else if (status === 'returned') {
        whereClause.status = 'RETURNED'
      } else if (status === 'overdue') {
        whereClause.status = 'ACTIVE'
        whereClause.dueDate = { lt: new Date() }
      }
    }

    if (userId) {
      whereClause.userId = userId
    }

    if (bookCopyId) {
      whereClause.bookCopyId = bookCopyId
    }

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
    })

    return NextResponse.json(transactions)
  } catch (error) {
    console.error('Failed to fetch borrow transactions:', error)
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
    const currentBorrows = await prisma.borrowtransaction.count({
      where: {
        userId: data.userId,
        status: 'ACTIVE',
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

    // Create borrow transaction
    const transaction = await prisma.borrowtransaction.create({
      data: {
        id: `bt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Generate unique ID
        userId: data.userId,
        bookId: bookCopy.bookId,
        bookCopyId: data.bookCopyId,
        borrowDate: new Date(),
        dueDate: dueDate,
        initialCondition: data.initialCondition as any,
        status: 'ACTIVE',
        librarianId: data.librarianId || null, // Optional field
        // notes: data.notes || null, // Temporarily commented until Prisma connection is fixed
      },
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
      },
    })

    // Update book copy status to BORROWED
    await prisma.bookcopy.update({
      where: { id: data.bookCopyId },
      data: { status: 'BORROWED' },
    })

    // Update book availability count
    await prisma.book.update({
      where: { id: bookCopy.bookId },
      data: { availableCopies: { decrement: 1 } },
    })

    return NextResponse.json(transaction)
  } catch (error) {
    console.error('Failed to create borrow transaction:', error)
    return NextResponse.json(
      { error: 'Failed to create borrow transaction' },
      { status: 500 }
    )
  }
}
