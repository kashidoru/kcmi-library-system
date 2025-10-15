import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    console.log("🔧 Set Resolution Choice API: Starting request");
    
    const { id } = await params;
    console.log("🔧 Set Resolution Choice API: Report ID:", id);
    
    const body = await request.json();
    console.log("🔧 Set Resolution Choice API: Request body:", body);
    
    const { resolutionChoice, librarianId, notes } = body as {
      resolutionChoice?: "PAY" | "REPLACE" | string;
      librarianId?: string;
      notes?: string;
    };

    if (!resolutionChoice) {
      console.log("❌ Set Resolution Choice API: Missing resolutionChoice");
      return NextResponse.json(
        { error: "resolutionChoice is required (PAY or REPLACE)" },
        { status: 400 }
      );
    }

    const normalizedChoice = String(resolutionChoice).toUpperCase();
    console.log("🔧 Set Resolution Choice API: Normalized choice:", normalizedChoice);
    
    if (!["PAY", "REPLACE"].includes(normalizedChoice)) {
      console.log("❌ Set Resolution Choice API: Invalid choice:", normalizedChoice);
      return NextResponse.json(
        { error: "Invalid resolutionChoice. Must be PAY or REPLACE" },
        { status: 400 }
      );
    }

    console.log("🔧 Set Resolution Choice API: Looking up report...");
    const report = await prisma.lost_damaged_report.findUnique({ where: { id } });
    if (!report) {
      console.log("❌ Set Resolution Choice API: Report not found:", id);
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    console.log("🔧 Set Resolution Choice API: Found report:", {
      id: report.id,
      status: report.status,
      currentResolutionChoice: report.resolutionChoice
    });

    if (report.status !== "PENDING") {
      console.log("❌ Set Resolution Choice API: Report not pending:", report.status);
      return NextResponse.json(
        { error: "Only PENDING reports can set resolution choice" },
        { status: 400 }
      );
    }

    console.log("🔧 Set Resolution Choice API: Updating report...");
    const updateData = {
      resolutionChoice: normalizedChoice as any,
      // If choosing replacement, initialize replacement status
      replacementStatus:
        (normalizedChoice === "REPLACE" ? "PENDING_REPLACEMENT" : null) as any,
      resolutionNotes: notes ?? report.resolutionNotes ?? null,
      librarianId: librarianId ?? report.librarianId ?? null,
    };
    
    console.log("🔧 Set Resolution Choice API: Update data:", updateData);

    const updated = await prisma.lost_damaged_report.update({
      where: { id },
      data: updateData,
    });

    console.log("✅ Set Resolution Choice API: Update successful:", {
      id: updated.id,
      resolutionChoice: updated.resolutionChoice,
      replacementStatus: updated.replacementStatus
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
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorCode = error instanceof Error && 'code' in error ? error.code : undefined;
    
    console.error("❌ Set Resolution Choice API: Error details:", {
      message: errorMessage,
      code: errorCode,
      stack: error instanceof Error ? error.stack : undefined
    });
    return NextResponse.json(
      { error: "Failed to set resolution choice", details: errorMessage },
      { status: 500 }
    );
  }
}
