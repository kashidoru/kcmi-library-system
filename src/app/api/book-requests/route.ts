import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const userId = searchParams.get("userId");

    let whereClause: any = {};

    if (status && status !== "all") {
      whereClause.status = status.toUpperCase();
    }

    if (userId) {
      whereClause.userId = userId;
    }

    const requests = await prisma.bookrequest.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            department: true,
          },
        },
      },
      orderBy: {
        dateRequested: "desc",
      },
    });

    // Transform the data to include requester name
    const transformedRequests = requests.map((request) => ({
      id: request.id,
      requesterName: `${request.user.firstName} ${request.user.lastName}`,
      requesterEmail: request.user.email,
      requesterRole: request.user.role,
      requesterDepartment: request.user.department,
      bookTitle: request.bookTitle,
      author: request.author,
      isbn: request.isbn,
      publisher: request.publisher,
      edition: request.edition,
      estimatedPrice: Number(request.estimatedPrice) || 0,
      justification: request.justification,
      priority: request.priority,
      status: request.status,
      dateRequested: request.dateRequested,
      dateReviewed: request.dateReviewed,
      reviewedBy: request.reviewedBy,
      adminStatus: request.adminStatus,
      notes: request.notes,
    }));

    return NextResponse.json(transformedRequests);
  } catch (error) {
    console.error("Error fetching book requests:", error);
    return NextResponse.json(
      { error: "Failed to fetch book requests" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      bookTitle,
      author,
      isbn,
      publisher,
      edition,
      estimatedPrice,
      justification,
      priority,
    } = body;

    // Validate required fields
    if (!userId || !bookTitle || !author || !publisher || !justification) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Idempotency guard: if a request with same key details was submitted very recently by the same user, suppress duplicate
    const tenSecondsAgo = new Date(Date.now() - 10_000);
    const recentDuplicate = await prisma.bookrequest.findFirst({
      where: {
        userId,
        bookTitle,
        author,
        publisher,
        edition,
        dateRequested: { gte: tenSecondsAgo },
      },
      select: { id: true },
      orderBy: { dateRequested: 'desc' },
    });

    if (recentDuplicate) {
      return NextResponse.json({ message: 'Duplicate book request suppressed' }, { status: 200 });
    }

    // Create book request
    const bookRequest = await prisma.bookrequest.create({
      data: {
        id: randomUUID(),
        userId,
        bookTitle,
        author,
        isbn,
        publisher,
        edition,
        estimatedPrice: parseFloat(estimatedPrice) || 0,
        justification,
        priority: (priority || "MEDIUM").toUpperCase() as any,
        status: "PENDING",
        dateRequested: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            department: true,
          },
        },
      },
    });

    return NextResponse.json(bookRequest, { status: 201 });
  } catch (error) {
    console.error("Error creating book request:", error);
    return NextResponse.json(
      { error: "Failed to create book request" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, reviewedBy, notes, adminStatus } = body;

    if (!id || !status || !reviewedBy) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Update book request
    const updatedRequest = await prisma.bookrequest.update({
      where: { id },
      data: {
        status: status.toUpperCase(),
        reviewedBy,
        notes,
        adminStatus,
        dateReviewed: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true,
            department: true,
          },
        },
      },
    });

    return NextResponse.json(updatedRequest);
  } catch (error) {
    console.error("Error updating book request:", error);
    return NextResponse.json(
      { error: "Failed to update book request" },
      { status: 500 }
    );
  }
}
