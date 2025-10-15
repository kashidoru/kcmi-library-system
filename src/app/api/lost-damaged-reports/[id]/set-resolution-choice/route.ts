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

    // Determine effective librarianId (ignore placeholders)
    let effectiveLibrarianId: string | null = null;
    if (librarianId && librarianId !== 'system' && librarianId !== 'current_librarian') {
      const librarian = await prisma.user.findUnique({ where: { id: librarianId } });
      if (librarian) {
        effectiveLibrarianId = librarian.id;
      } else {
        console.log("⚠️ Set Resolution Choice API: Librarian not found, setting null", librarianId);
      }
    }

    console.log("🔧 Set Resolution Choice API: Updating report...");
    
    let updated: any;
    
    if (normalizedChoice === "PAY") {
      // For PAY: Upsert fine record and update transaction/copy status
      console.log("🔧 Set Resolution Choice API: Processing PAY resolution...");
      
      // Get the borrow transaction
      const borrowTransaction = await prisma.borrowtransaction.findUnique({
        where: { id: report.transactionId }
      });
      
      if (!borrowTransaction) {
        console.log("❌ Set Resolution Choice API: Borrow transaction not found:", report.transactionId);
        return NextResponse.json({ error: "Borrow transaction not found" }, { status: 404 });
      }
      
      // Upsert fine record to avoid duplicate on retries (unique on transactionId)
      const fine = await prisma.fine.upsert({
        where: { transactionId: report.transactionId },
        update: {
          amount: report.fineAmount || 0,
          amountDue: report.fineAmount || 0,
          status: 'UNPAID',
          notes: notes ?? undefined
        },
        create: {
          id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          transactionId: report.transactionId,
          userId: report.userId,
          amount: report.fineAmount || 0,
          amountDue: report.fineAmount || 0,
          fineType: `${report.reportType} book fine`,
          daysOverdue: 0,
          status: 'UNPAID',
          notes: notes ?? undefined
        }
      });
      
      console.log("✅ Set Resolution Choice API: Created fine:", fine.id);
      
      // Update the report (mark as ON_PROCESS with FINE_SET until paid)
      updated = await prisma.lost_damaged_report.update({
        where: { id },
        data: {
          resolutionChoice: normalizedChoice as any,
          resolutionType: 'FINE_SET' as any,
          status: 'ON_PROCESS' as any,
          resolutionDate: new Date(),
          resolutionNotes: notes ?? report.resolutionNotes ?? null,
          librarianId: effectiveLibrarianId ?? report.librarianId ?? null,
        },
      });
      
      // Update borrow transaction status
      await prisma.borrowtransaction.update({
        where: { id: report.transactionId },
        data: {
          status: report.reportType === 'LOST' ? 'LOST' : 'DAMAGED' as any
        }
      });
      
      // Update book copy status
      await prisma.bookcopy.update({
        where: { id: report.bookCopyId },
        data: {
          status: report.reportType === 'LOST' ? 'LOST' : 'DAMAGED' as any
        }
      });
      
      console.log("✅ Set Resolution Choice API: Updated transaction and book copy status");
      
    } else if (normalizedChoice === "REPLACE") {
      // For REPLACE: Mark as ON_PROCESS for replacement, no extra fields required
      console.log("🔧 Set Resolution Choice API: Processing REPLACE resolution...");
      
      updated = await prisma.lost_damaged_report.update({
        where: { id },
        data: {
          resolutionChoice: normalizedChoice as any,
          resolutionType: 'REPLACEMENT' as any,
          status: 'ON_PROCESS' as any,
          replacementStatus: 'PENDING_REPLACEMENT' as any,
          resolutionNotes: notes ?? report.resolutionNotes ?? null,
          librarianId: effectiveLibrarianId ?? report.librarianId ?? null,
        },
      });
    }

    // Ensure updated is defined
    if (!updated) {
      console.log("❌ Set Resolution Choice API: No update performed");
      return NextResponse.json({ error: "Failed to update report" }, { status: 500 });
    }

    console.log("✅ Set Resolution Choice API: Update successful:", {
      id: updated.id,
      resolutionChoice: updated.resolutionChoice,
      replacementStatus: updated.replacementStatus,
      status: updated.status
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
