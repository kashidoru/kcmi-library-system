import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, reviewedBy, notes, adminStatus } = body;

    if (!status || !reviewedBy) {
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

    // Transform the data to match the main API structure
    const transformedRequest = {
      id: updatedRequest.id,
      requesterName: `${updatedRequest.user.firstName} ${updatedRequest.user.lastName}`,
      requesterEmail: updatedRequest.user.email,
      requesterRole: updatedRequest.user.role,
      requesterDepartment: updatedRequest.user.department,
      bookTitle: updatedRequest.bookTitle,
      author: updatedRequest.author,
      isbn: updatedRequest.isbn,
      publisher: updatedRequest.publisher,
      edition: updatedRequest.edition,
      estimatedPrice: updatedRequest.estimatedPrice,
      justification: updatedRequest.justification,
      priority: updatedRequest.priority,
      status: updatedRequest.status,
      dateRequested: updatedRequest.dateRequested,
      dateReviewed: updatedRequest.dateReviewed,
      reviewedBy: updatedRequest.reviewedBy,
      adminStatus: updatedRequest.adminStatus,
      notes: updatedRequest.notes,
    };

    return NextResponse.json(transformedRequest);
  } catch (error) {
    console.error("Error updating book request:", error);
    return NextResponse.json(
      { error: "Failed to update book request" },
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

    const request = await prisma.bookrequest.findUnique({
      where: { id },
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

    if (!request) {
      return NextResponse.json(
        { error: "Book request not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(request);
  } catch (error) {
    console.error("Error fetching book request:", error);
    return NextResponse.json(
      { error: "Failed to fetch book request" },
      { status: 500 }
    );
  }
}
