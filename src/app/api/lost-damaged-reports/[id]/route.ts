import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    
    const {
      status,
      resolutionType,
      resolutionNotes,
      librarianId,
      fineAmount,
      replacementCost,
    } = body;

    // Update lost/damaged report
    const updateData = {
      ...(status && { status: status.toUpperCase() }),
      ...(resolutionType && { resolutionType: resolutionType.toUpperCase() }),
      ...(resolutionNotes && { resolutionNotes }),
      ...(librarianId && { librarianId }),
      ...(fineAmount !== undefined && { fineAmount: parseFloat(fineAmount) }),
      ...(replacementCost !== undefined && { replacementCost: parseFloat(replacementCost) }),
      ...(status === "RESOLVED" && { resolutionDate: new Date() }),
    };

    const updatedReport = await prisma.lost_damaged_report.update({
      where: { id },
      data: updateData,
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
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
          },
        },
        librarian: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return NextResponse.json(updatedReport);
  } catch (error) {
    console.error("Error updating lost/damaged report:", error);
    return NextResponse.json(
      { error: "Failed to update lost/damaged report" },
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

    const report = await prisma.lost_damaged_report.findUnique({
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
          },
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
          },
        },
        borrowtransaction: {
          select: {
            id: true,
            borrowDate: true,
            dueDate: true,
          },
        },
        librarian: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!report) {
      return NextResponse.json(
        { error: "Lost/damaged report not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(report);
  } catch (error) {
    console.error("Error fetching lost/damaged report:", error);
    return NextResponse.json(
      { error: "Failed to fetch lost/damaged report" },
      { status: 500 }
    );
  }
}
