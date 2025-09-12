import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { status, notes, librarianId } = body;

    if (!status || !librarianId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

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
      
      if (availableCopies.length === 0) {
        // Book is not available, but we can still approve the reservation
        // It will be queued and notified when available
        const updatedReservation = await prisma.bookreservation.update({
          where: { id },
          data: {
            status: "ACTIVE", // Changed from READY to ACTIVE for queued reservations
            librarianId,
            librarianNotes: notes,
            updated_at: new Date(),
          },
        });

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
            librarianId,
            librarianNotes: notes,
            fulfilledDate: new Date(),
            updated_at: new Date(),
          },
        });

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
        librarianId,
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

    return NextResponse.json(updatedReservation);
  } catch (error) {
    console.error("Error updating book reservation:", error);
    return NextResponse.json(
      { error: "Failed to update book reservation" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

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
