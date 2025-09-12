import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { librarianId, notes } = body;

    if (!librarianId) {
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

    // Check if report status allows resolution
    if (report.status !== "PENDING" && report.status !== ("ON_PROCESS" as any)) {
      return NextResponse.json(
        { error: "Report is not in PENDING or ON_PROCESS status" },
        { status: 400 }
      );
    }

    // Check if the associated fine is paid
    const fine = await prisma.fine.findFirst({
      where: {
        transactionId: report.transactionId,
        userId: report.userId,
        fineType: { contains: "Lost/Damaged Book" },
      },
    });

    if (!fine) {
      return NextResponse.json(
        { error: "No fine found for this report" },
        { status: 400 }
      );
    }

    if (fine.status !== "PAID") {
      return NextResponse.json(
        { error: "Fine is not yet paid. Cannot resolve report." },
        { status: 400 }
      );
    }

    // Update the report status to RESOLVED
    const updatedReport = await prisma.lost_damaged_report.update({
      where: { id },
      data: {
        status: "RESOLVED",
        resolutionType: "FINE_PAID",
        resolutionDate: new Date(),
        resolutionNotes: notes || `Report resolved after fine payment of ₱${fine.amountPaid}`,
        librarianId,
      },
    });

    return NextResponse.json({
      report: updatedReport,
      message: "Report has been resolved successfully after fine payment.",
    });
  } catch (error) {
    console.error("Error resolving report:", error);
    return NextResponse.json(
      { error: "Failed to resolve report" },
      { status: 500 }
    );
  }
}
