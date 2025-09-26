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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if the book request exists
    const existingRequest = await prisma.bookrequest.findUnique({
      where: { id },
    });

    if (!existingRequest) {
      return NextResponse.json(
        { error: "Book request not found" },
        { status: 404 }
      );
    }

    // Check if the request can be cancelled (only pending requests can be cancelled)
    if (existingRequest.status !== 'PENDING') {
      return NextResponse.json(
        { error: "Only pending book requests can be cancelled" },
        { status: 400 }
      );
    }

    // Delete the book request
    await prisma.bookrequest.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Book request cancelled successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error cancelling book request:", error);
    return NextResponse.json(
      { error: "Failed to cancel book request" },
      { status: 500 }
    );
  }
}