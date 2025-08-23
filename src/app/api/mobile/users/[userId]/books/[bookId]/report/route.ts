import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string; bookId: string } }
) {
  try {
    const { userId, bookId } = params;
    const body = await request.json();
    const { reportType, description, reportDate } = body;

    // Validate required fields
    if (!reportType || !["lost", "damaged"].includes(reportType)) {
      return NextResponse.json(
        { success: false, error: "Report type must be 'lost' or 'damaged'" },
        { status: 400 }
      );
    }

    if (!description || description.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Description is required" },
        { status: 400 }
      );
    }

    // Validate user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "User account is not active" },
        { status: 403 }
      );
    }

    // Find the borrow transaction for this book
    const borrowTransaction = await prisma.borrowTransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        bookcopy: {
          status: "BORROWED"
        }
      },
      include: {
        book: true,
        bookcopy: true
      }
    });

    if (!borrowTransaction) {
      return NextResponse.json(
        { success: false, error: "Book is not currently borrowed by this user" },
        { status: 400 }
      );
    }

    // Check if there's already an active report for this book
    const existingReport = await prisma.lostDamagedReport.findFirst({
      where: {
        borrowTransactionId: borrowTransaction.id,
        status: {
          in: ["PENDING", "REVIEWED"]
        }
      }
    });

    if (existingReport) {
      return NextResponse.json(
        { success: false, error: "There is already an active report for this book" },
        { status: 400 }
      );
    }

    // Create the report
    const report = await prisma.lostDamagedReport.create({
      data: {
        borrowTransactionId: borrowTransaction.id,
        userId: userId,
        bookId: bookId,
        reportType: reportType.toUpperCase(),
        description: description.trim(),
        status: "PENDING",
        reportDate: reportDate ? new Date(reportDate) : new Date(),
        replacementCost: 0, // Will be calculated by library staff
        notes: `Reported via mobile app: ${description.trim()}`
      }
    });

    // Update book copy status based on report type
    const newStatus = reportType === "lost" ? "LOST" : "DAMAGED";
    await prisma.bookCopy.update({
      where: { id: borrowTransaction.bookCopyId },
      data: { status: newStatus }
    });

    // Update borrow transaction status
    await prisma.borrowTransaction.update({
      where: { id: borrowTransaction.id },
      data: { 
        status: "REPORTED",
        notes: `Book reported as ${reportType} via mobile app on ${new Date().toISOString()}. Report ID: ${report.id}`
      }
    });

    // Calculate replacement cost estimate (basic calculation)
    let estimatedReplacementCost = 0;
    if (reportType === "lost") {
      // Basic replacement cost estimate - could be enhanced with actual book pricing
      estimatedReplacementCost = 500; // ₱500 default replacement cost
    } else if (reportType === "damaged") {
      // Damage assessment cost
      estimatedReplacementCost = 200; // ₱200 for damage assessment
    }

    // Update report with estimated cost
    await prisma.lostDamagedReport.update({
      where: { id: report.id },
      data: { replacementCost: estimatedReplacementCost }
    });

    return NextResponse.json({
      success: true,
      data: {
        id: report.id,
        bookId: bookId,
        reportType: reportType,
        description: description.trim(),
        status: "pending",
        reportDate: report.reportDate.toISOString(),
        estimatedReplacementCost: estimatedReplacementCost,
        message: `Book reported as ${reportType} successfully. Library staff will review your report.`
      }
    });

  } catch (error) {
    console.error("Error processing book report:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
