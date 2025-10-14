import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { resolutionChoice, librarianId, notes } = body as {
      resolutionChoice?: "PAY" | "REPLACE" | string;
      librarianId?: string;
      notes?: string;
    };

    if (!resolutionChoice) {
      return NextResponse.json(
        { error: "resolutionChoice is required (PAY or REPLACE)" },
        { status: 400 }
      );
    }

    const normalizedChoice = String(resolutionChoice).toUpperCase();
    if (!["PAY", "REPLACE"].includes(normalizedChoice)) {
      return NextResponse.json(
        { error: "Invalid resolutionChoice. Must be PAY or REPLACE" },
        { status: 400 }
      );
    }

    const report = await prisma.lost_damaged_report.findUnique({ where: { id } });
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (report.status !== "PENDING") {
      return NextResponse.json(
        { error: "Only PENDING reports can set resolution choice" },
        { status: 400 }
      );
    }

    const updated = await prisma.lost_damaged_report.update({
      where: { id },
      data: {
        resolutionChoice: normalizedChoice as any,
        // If choosing replacement, initialize replacement status
        replacementStatus:
          (normalizedChoice === "REPLACE" ? "PENDING_REPLACEMENT" : null) as any,
        resolutionNotes: notes ?? report.resolutionNotes ?? null,
        librarianId: librarianId ?? report.librarianId ?? null,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message:
        normalizedChoice === "REPLACE"
          ? "Resolution choice set to REPLACE. Waiting for replacement copy."
          : "Resolution choice set to PAY. Proceed to set or collect fine.",
    });
  } catch (error) {
    console.error("Error setting resolution choice:", error);
    return NextResponse.json(
      { error: "Failed to set resolution choice" },
      { status: 500 }
    );
  }
}
