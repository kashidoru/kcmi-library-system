import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ensureRenewalTable, jsonError } from '../../../../../../_shared/renewal-utils'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; bookId: string } }
) {
  try {
    await ensureRenewalTable()

    const { id: userId, bookId } = params
    const body = await request.json().catch(() => ({}))
    const copyId: string | undefined = body.copyId
    const reason: string | undefined = body.reason
    const notes: string | undefined = body.notes

    if (!copyId) return jsonError(400, 'MISSING_COPY_ID', 'copyId is required')

    const borrow = await prisma.borrowtransaction.findFirst({
      where: { userId, bookId, bookCopyId: copyId, returnDate: null },
      include: { book: true, bookcopy: true },
    })
    if (!borrow) return jsonError(404, 'BORROW_NOT_FOUND', 'No active borrow found for this book copy')

    const now = new Date()
    if (borrow.dueDate && borrow.dueDate < now) return jsonError(400, 'OVERDUE_BOOK', 'Cannot renew overdue book')

    // Get user role to determine renewal timing
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    // Check renewal timing based on user role
    if (borrow.dueDate) {
      const daysUntilDue = Math.ceil((borrow.dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      
      let canRenew = false;
      let renewalThreshold = 1; // Default fallback
      
      if (user?.role === 'STUDENT') {
        // Students can renew 2 days before due date
        canRenew = daysUntilDue <= 2 && daysUntilDue >= 0;
        renewalThreshold = 2;
      } else if (user?.role === 'TEACHER') {
        // Teachers can renew at half the renewal period before due date
        const renewalPeriod = 120; // 120 days for teachers
        const halfPeriod = Math.ceil(renewalPeriod / 2); // 60 days
        canRenew = daysUntilDue <= halfPeriod && daysUntilDue >= 0;
        renewalThreshold = halfPeriod;
      } else {
        // Default to student rules
        canRenew = daysUntilDue <= 2 && daysUntilDue >= 0;
        renewalThreshold = 2;
      }
      
      if (!canRenew) {
        return jsonError(400, 'TOO_EARLY_TO_RENEW', `Cannot renew yet. You can only renew when the book is due within ${renewalThreshold} days (currently ${daysUntilDue} days remaining).`)
      }
    }

    // Check if the book copy is reserved by another user
    if (borrow.bookcopy?.reservedBy && borrow.bookcopy.reservedBy !== userId) {
      return jsonError(409, 'RESERVATION_CONFLICT', 'Cannot renew: Book copy is reserved by another user')
    }

    // Check if there are any active reservations for this book by other users
    const activeReservations = await prisma.bookreservation.findMany({
      where: {
        bookId: borrow.bookId,
        status: {
          in: ['ACTIVE', 'READY']
        },
        userId: {
          not: userId // Exclude current user's own reservations
        }
      },
      select: {
        id: true,
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    })

    if (activeReservations.length > 0) {
      const reservedBy = activeReservations[0].user
      const reservedByName = `${reservedBy.firstName} ${reservedBy.lastName}`
      return jsonError(409, 'RESERVATION_CONFLICT', `Cannot renew: This book is reserved by ${reservedByName}. Please return the book so they can borrow it.`)
    }

    const dup: any[] = await prisma.$queryRawUnsafe(
      `SELECT id FROM renewal_request WHERE borrowTransactionId = ? AND status = 'PENDING' LIMIT 1`,
      borrow.id
    )
    if (dup?.length) return jsonError(400, 'REQUEST_EXISTS', 'Renewal request already pending')

    // Calculate renewal period based on user role (user already fetched above)
    let extensionDays = 14; // Default fallback
    if (user?.role === 'STUDENT') {
      extensionDays = 3; // Students: +3 days
    } else if (user?.role === 'TEACHER') {
      extensionDays = 120; // Teachers: ~1 semester (~4 months)
    }

    const requestedDueDate = new Date((borrow.dueDate ?? now).getTime() + extensionDays * 24 * 60 * 60 * 1000)
    const requestId = `rr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

    await prisma.$executeRawUnsafe(
      `INSERT INTO renewal_request (id, borrowTransactionId, userId, bookId, bookCopyId, currentDueDate, requestedDueDate, reason, notes, status, requestDate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      requestId, borrow.id, userId, bookId, copyId, (borrow.dueDate ?? now), requestedDueDate, (reason || 'Extension requested'), (notes || ''), new Date()
    )

    // Create notification for new renewal request
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { firstName: true, lastName: true, role: true }
      });

      if (user) {
        await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/notifications`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'info',
            title: 'New Renewal Request',
            message: `${user.firstName} ${user.lastName} has requested to renew "${borrow.book.title}"`,
            module: 'renewal-requests',
            submodule: 'requests',
            target: 'admin',
            data: {
              requestId: requestId,
              userId: userId,
              bookId: bookId,
              copyId: copyId,
              borrowerName: `${user.firstName} ${user.lastName}`,
              bookTitle: borrow.book.title,
              currentDueDate: borrow.dueDate,
              requestedDueDate: requestedDueDate,
              extensionDays: extensionDays
            }
          })
        });
      }
    } catch (notificationError) {
      console.error('Failed to create renewal notification:', notificationError);
      // Don't fail the renewal request if notification fails
    }

    return NextResponse.json({
      success: true,
      data: {
        requestId,
        status: 'PENDING',
        currentDueDate: (borrow.dueDate ?? now),
        requestedDueDate,
        message: `Renewal request submitted for librarian approval (${extensionDays} days extension)`,
      }
    })

  } catch (error) {
    console.error('Mobile Renew API Error:', error)
    return jsonError(500, 'INTERNAL_ERROR', 'Internal server error')
  }
}
