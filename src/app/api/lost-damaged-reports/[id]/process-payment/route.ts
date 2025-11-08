import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { fineAmount, librarianId, notes } = body;

    if (!fineAmount || !librarianId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get the lost/damaged report
    const report = await prisma.lost_damaged_report.findUnique({
      where: { id },
    });

    if (!report) {
      return NextResponse.json(
        { error: "Report not found" },
        { status: 404 }
      );
    }

    // Fetch related data separately to avoid relation issues
    const [user, book, borrowtransaction] = await Promise.all([
      prisma.user.findUnique({
        where: { id: report.userId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      }),
      prisma.book.findUnique({
        where: { id: report.bookId },
        select: {
          id: true,
          title: true,
          author: true,
        },
      }),
      prisma.borrowtransaction.findUnique({
        where: { id: report.transactionId },
        select: {
          id: true,
          borrowDate: true,
          dueDate: true,
        },
      }),
    ]);

    // Check if report has resolution choice set to REPLACE
    if (report.resolutionChoice === "REPLACE") {
      return NextResponse.json(
        { 
          error: "Cannot process payment. This report is set for book replacement, not payment.",
          details: {
            resolutionChoice: report.resolutionChoice,
            replacementStatus: report.replacementStatus,
            message: "If borrower wants to pay instead, please change the resolution choice to PAY first."
          }
        },
        { status: 400 }
      );
    }

    // Allow processing payment if status is PENDING or ON_PROCESS (when resolution choice is PAY)
    if (report.status !== "PENDING" && !(report.status === "ON_PROCESS" && report.resolutionChoice === "PAY")) {
      return NextResponse.json(
        { error: "Report has already been processed or is not in a valid state for payment processing" },
        { status: 400 }
      );
    }

    // Check if transaction exists
    if (!borrowtransaction) {
      return NextResponse.json(
        { error: "Associated borrow transaction not found" },
        { status: 400 }
      );
    }

    // Check if a fine already exists for this transaction
    const existingFine = await prisma.fine.findUnique({
      where: { transactionId: report.transactionId },
    });

    if (existingFine) {
      return NextResponse.json(
        { error: "A fine already exists for this transaction" },
        { status: 400 }
      );
    }

    // Create a fine for the lost/damaged book
    const fine = await prisma.fine.create({
      data: {
        id: randomUUID(),
        transactionId: report.transactionId,
        userId: report.userId,
        amount: parseFloat(fineAmount),
        amountPaid: 0,
        amountDue: parseFloat(fineAmount),
        fineType: `Lost/Damaged Book - ${report.reportType}`,
        daysOverdue: 0,
        status: "UNPAID",
        notes: notes || `Fine for ${report.reportType.toLowerCase()} book: ${book?.title || 'Unknown Book'}`,
      },
    });

    // Update the report status to ON_PROCESS (waiting for payment)
    // Don't mark as RESOLVED until fine is actually paid in the Fine Management module
    const updatedReport = await prisma.lost_damaged_report.update({
      where: { id },
      data: {
        status: "ON_PROCESS", // Keep in ON_PROCESS until fine is paid
        resolutionType: "FINE_PAID", // Indicates fine is set but not yet paid
        resolutionDate: null, // Don't set resolution date until fine is paid
        resolutionNotes: notes,
        librarianId,
        fineAmount: parseFloat(fineAmount),
        resolutionChoice: report.resolutionChoice || "PAY", // Set to PAY if not already set
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      fine,
      report: updatedReport,
      message: "Fine has been set successfully. The report is now in 'On Process' status. Please process the payment in the Fine Management module. The report will be marked as resolved once the fine is fully paid.",
    });
  } catch (error) {
    console.error("Error processing payment:", error);
    return NextResponse.json(
      { error: "Failed to process payment" },
      { status: 500 }
    );
  }
}
