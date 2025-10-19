import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BookConditionService } from "../../../../../lib/services/book-condition-service";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    
    const {
      recoveryCondition,
      recoveryNotes,
      librarianId,
    } = body;

    // Validate required fields
    if (!recoveryCondition || !librarianId) {
      return NextResponse.json(
        { error: "Recovery condition and librarian ID are required" },
        { status: 400 }
      );
    }

    // Get the lost/damaged report
    const report = await prisma.lost_damaged_report.findUnique({
      where: { id },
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

    // Update book copy, transaction, and report in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Update book copy status and condition
      await tx.bookcopy.update({
        where: { id: report.bookCopyId },
        data: {
          status: 'AVAILABLE',
          condition: recoveryCondition.toUpperCase() as any,
          lastUpdated: new Date(),
        },
      });

      // 2. Update borrow transaction
      await tx.borrowtransaction.update({
        where: { id: report.transactionId },
        data: {
          status: 'RETURNED',
          returnDate: new Date(),
          returnCondition: recoveryCondition.toUpperCase() as any,
        },
      });

      // 3. Handle fines - mark as waived if exists
      const existingFine = await tx.fine.findFirst({
        where: {
          transactionId: report.transactionId,
          userId: report.userId,
        },
      });

      if (existingFine && ['UNPAID', 'PARTIAL'].includes(existingFine.status)) {
        await tx.fine.update({
          where: { id: existingFine.id },
          data: {
            status: 'WAIVED',
            notes: existingFine.notes ? 
              `${existingFine.notes}; Fine waived - book recovered` : 
              'Fine waived - book recovered',
          },
        });

        // Add transaction log
        await tx.transaction_log.create({
          data: {
            id: `tl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: 'FINE_WAIVED',
            fineId: existingFine.id,
            userId: report.userId,
            amount: existingFine.amountDue,
            action: 'Fine waived due to book recovery',
            notes: 'Book was found and returned - fine automatically waived',
            librarianId: librarianId,
          },
        });
      }

      // 4. Create condition history entry
      await BookConditionService.manualConditionUpdate({
        bookCopyId: report.bookCopyId,
        newCondition: recoveryCondition.toUpperCase() as any,
        reason: 'Book recovered after being reported lost',
        librarianId: librarianId,
        notes: recoveryNotes || 'Book found and returned to library',
      });

      // 5. Update lost/damaged report
      const updatedReport = await tx.lost_damaged_report.update({
        where: { id },
        data: {
          status: 'RESOLVED',
          resolutionType: 'WAIVED',
          resolutionDate: new Date(),
          resolutionNotes: recoveryNotes || 'Book recovered and returned',
          librarianId: librarianId,
          recoveryDate: new Date(),
          recoveryCondition: recoveryCondition.toUpperCase(),
          recoveryNotes: recoveryNotes,
          recoveredBy: librarianId,
          updatedAt: new Date(),
        },
      });

      // 6. Update book availability counts
      const bookCopies = await tx.bookcopy.findMany({
        where: { bookId: report.bookId },
        select: { status: true, condition: true },
      });

      const totalCopies = bookCopies.length;
      const availableCopies = bookCopies.filter(
        (copy) => copy.status === 'AVAILABLE' && copy.condition !== 'DAMAGED'
      ).length;

      await tx.book.update({
        where: { id: report.bookId },
        data: {
          totalCopies,
          availableCopies,
        },
      });

      return updatedReport;
    });

    return NextResponse.json({
      success: true,
      message: "Book successfully recovered and returned to library",
      data: result,
    });

  } catch (error) {
    console.error("Error recovering lost book:", error);
    return NextResponse.json(
      { error: "Failed to recover lost book" },
      { status: 500 }
    );
  }
}
