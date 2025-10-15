import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const userId = searchParams.get("userId");
    const bookId = searchParams.get("bookId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const search = searchParams.get("search") || "";

    let whereClause: any = {};

    if (status && status !== "all") {
      whereClause.status = status.toUpperCase();
    }

    if (userId) {
      whereClause.userId = userId;
    }

    if (bookId) {
      whereClause.bookId = bookId;
    }

    // Add search functionality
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
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    
    // Get total count for pagination
    const totalCount = await prisma.bookreservation.count({
      where: whereClause,
    });

    // Get paginated reservations with optimized includes
    const reservations = await prisma.bookreservation.findMany({
      where: whereClause,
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
      orderBy: {
        reservationDate: "desc",
      },
      skip,
      take: limit,
    });

    // Transform the data to include borrower name and book title
    const transformedReservations = reservations.map((reservation) => ({
      id: reservation.id,
      borrowerId: reservation.user.id,
      borrowerName: `${reservation.user.firstName} ${reservation.user.lastName}`,
      borrowerEmail: reservation.user.email,
      borrowerRole: reservation.user.role,
      bookTitle: reservation.book.title,
      bookAuthor: reservation.book.author,
      bookId: reservation.book.id,
      bookIsbn: reservation.book.isbn,
      bookAvailableCopies: reservation.book.availableCopies,
      bookTotalCopies: reservation.book.totalCopies,
      reservationDate: reservation.reservationDate,
      expiryDate: reservation.expiryDate,
      status: reservation.status,
      priority: reservation.priority,
      notificationsSent: reservation.notificationsSent,
      notes: reservation.notes,
    }));

    // Return paginated response
    return NextResponse.json({
      reservations: transformedReservations,
      total: totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    });
  } catch (error) {
    console.error("Error fetching book reservations:", error);
    return NextResponse.json(
      { error: "Failed to fetch book reservations" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bookId, userId, priority, notes } = body;

    // Validate required fields
    if (!bookId || !userId) {
      return NextResponse.json(
        { error: "Missing required fields: bookId and userId" },
        { status: 400 }
      );
    }

    // Check if book exists and is borrowed (not available)
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: {
        bookcopy: {
          where: { status: "BORROWED" },
        },
      },
    });

    if (!book) {
      return NextResponse.json(
        { error: "Book not found" },
        { status: 404 }
      );
    }

    // Check if book has available copies (should not allow reservation if available)
    if (book.availableCopies > 0) {
      return NextResponse.json(
        { error: "Cannot reserve book that is available. Please borrow directly from the library." },
        { status: 400 }
      );
    }

    // Check if user already has an active reservation for this book
    const existingReservation = await prisma.bookreservation.findFirst({
      where: {
        bookId,
        userId,
        status: {
          in: ["ACTIVE", "READY"],
        },
      },
    });

    if (existingReservation) {
      return NextResponse.json(
        { error: "You already have an active reservation for this book" },
        { status: 409 }
      );
    }

    // Idempotency guard: suppress quick duplicate posts (same payload in last 10 seconds)
    const tenSecondsAgo = new Date(Date.now() - 10_000);
    const recentDuplicate = await prisma.bookreservation.findFirst({
      where: {
        bookId,
        userId,
        status: "ACTIVE",
        reservationDate: { gte: tenSecondsAgo },
      },
      select: { id: true },
      orderBy: { reservationDate: "desc" },
    });

    if (recentDuplicate) {
      return NextResponse.json(
        { message: "Duplicate reservation suppressed" },
        { status: 200 }
      );
    }

    // Calculate expiry date (7 days from now)
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 7);

    // Get the next priority number for this book
    const existingReservations = await prisma.bookreservation.findMany({
      where: {
        bookId,
        status: {
          in: ["ACTIVE", "READY"],
        },
      },
      select: { priority: true },
      orderBy: { priority: "desc" },
    });

    // Calculate next priority (highest existing priority + 1, or 1 if none exist)
    const nextPriority = existingReservations.length > 0 
      ? Math.max(...existingReservations.map(r => r.priority)) + 1 
      : 1;

    // Create reservation
    const reservation = await prisma.bookreservation.create({
      data: {
        id: randomUUID(),
        bookId,
        userId,
        reservationDate: new Date(),
        expiryDate,
        status: "ACTIVE",
        priority: nextPriority,
        notificationsSent: 0,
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
          },
        },
      },
    });

    // Create notification for new reservation
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/notifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'info',
          title: 'New Book Reservation',
          message: `${reservation.user.firstName} ${reservation.user.lastName} has reserved "${reservation.book.title}"`,
          module: 'book-reservations',
          submodule: 'reservations',
          target: 'admin',
          data: {
            reservationId: reservation.id,
            userId: reservation.userId,
            bookId: reservation.bookId,
            borrowerName: `${reservation.user.firstName} ${reservation.user.lastName}`,
            bookTitle: reservation.book.title,
            priority: reservation.priority
          }
        })
      });
    } catch (notificationError) {
      console.error('Failed to create reservation notification:', notificationError);
      // Don't fail the reservation creation if notification fails
    }

    return NextResponse.json(reservation, { status: 201 });
  } catch (error) {
    console.error("Error creating book reservation:", error);
    return NextResponse.json(
      { error: "Failed to create book reservation" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, notes, librarianId } = body;

    if (!id || !status || !librarianId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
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
