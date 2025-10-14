import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { notes, librarianId } = body as { notes?: string; librarianId?: string };

    const report = await prisma.lost_damaged_report.findUnique({ where: { id } });
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (report.status === "RESOLVED") {
      return NextResponse.json(
        { error: "Report is already resolved" },
        { status: 400 }
      );
    }

    // If replacement choice but not yet verified, prevent generic resolve
    if (report.resolutionChoice === "REPLACE" && report.replacementStatus !== "REPLACEMENT_VERIFIED") {
      return NextResponse.json(
        { error: "Replacement not verified yet. Verify the replacement before resolving." },
        { status: 400 }
      );
    }

    const updated = await prisma.lost_damaged_report.update({
      where: { id },
      data: {
        status: "RESOLVED" as any,
        resolutionDate: new Date(),
        resolutionNotes: notes ?? report.resolutionNotes ?? null,
        librarianId: librarianId ?? report.librarianId ?? null,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error resolving report:", error);
    return NextResponse.json(
      { error: "Failed to resolve report" },
      { status: 500 }
    );
  }
}