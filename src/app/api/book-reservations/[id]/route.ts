import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { NotificationService } from "@/lib/notification-service";
import { getEventBus, EVENT_NAMES } from "@/lib/event-bus";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, notes, librarianId } = body;

    if (!status) {
      return NextResponse.json(
        { error: "Missing required field: status" },
        { status: 400 }
      );
    }

    // Validate librarianId if provided (it's optional but must be valid if provided)
    let validLibrarianId: string | null = null;
    if (librarianId && librarianId !== "current_librarian" && librarianId !== "system") {
      // Check if librarian exists
      const librarian = await prisma.user.findUnique({
        where: { id: librarianId },
        select: { id: true, role: true }
      });

      if (!librarian) {
        return NextResponse.json(
          { 
            success: false,
            error: "Invalid librarian ID",
            code: "INVALID_LIBRARIAN_ID",
            details: "The provided librarian ID does not exist in the database."
          },
          { status: 400 }
        );
      }

      // Optionally check if user is a librarian
      if (librarian.role !== "LIBRARIAN") {
        console.warn(`User ${librarianId} is not a librarian but attempting to process reservation`);
        // Allow it but log a warning
      }

      validLibrarianId = librarianId;
    }
    // If librarianId is null, undefined, "current_librarian", or "system", set to null

    // Get the reservation with book details for any status update
    const reservation = await prisma.bookreservation.findUnique({
      where: { id },
      include: {
        book: {
          include: {
            bookcopy: {
              include: {
                borrowtransaction: {
                  where: { status: "ACTIVE" },
                  orderBy: { borrowDate: "desc" },
                  take: 1,
                },
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reservation not found" },
        { status: 404 }
      );
    }

    // Handle different status updates
    if (status.toUpperCase() === "READY") {
      // Check if book has available copies
      const availableCopies = reservation.book.bookcopy.filter(copy => copy.status === "AVAILABLE");
      
      // Check if ALL copies are currently borrowed
      const borrowedCopies = reservation.book.bookcopy.filter(copy => copy.status === "BORROWED");
      const allCopiesBorrowed = reservation.book.bookcopy.length > 0 && 
                                 borrowedCopies.length === reservation.book.bookcopy.length;
      
      if (allCopiesBorrowed) {
        // All copies are borrowed - cannot approve reservation
        return NextResponse.json(
          {
            success: false,
            error: "Book still borrowed",
            message: "Cannot approve reservation. All copies of this book are currently borrowed by other users.",
            code: "ALL_COPIES_BORROWED",
            details: {
              totalCopies: reservation.book.bookcopy.length,
              borrowedCopies: borrowedCopies.length,
              availableCopies: 0
            }
          },
          { status: 400 }
        );
      }
      
      if (availableCopies.length === 0) {
        // Book is not available (but not all copies are borrowed - might be reserved, lost, etc.)
        // We can still approve the reservation and queue it
        const updatedReservation = await prisma.bookreservation.update({
          where: { id },
          data: {
            status: "ACTIVE", // Changed from READY to ACTIVE for queued reservations
            librarianId: validLibrarianId,
            librarianNotes: notes,
            updated_at: new Date(),
          },
        });

        // Create notification for approved reservation (user-specific)
        try {
          await NotificationService.createNotification({
            type: 'reservation',
            title: '📚 Reservation Approved!',
            message: `Your reservation for "${reservation.book.title}" has been approved and is queued. You'll be notified when it's ready for pickup.`,
            module: 'reservations',
            submodule: 'reservation-approved',
            data: {
              reservationId: updatedReservation.id,
              bookId: reservation.book.id,
              userId: reservation.user.id,
              bookTitle: reservation.book.title,
              bookAuthor: reservation.book.author
            },
            target: 'user' // Only for the user
          });
        } catch (notifError) {
          console.error('Failed to create notification for reservation approval (non-critical):', notifError);
          // Don't fail the main operation if notification creation fails
        }

        // Emit event for real-time updates
        try {
          const bus = getEventBus();
          bus.emit(EVENT_NAMES.NotificationCreated, {
            id: updatedReservation.id,
            type: 'reservation',
            module: 'reservations',
            target: 'user',
            userId: reservation.userId,
            timestamp: new Date().toISOString(),
          });
          console.log('🔄 Emitted real-time event for reservation approval (queued)');
        } catch (eventErr) {
          console.log('Event emit failed (non-fatal):', eventErr);
        }

        return NextResponse.json({
          success: true,
          message: "Reservation approved and queued. User will be notified when book becomes available.",
          data: {
            reservation: updatedReservation,
            bookTitle: reservation.book.title,
            availableCopies: 0,
            totalCopies: reservation.book.bookcopy.length,
            queued: true,
            user: reservation.user
          }
        });
      } else {
        // Book is available, can be marked as READY for immediate pickup
        const updatedReservation = await prisma.bookreservation.update({
          where: { id },
          data: {
            status: "READY",
            librarianId: validLibrarianId,
            librarianNotes: notes,
            fulfilledDate: new Date(),
            updated_at: new Date(),
          },
        });

        // Create notification for ready reservation (user-specific)
        try {
          await NotificationService.createNotification({
            type: 'reservation',
            title: '📚 Your Reserved Book is Ready!',
            message: `"${reservation.book.title}" by ${reservation.book.author} is now available for pickup. Please visit the library within 7 days.`,
            module: 'reservations',
            submodule: 'reservation-ready',
            data: {
              reservationId: updatedReservation.id,
              bookId: reservation.book.id,
              userId: reservation.user.id,
              bookTitle: reservation.book.title,
              bookAuthor: reservation.book.author
            },
            target: 'user' // Only for the user
          });
        } catch (notifError) {
          console.error('Failed to create notification for reservation ready (non-critical):', notifError);
          // Don't fail the main operation if notification creation fails
        }

        // Emit event for real-time updates
        try {
          const bus = getEventBus();
          bus.emit(EVENT_NAMES.NotificationCreated, {
            id: updatedReservation.id,
            type: 'reservation',
            module: 'reservations',
            target: 'user',
            userId: reservation.userId,
            timestamp: new Date().toISOString(),
          });
          console.log('🔄 Emitted real-time event for reservation ready');
        } catch (eventErr) {
          console.log('Event emit failed (non-fatal):', eventErr);
        }

        return NextResponse.json({
          success: true,
          message: "Reservation approved and ready for pickup.",
          data: {
            reservation: updatedReservation,
            bookTitle: reservation.book.title,
            availableCopies: availableCopies.length,
            totalCopies: reservation.book.bookcopy.length,
            queued: false,
            user: reservation.user
          }
        });
      }
    }

    // Handle other status updates (REJECT, CANCELLED, etc.)
    const updatedReservation = await prisma.bookreservation.update({
      where: { id },
      data: {
        status: status.toUpperCase(),
        librarianId: validLibrarianId,
        librarianNotes: notes,
        updated_at: new Date(),
        ...(status.toUpperCase() === "CANCELLED" && { cancelledDate: new Date() }),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            availableCopies: true,
            totalCopies: true,
          },
        },
      },
    });

    // Create notification for rejected reservation (user-specific)
    if (status.toUpperCase() === "REJECTED") {
      try {
        await NotificationService.createNotification({
          type: 'reservation',
          title: '❌ Reservation Rejected',
          message: `Your reservation for "${reservation.book.title}" has been rejected. ${notes ? `Reason: ${notes}` : ''}`,
          module: 'reservations',
          submodule: 'reservation-rejected',
          data: {
            reservationId: updatedReservation.id,
            bookId: reservation.book.id,
            userId: reservation.user.id,
            bookTitle: reservation.book.title,
            bookAuthor: reservation.book.author,
            reason: notes
          },
          target: 'user' // Only for the user
        });
      } catch (notifError) {
        console.error('Failed to create notification for reservation rejection (non-critical):', notifError);
        // Don't fail the main operation if notification creation fails
      }

      // Emit event for real-time updates
      try {
        const bus = getEventBus();
        bus.emit(EVENT_NAMES.NotificationCreated, {
          id: updatedReservation.id,
          type: 'reservation',
          module: 'reservations',
          target: 'user',
          userId: reservation.userId,
          timestamp: new Date().toISOString(),
        });
        console.log('🔄 Emitted real-time event for reservation rejection');
      } catch (eventErr) {
        console.log('Event emit failed (non-fatal):', eventErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Reservation updated successfully",
      data: updatedReservation
    });
  } catch (error: any) {
    console.error("Error updating book reservation:", error);
    
    // Provide more detailed error information
    const errorMessage = error?.message || "Failed to update book reservation";
    const errorCode = error?.code || "RESERVATION_UPDATE_FAILED";
    
    // Check for specific Prisma errors
    if (errorMessage.includes("Record to update not found")) {
      return NextResponse.json(
        { 
          success: false,
          error: "Reservation not found",
          code: "RESERVATION_NOT_FOUND",
          details: "The reservation may have been deleted or does not exist."
        },
        { status: 404 }
      );
    }
    
    if (errorMessage.includes("Unique constraint")) {
      return NextResponse.json(
        { 
          success: false,
          error: "Duplicate reservation",
          code: "DUPLICATE_RESERVATION",
          details: "A reservation for this book already exists for this user."
        },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: errorMessage,
        code: errorCode,
        details: error?.meta || "An unexpected error occurred while updating the reservation."
      },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const reservation = await prisma.bookreservation.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
            availableCopies: true,
            totalCopies: true,
          },
          include: {
            bookcopy: {
              where: {
                OR: [
                  { status: 'AVAILABLE' },
                  { status: 'RESERVED', reservationId: id }
                ]
              },
              select: {
                id: true,
                copyNumber: true,
                status: true,
                condition: true,
                reservationId: true,
              },
              take: 1,
            },
          },
        },
      },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Book reservation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(reservation);
  } catch (error) {
    console.error("Error fetching book reservation:", error);
    return NextResponse.json(
      { error: "Failed to fetch book reservation" },
      { status: 500 }
    );
  }
}
