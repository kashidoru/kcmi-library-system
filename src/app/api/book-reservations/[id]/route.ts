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

    // If approving reservation, check if book is returned first
    if (status.toUpperCase() === "READY") {
      // Get the reservation with book details
      const reservation = await prisma.bookreservation.findUnique({
        where: { id },
        include: {
          book: {
            include: {
              // Include all copies to accurately assess availability/borrowed state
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
        },
      });

      if (!reservation) {
        return NextResponse.json(
          { error: "Reservation not found" },
          { status: 404 }
        );
      }

      // Check if book has available copies
      const availableCopies = reservation.book.bookcopy.filter(copy => copy.status === "AVAILABLE");
      if (availableCopies.length === 0) {
        return NextResponse.json(
          { 
            error: "Cannot approve reservation. No available copies of the book.",
            details: {
              bookTitle: reservation.book.title,
              availableCopies: 0,
              totalCopies: reservation.book.bookcopy.length
            }
          },
          { status: 400 }
        );
      }
    }

    // Update reservation
    const updatedReservation = await prisma.bookreservation.update({
      where: { id },
      data: {
        status: status.toUpperCase(),
        notes,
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
