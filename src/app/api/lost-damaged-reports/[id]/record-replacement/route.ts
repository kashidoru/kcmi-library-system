import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      replacementBookCopyId,
      librarianId,
      notes,
      verify,
    }: {
      replacementBookCopyId?: string;
      librarianId?: string;
      notes?: string;
      verify?: boolean;
    } = body;

    const report = await prisma.lost_damaged_report.findUnique({ where: { id } });
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (report.resolutionChoice !== "REPLACE") {
      return NextResponse.json(
        { error: "This report is not set for replacement" },
        { status: 400 }
      );
    }

    // If verify=true, mark as verified (librarian confirms identical replacement)
    if (verify) {
      if (!librarianId) {
        return NextResponse.json(
          { error: "librarianId is required when verifying replacement" },
          { status: 400 }
        );
      }

      const updated = await prisma.lost_damaged_report.update({
        where: { id },
        data: {
          replacementStatus: "REPLACEMENT_VERIFIED" as any,
          resolutionType: "REPLACEMENT" as any,
          resolutionDate: new Date(),
          replacementVerifiedDate: new Date(),
          replacementVerifiedBy: librarianId,
          resolutionNotes: notes ?? report.resolutionNotes ?? null,
          librarianId: librarianId,
          status: "RESOLVED" as any,
          updatedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        data: updated,
        message: "Replacement verified and report resolved.",
      });
    }

    // Otherwise, record the replacement copy brought by the borrower
    if (!replacementBookCopyId) {
      return NextResponse.json(
        { error: "replacementBookCopyId is required" },
        { status: 400 }
      );
    }

    const bookCopy = await prisma.bookcopy.findUnique({
      where: { id: replacementBookCopyId },
      include: { book: true },
    });
    if (!bookCopy) {
      return NextResponse.json(
        { error: "Replacement book copy not found" },
        { status: 404 }
      );
    }

    // Optional: ensure the replacement is of the same book title/ISBN
    if (bookCopy.bookId !== report.bookId) {
      // We strictly require identical book; adjust if you allow equivalent ISBN
      return NextResponse.json(
        { error: "Replacement must be the identical book" },
        { status: 400 }
      );
    }

    const updated = await prisma.lost_damaged_report.update({
      where: { id },
      data: {
        replacementBookCopyId,
        replacementStatus: "REPLACEMENT_BROUGHT" as any,
        resolutionNotes: notes ?? report.resolutionNotes ?? null,
        librarianId: librarianId ?? report.librarianId ?? null,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Replacement copy recorded. Awaiting librarian verification.",
    });
  } catch (error) {
    console.error("Error recording replacement:", error);
    return NextResponse.json(
      { error: "Failed to record replacement" },
      { status: 500 }
    );
  }
}
