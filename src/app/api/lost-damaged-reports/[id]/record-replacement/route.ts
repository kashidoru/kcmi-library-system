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
      replacementBookDetails,
      librarianId,
      notes,
      verify,
    }: {
      replacementBookCopyId?: string;
      replacementBookDetails?: {
        isbn?: string;
        title?: string;
        author?: string;
        publisher?: string;
        year?: string;
        edition?: string;
        condition?: string;
        copyNumber?: string;
      };
      librarianId?: string;
      notes?: string;
      verify?: boolean;
    } = body;

    const report = await prisma.lost_damaged_report.findUnique({ where: { id } });
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const resolutionChoice = String(report.resolutionChoice || "").toUpperCase();
    if (resolutionChoice !== "REPLACE") {
      return NextResponse.json(
        { 
          error: `This report is not set for replacement. Current resolution choice: ${report.resolutionChoice || "None"}`,
          currentResolutionChoice: report.resolutionChoice
        },
        { status: 400 }
      );
    }

    // Allow recording replacement even if status is ON_PROCESS (as long as resolution choice is REPLACE)
    // This handles cases where status might have changed but replacement hasn't been recorded yet
    const reportStatus = String(report.status || "").toUpperCase();
    const isValidStatus = reportStatus === "PENDING" || 
                          reportStatus === "ON_PROCESS" || 
                          report.replacementStatus === "PENDING_REPLACEMENT";
    
    if (!isValidStatus && reportStatus !== "RESOLVED") {
      console.log("⚠️ Record Replacement API: Report status might prevent replacement:", {
        status: report.status,
        replacementStatus: report.replacementStatus
      });
      // Don't block, but log a warning - the replacement can still be recorded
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
    let finalReplacementBookCopyId = replacementBookCopyId;

    // If replacementBookDetails is provided, create book and copy
    if (replacementBookDetails) {
      const { isbn, title, author, publisher, year, edition, condition, copyNumber } = replacementBookDetails;

      // Validate required fields
      if (!isbn || !title || !author || !condition || !copyNumber) {
        return NextResponse.json(
          { error: "Missing required fields: ISBN, title, author, condition, and copy number are required" },
          { status: 400 }
        );
      }

      // Find or create the book
      let book = await prisma.book.findFirst({
        where: {
          OR: [
            { isbn: isbn },
            { id: isbn }, // In case ISBN is used as ID
          ],
        },
      });

      if (!book) {
        // Create new book
        const bookId = isbn; // Use ISBN as book ID
        book = await prisma.book.create({
          data: {
            id: bookId,
            isbn: isbn,
            title: title,
            author: author,
            publisher: publisher || null,
            year: year ? parseInt(year) : null,
            edition: edition || null,
            category: "Replacement Book",
            isArchived: false,
            isSpecialBook: false,
          },
        });
      }

      // Get the next copy ID - find the highest numbered copy ID across all copies
      const allCopies = await prisma.bookcopy.findMany({
        orderBy: { id: 'desc' },
        take: 1,
      });

      let nextCopyId: string;
      if (allCopies.length > 0 && allCopies[0].id.startsWith('cp')) {
        const lastNumber = parseInt(allCopies[0].id.replace('cp', '')) || 0;
        const nextNumber = lastNumber + 1;
        nextCopyId = `cp${String(nextNumber).padStart(3, '0')}`;
      } else {
        // Find the highest cp number
        const copiesWithNumbers = await prisma.bookcopy.findMany({
          where: {
            id: { startsWith: 'cp' }
          },
          orderBy: { id: 'desc' },
          take: 1,
        });
        
        if (copiesWithNumbers.length > 0) {
          const lastNumber = parseInt(copiesWithNumbers[0].id.replace('cp', '')) || 0;
          const nextNumber = lastNumber + 1;
          nextCopyId = `cp${String(nextNumber).padStart(3, '0')}`;
        } else {
          nextCopyId = 'cp001';
        }
      }

      // Create the replacement book copy
      const replacementCopy = await prisma.bookcopy.create({
        data: {
          id: nextCopyId,
          bookId: book.id,
          copyNumber: parseInt(copyNumber) || 1,
          condition: condition.toUpperCase() as any,
          status: 'AVAILABLE' as any, // New replacement copy is available
          location: 'Main Library',
          dateAcquired: new Date(),
          lastUpdated: new Date(),
        },
      });

      finalReplacementBookCopyId = replacementCopy.id;
    }

    // Validate that we have a replacement book copy ID
    if (!finalReplacementBookCopyId) {
      return NextResponse.json(
        { error: "replacementBookCopyId or replacementBookDetails is required" },
        { status: 400 }
      );
    }

    // Verify the book copy exists
    const bookCopy = await prisma.bookcopy.findUnique({
      where: { id: finalReplacementBookCopyId },
      include: { book: true },
    });

    if (!bookCopy) {
      return NextResponse.json(
        { error: "Replacement book copy not found" },
        { status: 404 }
      );
    }

    // Optional: ensure the replacement is of the same book title/ISBN (if original book exists)
    if (report.bookId && bookCopy.bookId !== report.bookId) {
      // Allow replacement even if not identical book (librarian can verify later)
      // Just log a warning
      console.log(`⚠️ Replacement book (${bookCopy.bookId}) differs from original (${report.bookId})`);
    }

    const updated = await prisma.lost_damaged_report.update({
      where: { id },
      data: {
        replacementBookCopyId: finalReplacementBookCopyId,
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
