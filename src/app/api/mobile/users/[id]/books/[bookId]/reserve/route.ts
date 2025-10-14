import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { NotificationService } from '@/lib/notification-service'

export async function POST(
  request: Request,
  { params }: { params: { id: string; bookId: string } }
) {
  try {
    const { id: userId, bookId } = params
    const body = await request.json()
    const { expectedReturnDate, initialCondition, conditionNotes } = body

    console.log('Mobile Reserve API: User', userId, 'reserving book', bookId, '- Schema updated')
    console.log('Mobile Reserve API: Request body:', { expectedReturnDate, initialCondition, conditionNotes })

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

    // Condition fields are now optional - will be set by backend during processing
    // Validate condition value only if provided
    if (initialCondition) {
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

    // Validate book exists and get all copies with their current status
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        bookcopy: true // Get ALL copies, not just available ones
      }
    })

    if (!book) {
      return NextResponse.json(
        { success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } },
        { status: 404 }
      )
    }

    // Calculate actual availability from copy statuses (not cached field)
    const bookCopies = book.bookcopy || []
    const availableCopies = bookCopies.filter(copy => copy.status === 'AVAILABLE').length
    const totalCopies = bookCopies.length

    console.log(`Mobile Reserve API: Book ${bookId} - Total copies: ${totalCopies}, Available copies: ${availableCopies}, Cached availableCopies: ${book.availableCopies}`)
    console.log(`Mobile Reserve API: Book copies data:`, bookCopies.map(copy => ({ id: copy.id, status: copy.status })))
    console.log(`Mobile Reserve API: Available copies filter result:`, bookCopies.filter(copy => copy.status === 'AVAILABLE'))
    console.log(`Mobile Reserve API: All copy statuses:`, bookCopies.map(copy => copy.status))

    // Check if book has available copies (no reservation needed if any copies are available)
    if (availableCopies > 0) {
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
          in: ['ACTIVE', 'READY']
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
    console.log('Mobile Reserve API: About to create reservation with data:', {
      id: `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      bookId: bookId,
      userId: userId,
      expectedReturnDate: new Date(expectedReturnDate),
      expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      priority: 1,
      status: 'ACTIVE',
      initialCondition: initialCondition || null,
      conditionNotes: conditionNotes || null
    })
    
    const reservation = await prisma.bookreservation.create({
      data: {
        id: `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        bookId: bookId,
        userId: userId,
        expectedReturnDate: new Date(expectedReturnDate),
        expiryDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        priority: 1, // Default priority
        status: 'ACTIVE',
        initialCondition: initialCondition || null, // Optional - will be set by backend during processing
        conditionNotes: conditionNotes || null // Optional - will be set by backend during processing
      }
    })
    
    console.log('Mobile Reserve API: Reservation created successfully:', reservation.id)

    // Get book details separately
    const bookDetails = await prisma.book.findUnique({
      where: { id: bookId },
      select: {
        id: true,
        title: true,
        author: true,
        isbn: true
      }
    })

    console.log('Mobile Reserve API: Successfully created reservation', reservation.id, 'for user', userId)

    // Get user details for notifications (optional - don't fail if this fails)
    let userDetails = null
    try {
      userDetails = await prisma.user.findUnique({
        where: { id: userId },
        select: { firstName: true, lastName: true, email: true }
      })
    } catch (userError) {
      console.warn('Warning: Could not fetch user details for notifications:', userError)
    }

    // Create notification for user (reservation created) - don't fail if this fails
    try {
      await NotificationService.createNotification({
        type: 'reservation',
        title: '📚 Reservation Created',
        message: `Your reservation for "${bookDetails?.title}" has been created and is pending librarian approval.`,
        module: 'reservations',
        submodule: 'reservation-created',
        data: {
          reservationId: reservation.id,
          bookId: bookId,
          userId: userId,
          bookTitle: bookDetails?.title,
          bookAuthor: bookDetails?.author
        },
        target: 'user' // Only for the user
      })
      console.log('✅ User notification created successfully')
    } catch (notificationError) {
      console.warn('Warning: Could not create user notification:', notificationError)
    }

    // Create notification for librarians (new reservation) - don't fail if this fails
    try {
      await NotificationService.createNotification({
        type: 'reservation',
        title: 'New Book Reservation',
        message: `${userDetails?.firstName || 'User'} ${userDetails?.lastName || ''} reserved "${bookDetails?.title}"`,
        module: 'reservations',
        submodule: 'new-reservation',
        data: {
          reservationId: reservation.id,
          bookId: bookId,
          userId: userId,
          bookTitle: bookDetails?.title,
          bookAuthor: bookDetails?.author
        },
        target: 'admin' // Only for librarians
      })
      console.log('✅ Admin notification created successfully')
    } catch (notificationError) {
      console.warn('Warning: Could not create admin notification:', notificationError)
    }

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
    console.error('Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : 'Unknown'
    })
    
    // Check if it's a known error type
    if (error instanceof Error) {
      if (error.message.includes('Unique constraint')) {
        return NextResponse.json(
          { success: false, error: { code: 'DUPLICATE_RESERVATION', message: 'You already have a reservation for this book' } },
          { status: 400 }
        )
      }
      if (error.message.includes('User not found')) {
        return NextResponse.json(
          { success: false, error: { code: 'USER_NOT_FOUND', message: 'User not found' } },
          { status: 404 }
        )
      }
      if (error.message.includes('Book not found')) {
        return NextResponse.json(
          { success: false, error: { code: 'BOOK_NOT_FOUND', message: 'Book not found' } },
          { status: 404 }
        )
      }
    }
    
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
