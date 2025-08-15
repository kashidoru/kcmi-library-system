import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const bookRequest = await prisma.bookrequest.findUnique({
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

    if (!bookRequest) {
      return NextResponse.json(
        { error: "Book request not found" },
        { status: 404 }
      );
    }

    if (bookRequest.status !== "APPROVED") {
      return NextResponse.json(
        { error: "Only approved requests can be printed" },
        { status: 400 }
      );
    }

    // Generate printable data
    const printData = {
      requestId: bookRequest.id,
      dateRequested: bookRequest.dateRequested,
      dateReviewed: bookRequest.dateReviewed,
      reviewedBy: bookRequest.reviewedBy,
      requester: {
        name: `${bookRequest.user.firstName} ${bookRequest.user.lastName}`,
        email: bookRequest.user.email,
        role: bookRequest.user.role,
        department: bookRequest.user.department,
      },
      book: {
        title: bookRequest.bookTitle,
        author: bookRequest.author,
        isbn: bookRequest.isbn,
        publisher: bookRequest.publisher,
        edition: bookRequest.edition,
        estimatedPrice: bookRequest.estimatedPrice,
      },
      justification: bookRequest.justification,
      priority: bookRequest.priority,
      notes: bookRequest.notes,
      status: bookRequest.status,
    };

    return NextResponse.json(printData);
  } catch (error) {
    console.error("Error generating print data:", error);
    return NextResponse.json(
      { error: "Failed to generate print data" },
      { status: 500 }
    );
  }
}
