import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { BookConditionService } from '@/lib/services/book-condition-service'
import { borrowrequest_status } from '@prisma/client'
import { getEventBus, EVENT_NAMES } from '@/lib/event-bus'
import { NotificationService } from '@/lib/notification-service'

// Get specific borrow request
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: requestId } = await params

    console.log('Borrow Request API: Fetching request:', requestId)

    const borrowRequest = await prisma.borrowrequest.findUnique({
      where: { id: requestId },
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
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            studentPhoto: true
          }
        },
        processedByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    if (!borrowRequest) {
      return NextResponse.json(
        { success: false, error: { code: 'REQUEST_NOT_FOUND', message: 'Borrow request not found' } },
        { status: 404 }
      )
    }

    // Get available copies for this book
    const availableCopies = await prisma.bookcopy.findMany({
      where: {
        bookId: borrowRequest.bookId,
        status: 'AVAILABLE'
      },
      select: {
        id: true,
        copyNumber: true,
        condition: true,
        status: true
      }
    })

    const transformedRequest = {
      id: borrowRequest.id,
      bookId: borrowRequest.bookId,
      userId: borrowRequest.userId,
      bookTitle: borrowRequest.book.title,
      bookAuthor: borrowRequest.book.author,
      bookIsbn: borrowRequest.book.isbn,
      userFirstName: borrowRequest.user.firstName,
      userLastName: borrowRequest.user.lastName,
      userEmail: borrowRequest.user.email,
      userRole: borrowRequest.user.role,
      userPhoto: borrowRequest.user.studentPhoto,
      status: borrowRequest.status,
      requestDate: borrowRequest.requestDate,
      expectedReturnDate: borrowRequest.expectedReturnDate,
      processedDate: borrowRequest.processedDate,
      initialCondition: borrowRequest.initialCondition,
      conditionNotes: borrowRequest.conditionNotes,
      requestNotes: borrowRequest.requestNotes,
      processedBy: borrowRequest.processedBy,
      processedByName: borrowRequest.processedByUser ? 
        `${borrowRequest.processedByUser.firstName} ${borrowRequest.processedByUser.lastName}` : null,
      rejectionReason: borrowRequest.rejectionReason,
      availableCopies: availableCopies,
      daysSinceRequest: Math.floor((new Date().getTime() - new Date(borrowRequest.requestDate).getTime()) / (1000 * 60 * 60 * 24))
    }

    return NextResponse.json({
      success: true,
      data: transformedRequest
    })

  } catch (error) {
    console.error('Borrow Request API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'An error occurred while fetching the borrow request' 
        } 
      },
      { status: 500 }
    )
  }
}

