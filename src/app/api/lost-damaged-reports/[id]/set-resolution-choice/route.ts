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
    
    const { resolutionChoice, librarianId, notes, fineAmount } = body as {
      resolutionChoice?: "PAY" | "REPLACE" | string;
      librarianId?: string;
      notes?: string;
      fineAmount?: number | string;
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

    // Allow setting resolution choice if:
    // 1. Report is PENDING
    // 2. Report is ON_PROCESS but no resolution choice has been set yet
    // 3. Report is ON_PROCESS with the same resolution choice (to allow updating fine amount)
    const reportStatus = String(report.status || "").toUpperCase();
    const currentResolutionChoice = String(report.resolutionChoice || "").toUpperCase();
    const isPending = reportStatus === "PENDING";
    const isOnProcessWithoutChoice = reportStatus === "ON_PROCESS" && !report.resolutionChoice;
    const isOnProcessWithSameChoice = reportStatus === "ON_PROCESS" && 
                                      currentResolutionChoice === normalizedChoice &&
                                      normalizedChoice === "PAY"; // Only allow updates for PAY (to update fine amount)
    
    if (!isPending && !isOnProcessWithoutChoice && !isOnProcessWithSameChoice) {
      console.log("❌ Set Resolution Choice API: Report not in valid state:", {
        status: report.status,
        resolutionChoice: report.resolutionChoice,
        requestedChoice: normalizedChoice,
        canSet: isPending || isOnProcessWithoutChoice || isOnProcessWithSameChoice
      });
      return NextResponse.json(
        { 
          error: `Cannot set resolution choice. Report status is "${report.status}". Only PENDING reports, ON_PROCESS reports without a resolution choice, or ON_PROCESS reports with the same PAY resolution choice (to update fine amount) can set this.`,
          currentStatus: report.status,
          hasResolutionChoice: !!report.resolutionChoice,
          currentResolutionChoice: report.resolutionChoice
        },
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
    let computedFineAmount: number | null = null;
    
    if (normalizedChoice === "PAY") {
      // For PAY: Validate fine amount and create fine record
      console.log("🔧 Set Resolution Choice API: Processing PAY resolution...");
      
      // Validate fine amount
      computedFineAmount = fineAmount !== undefined 
        ? parseFloat(String(fineAmount))
        : (report.fineAmount || report.replacementCost || 0);
      
      if (!computedFineAmount || computedFineAmount <= 0 || Number.isNaN(computedFineAmount)) {
        console.log("❌ Set Resolution Choice API: Invalid fine amount:", computedFineAmount);
        return NextResponse.json(
          { error: "Fine amount must be greater than 0. Please set a valid fine amount." },
          { status: 400 }
        );
      }
      
      // Get the borrow transaction
      const borrowTransaction = await prisma.borrowtransaction.findUnique({
        where: { id: report.transactionId }
      });
      
      if (!borrowTransaction) {
        console.log("❌ Set Resolution Choice API: Borrow transaction not found:", report.transactionId);
        return NextResponse.json({ error: "Borrow transaction not found" }, { status: 404 });
      }
      
      // Check if a fine already exists for this transaction
      const existingFine = await prisma.fine.findUnique({
        where: { transactionId: report.transactionId },
      });
      
      if (existingFine) {
        console.log("⚠️ Set Resolution Choice API: Fine already exists, updating it");
        // Update existing fine
        await prisma.fine.update({
          where: { id: existingFine.id },
          data: {
            amount: computedFineAmount,
            amountDue: computedFineAmount,
            amount: computedFineAmount,
            amountDue: computedFineAmount,
            status: 'UNPAID',
            notes: notes ?? existingFine.notes ?? undefined
          }
        });
      } else {
        // Create new fine record
        const fine = await prisma.fine.create({
          data: {
            id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            transactionId: report.transactionId,
            userId: report.userId,
            amount: parsedFineAmount,
            amountPaid: 0,
            amountDue: parsedFineAmount,
            fineType: `${report.reportType} book fine`,
            daysOverdue: 0,
            status: 'UNPAID',
            notes: notes ?? `Fine for ${report.reportType.toLowerCase()} book`
          }
        });
        console.log("✅ Set Resolution Choice API: Created fine:", fine.id);
      }
      
      // Update the report (mark as ON_PROCESS with FINE_PAID to indicate fine is set but not paid)
      updated = await prisma.lost_damaged_report.update({
        where: { id },
        data: {
          resolutionChoice: normalizedChoice as any,
          status: 'ON_PROCESS' as any,
          resolutionType: 'FINE_PAID' as any, // Indicates fine is set but waiting for payment
          fineAmount: computedFineAmount,
          resolutionDate: null, // Don't set resolution date until fine is paid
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
          : computedFineAmount !== null
          ? `Fine of ₱${computedFineAmount.toFixed(2)} has been set. The report is now in 'On Process' status. Please process the payment in the Fine Management module. The report will be automatically resolved once the fine is fully paid.`
          : "Fine has been set successfully. The report is now in 'On Process' status. Please process the payment in the Fine Management module. The report will be automatically resolved once the fine is fully paid.`,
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
