import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { bookId: string } }
) {
  try {
    const { bookId } = params;

    // Get all active reservations for this book, ordered by priority and date
    const reservations = await prisma.bookreservation.findMany({
      where: {
        bookId,
        status: {
          in: ["ACTIVE", "READY"],
        },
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
      },
      orderBy: [
        { priority: "asc" },
        { reservationDate: "asc" },
      ],
    });

    // Transform the data to include queue position
    const queueData = reservations.map((reservation, index) => ({
      queuePosition: index + 1, // Sequential position in queue (1, 2, 3...)
      id: reservation.id,
      borrowerName: `${reservation.user.firstName} ${reservation.user.lastName}`,
      borrowerEmail: reservation.user.email,
      borrowerRole: reservation.user.role,
      reservationDate: reservation.reservationDate,
      expiryDate: reservation.expiryDate,
      status: reservation.status,
      priority: reservation.priority, // Database priority (may not be sequential)
      notes: reservation.notes,
    }));

    return NextResponse.json(queueData);
  } catch (error) {
    console.error("Error fetching reservation queue:", error);
    return NextResponse.json(
      { error: "Failed to fetch reservation queue" },
      { status: 500 }
    );
  }
}
