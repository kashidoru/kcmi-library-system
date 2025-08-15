import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    // Get all approved book requests
    const approvedRequests = await prisma.bookrequest.findMany({
      where: {
        status: "APPROVED",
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
      orderBy: {
        dateReviewed: "desc",
      },
    });

    // Transform the data to match the main API structure
    const transformedRequests = approvedRequests.map((request) => ({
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
      estimatedPrice: request.estimatedPrice,
      justification: request.justification,
      priority: request.priority,
      status: request.status,
      dateRequested: request.dateRequested,
      dateReviewed: request.dateReviewed,
      reviewedBy: request.reviewedBy,
      adminStatus: request.adminStatus,
      notes: request.notes,
      user: request.user, // Keep the user object for backward compatibility
    }));

    return NextResponse.json(transformedRequests);
  } catch (error) {
    console.error("Error fetching approved requests:", error);
    return NextResponse.json(
      { error: "Failed to fetch approved requests" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { requestIds } = body;

    if (!requestIds || !Array.isArray(requestIds)) {
      return NextResponse.json(
        { error: "Invalid request IDs" },
        { status: 400 }
      );
    }

    // Get the approved requests for printing
    const requests = await prisma.bookrequest.findMany({
      where: {
        id: {
          in: requestIds,
        },
        status: "APPROVED",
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
      orderBy: {
        dateReviewed: "desc",
      },
    });

    // Transform the data to match the main API structure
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
      estimatedPrice: request.estimatedPrice,
      justification: request.justification,
      priority: request.priority,
      status: request.status,
      dateRequested: request.dateRequested,
      dateReviewed: request.dateReviewed,
      reviewedBy: request.reviewedBy,
      adminStatus: request.adminStatus,
      notes: request.notes,
      user: request.user, // Keep the user object for backward compatibility
    }));

    return NextResponse.json(transformedRequests);
  } catch (error) {
    console.error("Error processing approved requests:", error);
    return NextResponse.json(
      { error: "Failed to process approved requests" },
      { status: 500 }
    );
  }
}
