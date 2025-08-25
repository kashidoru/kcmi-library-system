import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; bookId: string }> }
) {
  try {
    const { id: userId, bookId } = await params
    const body = await request.json()
    const { expectedReturnDate, initialCondition, conditionNotes } = body

    console.log('Mobile Reserve API: User', userId, 'reserving book', bookId)

    // Validate required fields
    if (!expectedReturnDate) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUIRED_FIELD', 
            message: 'expectedReturnDate is required for book reservations' 
          } 
        },
        { status: 400 }
      )
    }

    if (!initialCondition) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUIRED_FIELD', 
            message: 'initialCondition is required for book reservations' 
          } 
        },
        { status: 400 }
      )
    }

    // Validate condition value
    const validConditions = ['EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED']
    if (!validConditions.includes(initialCondition)) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'INVALID_CONDITION_VALUE', 
            message: 'Invalid condition value. Must be one of: EXCELLENT, GOOD, FAIR, POOR, DAMAGED' 
          } 
        },
        { status: 400 }
      )
    }

    // Validate user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
        { status: 404 }
      )
    }

    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { success: false, error: { code: 'USER_INACTIVE', message: 'User account is not active' } },
        { status: 403 }
      )
    }

    // Validate book exists
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        bookcopy: {
          where: {
            status: 'AVAILABLE'
          }
        }
      }
    })

    if (!book) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } },
        { status: 404 }
      )
    }

    // Check if book has available copies (no reservation needed if all copies are available)
    if (book.availableCopies >= book.totalCopies) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'BOOK_AVAILABLE', 
            message: 'Book has available copies - no reservation needed' 
          } 
        },
        { status: 400 }
      )
    }

    // Check if user already has an active reservation for this book
    const existingReservation = await prisma.bookreservation.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        status: {
          in: ['PENDING', 'ACTIVE']
        }
      }
    })

    if (existingReservation) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'DUPLICATE_RESERVATION', 
            message: 'User already has a reservation for this book' 
          } 
        },
        { status: 400 }
      )
    }

    // Check if user has overdue books
    const overdueBooks = await prisma.borrowtransaction.findMany({
      where: {
        userId: userId,
        returnDate: null,
        dueDate: { lt: new Date() }
      }
    })

    if (overdueBooks.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'OVERDUE_BOOKS', 
            message: 'Cannot reserve: You have overdue books' 
          } 
        },
        { status: 400 }
      )
    }

    // Check if user already has this book borrowed
    const activeBorrow = await prisma.borrowtransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        returnDate: null
      }
    })

    if (activeBorrow) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'ALREADY_BORROWED', 
            message: 'Cannot reserve: You already have this book borrowed' 
          } 
        },
        { status: 400 }
      )
    }

    // Create reservation
    const reservation = await prisma.bookreservation.create({
      data: {
        id: `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        bookId: bookId,
        userId: userId,
        expectedReturnDate: new Date(expectedReturnDate),
        status: 'PENDING',
        initialCondition: initialCondition,
        conditionNotes: conditionNotes || null
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true
          }
        }
      }
    })

    console.log('Mobile Reserve API: Successfully created reservation', reservation.id, 'for user', userId)

    return NextResponse.json({
      success: true,
      message: 'Book reserved successfully',
      data: {
        reservationId: reservation.id,
        bookId: reservation.bookId,
        userId: reservation.userId,
        reservationDate: reservation.reservationDate,
        expectedReturnDate: reservation.expectedReturnDate,
        status: reservation.status,
        initialCondition: reservation.initialCondition,
        conditionNotes: reservation.conditionNotes
      }
    })

  } catch (error) {
    console.error('Mobile Reserve API Error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
