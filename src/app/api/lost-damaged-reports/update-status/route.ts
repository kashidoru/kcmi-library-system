import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { transactionId, status, notes } = body;

    if (!transactionId || !status) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Find the lost/damaged report by transaction ID
    const report = await prisma.lost_damaged_report.findFirst({
      where: { transactionId },
    });

    if (!report) {
      return NextResponse.json(
        { error: "Lost/damaged report not found for this transaction" },
        { status: 404 }
      );
    }

    // Update the report status
    const updatedReport = await prisma.lost_damaged_report.update({
      where: { id: report.id },
      data: {
        status: "RESOLVED",
        resolutionType: status === "WAIVED" ? "WAIVED" : "FINE_PAID_COMPLETE",
        resolutionDate: new Date(),
        resolutionNotes: notes || "Fine payment completed - report fully resolved",
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      message: "Lost/damaged report status updated successfully",
      report: updatedReport,
    });
  } catch (error) {
    console.error("Error updating lost/damaged report status:", error);
    return NextResponse.json(
      { error: "Failed to update report status" },
      { status: 500 }
    );
  }
}
