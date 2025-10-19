import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BookConditionService } from "../../../../../../../lib/services/book-condition-service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: userId, reportId } = await params;
    const body = await request.json();
    
    const {
      recoveryCondition,
      recoveryNotes,
    } = body;

    // Validate required fields
    if (!recoveryCondition) {
      return NextResponse.json(
        { error: "Recovery condition is required" },
        { status: 400 }
      );
    }

    // Get the lost/damaged report
    const report = await prisma.lost_damaged_report.findUnique({
      where: { id: reportId },
      include: {
        book: true,
        bookcopy: true,
        borrowtransaction: true,
      },
    });

    if (!report) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }

    // Check if the report belongs to the user
    if (report.userId !== userId) {
      return NextResponse.json(
        { error: "Unauthorized access to report" },
        { status: 403 }
      );
    }

    // Validate report is for a lost book and is in process
    if (report.reportType !== 'LOST') {
      return NextResponse.json(
        { error: "Only lost books can be recovered" },
        { status: 400 }
      );
    }

    if (!['PENDING', 'ON_PROCESS'].includes(report.status)) {
      return NextResponse.json(
        { error: "Report must be pending or on process to be recovered" },
        { status: 400 }
      );
    }

    // For mobile users, we'll mark it as recovered but require librarian verification
    const result = await prisma.lost_damaged_report.update({
      where: { id: reportId },
      data: {
        status: 'ON_PROCESS', // Keep as on process until librarian verifies
        recoveryDate: new Date(),
        recoveryCondition: recoveryCondition.toUpperCase(),
        recoveryNotes: recoveryNotes || 'Book found by borrower - awaiting librarian verification',
        recoveredBy: userId, // Mark that user reported finding it
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Book recovery reported. Please return the book to the library for verification.",
      data: {
        report: result,
        nextSteps: [
          "Return the book to the library",
          "Librarian will verify the book condition",
          "Any fines will be automatically waived once verified",
        ],
      },
    });

  } catch (error) {
    console.error("Error reporting book recovery:", error);
    return NextResponse.json(
      { error: "Failed to report book recovery" },
      { status: 500 }
    );
  }
}