// Process borrow request (approve/reject)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: requestId } = await params
    const body = await request.json()
    const { action, copyId, librarianId, rejectionReason, conditionNotes, initialCondition, expectedReturnDate } = body

    console.log('Borrow Request API: Processing request:', requestId, 'action:', action)

    if (!action) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'MISSING_REQUIRED_FIELDS', 
            message: 'action is required' 
          } 
        },
        { status: 400 }
      )
    }

    if (!['APPROVE', 'REJECT', 'MARK_READY', 'PROCESS'].includes(action.toUpperCase())) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'INVALID_ACTION', 
            message: 'action must be APPROVE, REJECT, MARK_READY, or PROCESS' 
          } 
        },
        { status: 400 }
      )
    }

    // Find the borrow request
    const borrowRequest = await prisma.borrowrequest.findUnique({
      where: { id: requestId },
      include: {
        book: true,
        user: true
      }
    })

    if (!borrowRequest) {
      return NextResponse.json(
        { success: false, error: { code: 'REQUEST_NOT_FOUND', message: 'Borrow request not found' } },
        { status: 404 }
      )
    }

    // Status validation will be handled per action below

    // Validate librarian exists unless using system automation
    let processedById = librarianId || 'system'
    if (processedById !== 'system') {
      const librarian = await prisma.user.findUnique({
        where: { id: processedById }
      })

      if (!librarian) {
        return NextResponse.json(
          { success: false, error: { code: 'LIBRARIAN_NOT_FOUND', message: 'Librarian not found' } },
          { status: 404 }
        )
      }
    }

    if (action.toUpperCase() === 'APPROVE') {
      if (borrowRequest.status !== borrowrequest_status.PENDING) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'REQUEST_NOT_PENDING', 
              message: 'Only PENDING requests can be approved' 
            } 
          },
          { status: 400 }
        )
      }
      // New behavior: only mark request as APPROVED; do NOT auto-borrow
      try {
        await prisma.borrowrequest.update({
          where: { id: requestId },
          data: {
            status: borrowrequest_status.APPROVED,
            processedDate: new Date(),
            processedBy: processedById === 'system' ? null : processedById
          }
        })

        console.log('Borrow Request API: Marked as APPROVED (no auto-borrow):', requestId)

        // Create notification for the user (mobile app)
        try {
          await prisma.notification.create({
            data: {
              type: 'borrow-request',
              title: '✅ Borrow Request Approved',
              message: `Your request to borrow "${borrowRequest.book.title}" has been approved. Please visit the library to complete the borrowing process.`,
              module: 'borrow-requests',
              submodule: 'request-approved',
              data: JSON.stringify({ 
                requestId: requestId, 
                userId: borrowRequest.userId,
                bookId: borrowRequest.bookId,
                bookTitle: borrowRequest.book.title
              }),
              target: 'user',
              timestamp: new Date(),
              read: false,
            },
          });
          console.log('✅ Created user notification for approved borrow request:', requestId);
        } catch (notifErr) {
          console.error('Failed to create user notification:', notifErr);
        }

        // Emit event for real-time updates
        try {
          const bus = getEventBus();
          bus.emit(EVENT_NAMES.NotificationCreated, {
            id: requestId,
            type: 'borrow-request',
            module: 'borrow-requests',
            target: 'user',
            userId: borrowRequest.userId,
            timestamp: new Date().toISOString(),
          });
          console.log('🔄 Emitted real-time event for borrow request approval');
        } catch (eventErr) {
          console.log('Event emit failed (non-fatal):', eventErr);
        }

        return NextResponse.json({
          success: true,
          message: 'Borrow request approved. Complete the borrowing in the Borrow Books tab.',
          data: {
            requestId: requestId,
            status: borrowrequest_status.APPROVED
          }
        })
      } catch (e: any) {
        console.error('Borrow Request API: Approval flagging error:', e)
        return NextResponse.json({
          success: false,
          error: {
            code: 'APPROVAL_FAILED',
            message: e?.message || 'Failed while approving request'
          }
        }, { status: 500 })
      }

    } else if (action.toUpperCase() === 'REJECT') {
      if (borrowRequest.status !== borrowrequest_status.PENDING) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'REQUEST_NOT_PENDING', 
              message: 'Only PENDING requests can be rejected' 
            } 
          },
          { status: 400 }
        )
      }
      // Reject the request
      await prisma.borrowrequest.update({
        where: { id: requestId },
        data: {
          status: borrowrequest_status.REJECTED,
          processedDate: new Date(),
          processedBy: (librarianId || 'system') === 'system' ? null : librarianId,
          rejectionReason: rejectionReason || 'Request rejected by librarian'
        }
      })

      console.log('Borrow Request API: Successfully rejected request:', requestId)

      // Create notification for the user (mobile app)
      try {
        await prisma.notification.create({
          data: {
            type: 'borrow-request',
            title: '❌ Borrow Request Rejected',
            message: `Your request to borrow "${borrowRequest.book.title}" has been rejected. Reason: ${rejectionReason || 'Request rejected by librarian'}`,
            module: 'borrow-requests',
            submodule: 'request-rejected',
            data: JSON.stringify({ 
              requestId: requestId, 
              userId: borrowRequest.userId,
              bookId: borrowRequest.bookId,
              bookTitle: borrowRequest.book.title,
              rejectionReason: rejectionReason || 'Request rejected by librarian'
            }),
            target: 'user',
            timestamp: new Date(),
            read: false,
          },
        });
        console.log('✅ Created user notification for rejected borrow request:', requestId);
      } catch (notifErr) {
        console.error('Failed to create user notification:', notifErr);
      }

      // Emit event for real-time updates
      try {
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id: requestId,
          type: 'borrow-request',
          module: 'borrow-requests',
          target: 'user',
          userId: borrowRequest.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time event for borrow request rejection');
      } catch (eventErr) {
        console.log('Event emit failed (non-fatal):', eventErr);
      }

      return NextResponse.json({
        success: true,
        message: 'Borrow request rejected successfully',
        data: {
          requestId: requestId,
          status: borrowrequest_status.REJECTED,
          rejectionReason: rejectionReason || 'Request rejected by librarian'
        }
      })
    } else if (action.toUpperCase() === 'MARK_READY') {
      // Mark approved request as ready for pickup
      if (borrowRequest.status !== borrowrequest_status.APPROVED) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'REQUEST_NOT_APPROVED', 
              message: 'Only APPROVED requests can be marked as ready for pickup' 
            } 
          },
          { status: 400 }
        )
      }

      await prisma.borrowrequest.update({
        where: { id: requestId },
        data: {
          status: 'READY_FOR_PICKUP' as any,
          processedDate: new Date(),
          processedBy: processedById === 'system' ? null : processedById
        }
      })

      console.log('Borrow Request API: Marked as READY_FOR_PICKUP:', requestId)

      // Create notification for the user (mobile app)
      try {
        await prisma.notification.create({
          data: {
            type: 'borrow-request',
            title: '📚 Book Ready for Pickup',
            message: `Your book "${borrowRequest.book.title}" is now ready for pickup. Please visit the library to collect it.`,
            module: 'borrow-requests',
            submodule: 'ready-for-pickup',
            data: JSON.stringify({ 
              requestId: requestId, 
              userId: borrowRequest.userId,
              bookId: borrowRequest.bookId,
              bookTitle: borrowRequest.book.title
            }),
            target: 'user',
            timestamp: new Date(),
            read: false,
          },
        });
        console.log('✅ Created user notification for ready-for-pickup borrow request:', requestId);
      } catch (notifErr) {
        console.error('Failed to create user notification:', notifErr);
      }

      // Emit event for real-time updates - emit both notification and module update events
      try {
        const bus = getEventBus();
        // Emit notification event for SSE
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id: requestId,
          type: 'borrow-request',
          module: 'borrow-requests',
          target: 'user',
          userId: borrowRequest.userId,
          timestamp: new Date().toISOString(),
        });
        // Also emit a module update event to trigger immediate refresh
        bus.emit('borrow-request-updated', {
          requestId: requestId,
          status: 'READY_FOR_PICKUP',
          userId: borrowRequest.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time events for ready-for-pickup');
      } catch (eventErr) {
        console.log('Event emit failed (non-fatal):', eventErr);
      }

      return NextResponse.json({
        success: true,
        message: 'Book marked as ready for pickup',
        data: {
          requestId: requestId,
          status: 'READY_FOR_PICKUP'
        }
      })
    } else if (action.toUpperCase() === 'PROCESS') {
      // Process approved/ready-for-pickup request into a borrow transaction
      // Validate request status - allow processing from APPROVED or READY_FOR_PICKUP
      if (borrowRequest.status !== 'APPROVED' && borrowRequest.status !== 'READY_FOR_PICKUP' as any) {
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: 'REQUEST_NOT_READY', 
              message: 'Request must be APPROVED or READY_FOR_PICKUP before processing.' 
            } 
          },
          { status: 400 }
        )
      }

      // Find available copy - either the specified one or auto-select
      let bookCopy
      if (copyId) {
        // Use specified copy
        bookCopy = await prisma.bookcopy.findFirst({
          where: { id: copyId, bookId: borrowRequest.bookId }
        })

        if (!bookCopy) {
          return NextResponse.json(
            { success: false, error: { code: 'COPY_NOT_FOUND', message: 'Book copy not found for this book' } },
            { status: 404 }
          )
        }

        if (bookCopy.status !== 'AVAILABLE') {
          return NextResponse.json(
            { success: false, error: { code: 'COPY_UNAVAILABLE', message: 'Selected copy is not available' } },
            { status: 409 }
          )
        }
      } else {
        // Auto-select first available copy
        bookCopy = await prisma.bookcopy.findFirst({
          where: { 
            bookId: borrowRequest.bookId,
            status: 'AVAILABLE'
          },
          orderBy: { copyNumber: 'asc' } // Select the lowest copy number
        })

        if (!bookCopy) {
          return NextResponse.json(
            { success: false, error: { code: 'NO_AVAILABLE_COPIES', message: 'No available copies found for this book' } },
            { status: 409 }
          )
        }
      }

      // Determine due date
      let dueDate: Date
      if (expectedReturnDate) {
        dueDate = new Date(expectedReturnDate)
      } else if (borrowRequest.expectedReturnDate) {
        dueDate = new Date(borrowRequest.expectedReturnDate)
      } else {
        const now = new Date()
        // default 14 days if none provided
        dueDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
      }

      // Determine initial condition (librarian assessment input wins, fallback to current copy condition)
      const finalInitialCondition = initialCondition || (bookCopy as any).condition || 'GOOD'

      // Transaction: create borrowtransaction, update copy, update request, update condition
      // Use increased timeout (15 seconds) to handle all operations
      let borrowTransaction
      try {
        borrowTransaction = await prisma.$transaction(async (tx) => {
          console.log('Creating borrow transaction for request:', requestId)
          
          // First, get the book ID and condition from the copy (optimized query)
          const copyWithBook = await tx.bookcopy.findUnique({
            where: { id: bookCopy.id },
            select: { bookId: true, condition: true }
          })

          if (!copyWithBook) {
            throw new Error('Book copy not found')
          }

          const previousCondition = copyWithBook.condition

          // Create borrow transaction
          const created = await tx.borrowtransaction.create({
            data: {
              id: `borrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              userId: borrowRequest.userId,
              bookId: borrowRequest.bookId,
              bookCopyId: bookCopy.id,
              borrowDate: new Date(),
              dueDate: dueDate,
              initialCondition: finalInitialCondition,
              status: 'ACTIVE', // Set initial status
              librarianId: processedById === 'system' ? null : processedById
            },
            include: {
              book: { select: { id: true, title: true, author: true, isbn: true } },
              bookcopy: { select: { id: true, copyNumber: true, condition: true } }
            }
          })

          // Update book copy status and condition in one operation
          console.log('Updating book copy status to BORROWED:', bookCopy.id)
          await tx.bookcopy.update({ 
            where: { id: bookCopy.id }, 
            data: { 
              status: 'BORROWED',
              condition: finalInitialCondition,
              lastUpdated: new Date()
            } 
          })

          // Update condition history only if condition changed (optimize by checking first)
          if (previousCondition !== finalInitialCondition) {
            console.log('Recording condition change:', previousCondition, '->', finalInitialCondition)
            await tx.conditionchange.create({
              data: {
                id: `cc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                bookCopyId: bookCopy.id,
                date: new Date(),
                previousCondition: previousCondition,
                newCondition: finalInitialCondition,
                reason: 'Condition assessed during borrowing',
                librarianId: processedById === 'system' ? null : processedById,
                notes: conditionNotes || 'Assessed during processing of approved borrow request'
              }
            })
          }

          // Update borrow request status (critical - must be in transaction)
          console.log('Updating borrow request status to COMPLETED:', requestId)
          await tx.borrowrequest.update({
            where: { id: requestId },
            data: {
              status: borrowrequest_status.COMPLETED,
              processedDate: new Date(),
              processedBy: processedById === 'system' ? null : processedById
            }
          })

          console.log('Transaction completed successfully')
          return created
        }, {
          maxWait: 10000, // Maximum time to wait for a transaction slot (10 seconds)
          timeout: 20000, // Maximum time the transaction can run (20 seconds)
        })
      } catch (txError: any) {
        console.error('Transaction error:', txError)
        // Provide more detailed error information
        const errorMessage = txError?.message || 'Failed to create borrow transaction'
        const errorCode = txError?.code || 'TRANSACTION_FAILED'
        
        // Check for specific Prisma transaction errors
        if (errorMessage.includes('Transaction not found') || errorMessage.includes('disconnecting')) {
          return NextResponse.json(
            { 
              success: false, 
              error: { 
                code: 'DATABASE_CONNECTION_ERROR', 
                message: 'Database connection issue. Please try again.',
                details: 'The transaction could not be completed due to a database connection problem.'
              } 
            },
            { status: 500 }
          )
        }
        
        // Check for transaction timeout errors
        if (errorMessage.includes('Transaction already closed') || errorMessage.includes('expired transaction') || errorMessage.includes('timeout')) {
          return NextResponse.json(
            { 
              success: false, 
              error: { 
                code: 'TRANSACTION_TIMEOUT', 
                message: 'The operation took too long to complete. Please try again.',
                details: 'The transaction timed out. This may happen during high load. Please retry the operation.'
              } 
            },
            { status: 500 }
          )
        }
        
        return NextResponse.json(
          { 
            success: false, 
            error: { 
              code: errorCode, 
              message: errorMessage,
              details: txError?.meta || undefined
            } 
          },
          { status: 500 }
        )
      }

      // Update book overall condition outside transaction (non-critical, can be async)
      // This is done outside the transaction to avoid timeout issues
      try {
        const allCopies = await prisma.bookcopy.findMany({
          where: { bookId: borrowRequest.bookId },
          select: { condition: true }
        })

        if (allCopies.length > 0) {
          const conditionScores = allCopies.map((copy: { condition: any }) => {
            const scores: Record<string, number> = { 'EXCELLENT': 5, 'GOOD': 4, 'FAIR': 3, 'POOR': 2, 'DAMAGED': 1 }
            return scores[copy.condition] || 3
          })

          const averageScore = conditionScores.reduce((a: number, b: number) => a + b, 0) / conditionScores.length

          let overallCondition = 'FAIR'
          if (averageScore >= 4.5) overallCondition = 'EXCELLENT'
          else if (averageScore >= 3.5) overallCondition = 'GOOD'
          else if (averageScore >= 2.5) overallCondition = 'FAIR'
          else if (averageScore >= 1.5) overallCondition = 'POOR'
          else overallCondition = 'DAMAGED'

          await prisma.book.update({
            where: { id: borrowRequest.bookId },
            data: { condition: overallCondition }
          })
          
          console.log('Updated book overall condition to:', overallCondition)
        }
      } catch (conditionUpdateError) {
        console.warn('Failed to update book overall condition (non-critical):', conditionUpdateError)
        // Don't fail the request if condition update fails - it's not critical
      }

      // Create notification for the user (mobile app)
      try {
        await prisma.notification.create({
          data: {
            type: 'borrow-request',
            title: '✅ Book Borrowed Successfully',
            message: `Your borrow request for "${borrowRequest.book.title}" has been processed. The book is now borrowed.`,
            module: 'borrow-requests',
            submodule: 'request-completed',
            data: JSON.stringify({ 
              requestId: requestId, 
              userId: borrowRequest.userId,
              bookId: borrowRequest.bookId,
              bookTitle: borrowRequest.book.title,
              transactionId: borrowTransaction.id
            }),
            target: 'user',
            timestamp: new Date(),
            read: false,
          },
        });
        console.log('✅ Created user notification for completed borrow request:', requestId);
      } catch (notifErr) {
        console.error('Failed to create user notification:', notifErr);
      }

      // Emit event for real-time updates
      try {
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id: requestId,
          type: 'borrow-request',
          module: 'borrow-requests',
          target: 'user',
          userId: borrowRequest.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time event for borrow request completion');
      } catch (eventErr) {
        console.log('Event emit failed (non-fatal):', eventErr);
      }

      return NextResponse.json({
        success: true,
        message: 'Borrow request processed into a borrow transaction',
        data: {
          requestId,
          status: borrowrequest_status.COMPLETED,
          transaction: {
            id: borrowTransaction.id,
            bookId: borrowTransaction.bookId,
            bookCopyId: borrowTransaction.bookCopyId,
            borrowDate: borrowTransaction.borrowDate,
            dueDate: borrowTransaction.dueDate
          }
        }
      })
    }

  } catch (error) {
    console.error('Borrow Request API Error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'An error occurred while processing the borrow request' 
        } 
      },
      { status: 500 }
    )
  }
}
