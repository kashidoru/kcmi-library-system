import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const {
      amount,
      amountPaid,
      amountDue,
      status,
      datePaid,
      paymentMethod,
      notes,
    } = body;

    // Update fine - only update fields that exist in current database
    const updateData = {
      ...(amount !== undefined && { amount: parseFloat(amount) }),
      ...(amountPaid !== undefined && { amountPaid: parseFloat(amountPaid) }),
      ...(amountDue !== undefined && { amountDue: parseFloat(amountDue) }),
      ...(status && { status: status.toUpperCase() }),
      ...(datePaid && { datePaid: new Date(datePaid) }),
      ...(paymentMethod && { paymentMethod }),
      ...(notes && { notes }),
    };

    // Log what we're trying to update
    console.log('Updating fine with data:', updateData);

    const updatedFine = await prisma.fine.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        borrowtransaction: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
              },
            },
          },
        },
      },
    });

    // If fine status is changed to PAID, update the associated lost/damaged report
    // Only mark as resolved when fine is completely paid (amountDue = 0 or status = PAID or amountPaid >= amount)
    const isFullyPaid = status === 'PAID' || 
                        (updatedFine.amountDue !== undefined && updatedFine.amountDue <= 0) ||
                        (updatedFine.amountPaid !== undefined && updatedFine.amount !== undefined && 
                         updatedFine.amountPaid >= updatedFine.amount);
    
    if (isFullyPaid) {
      try {
        // Find the associated lost/damaged report
        const lostDamagedReport = await prisma.lost_damaged_report.findFirst({
          where: {
            transactionId: updatedFine.transactionId,
            resolutionType: 'FINE_PAID', // Only update reports that are waiting for fine payment
          },
        });

        if (lostDamagedReport) {
          // Update the report to indicate the fine has been completely paid and resolved
          await prisma.lost_damaged_report.update({
            where: { id: lostDamagedReport.id },
            data: {
              status: 'RESOLVED', // Mark as resolved
              resolutionType: 'FINE_PAID_COMPLETE', // Indicates fine is fully paid and case is complete
              resolutionDate: new Date(), // Set resolution date when fine is paid
              resolutionNotes: lostDamagedReport.resolutionNotes 
                ? `${lostDamagedReport.resolutionNotes}\n\nFine payment completed on ${new Date().toLocaleDateString()}`
                : `Fine payment completed on ${new Date().toLocaleDateString()}`,
              updatedAt: new Date(),
            },
          });

          console.log(`✅ Updated lost/damaged report ${lostDamagedReport.id} to RESOLVED (FINE_PAID_COMPLETE) after fine payment`);
        }
      } catch (error) {
        console.error('Error updating associated lost/damaged report:', error);
        // Don't fail the fine update if the report update fails
      }
    }

    return NextResponse.json(updatedFine);
  } catch (error) {
    console.error("Error updating fine:", error);
    return NextResponse.json(
      { error: "Failed to update fine" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const fine = await prisma.fine.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        borrowtransaction: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
              },
            },
          },
        },
      },
    });

    if (!fine) {
      return NextResponse.json(
        { error: "Fine not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(fine);
  } catch (error) {
    console.error("Error fetching fine:", error);
    return NextResponse.json(
      { error: "Failed to fetch fine" },
      { status: 500 }
    );
  }
}
