import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string; bookId: string } }
) {
  try {
    const { userId, bookId } = params;
    const body = await request.json();
    const { condition, notes, returnDate } = body;

    // Validate required fields
    if (!condition) {
      return NextResponse.json(
        { success: false, error: "Book condition is required" },
        { status: 400 }
      );
    }

    // Validate user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true }
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "User account is not active" },
        { status: 403 }
      );
    }

    // Find the borrow transaction for this book
    const borrowTransaction = await prisma.borrowTransaction.findFirst({
      where: {
        userId: userId,
        bookId: bookId,
        bookcopy: {
          status: "BORROWED"
        }
      },
      include: {
        book: true,
        bookcopy: true
      }
    });

    if (!borrowTransaction) {
      return NextResponse.json(
        { success: false, error: "Book is not currently borrowed by this user" },
        { status: 400 }
      );
    }

    // Calculate fine if overdue
    const dueDate = new Date(borrowTransaction.dueDate);
    const actualReturnDate = returnDate ? new Date(returnDate) : new Date();
    const daysOverdue = Math.max(0, Math.ceil((actualReturnDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
    
    let fineAmount = 0;
    if (daysOverdue > 0) {
      if (daysOverdue === 1) {
        fineAmount = 2; // Day 1: ₱2
      } else if (daysOverdue <= 25) {
        fineAmount = 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
      } else {
        // After ₱25 (day 25), double to ₱50, then add ₱25 per day
        const baseAmount = 25; // Amount at day 25
        const doubledAmount = baseAmount * 2; // ₱50
        const additionalDays = daysOverdue - 25;
        const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
        fineAmount = doubledAmount + additionalAmount;
      }
    }

    // Create return transaction
    const returnTransaction = await prisma.returnTransaction.create({
      data: {
        borrowTransactionId: borrowTransaction.id,
        returnDate: actualReturnDate,
        returnCondition: condition,
        notes: notes || `Returned via mobile app. Fine: ₱${fineAmount.toFixed(2)}`,
        librarianId: "mobile-user", // Indicate this was done via mobile
        fineAmount: fineAmount
      }
    });

    // Update book copy status to available
    await prisma.bookCopy.update({
      where: { id: borrowTransaction.bookCopyId },
      data: { status: "AVAILABLE" }
    });

    // Update borrow transaction status
    await prisma.borrowTransaction.update({
      where: { id: borrowTransaction.id },
      data: { 
        status: "RETURNED",
        notes: `Returned via mobile app on ${actualReturnDate.toISOString()}`
      }
    });

    // Create fine record if overdue
    if (fineAmount > 0) {
      await prisma.fine.create({
        data: {
          userId: userId,
          borrowTransactionId: borrowTransaction.id,
          amount: fineAmount,
          amountDue: fineAmount,
          status: "PENDING",
          notes: `Fine for overdue book: ${borrowTransaction.book.title}. Returned ${daysOverdue} days late.`,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: returnTransaction.id,
        bookId: bookId,
        returnDate: actualReturnDate.toISOString(),
        condition: condition,
        fineAmount: fineAmount,
        message: fineAmount > 0 
          ? `Book returned successfully. Fine of ₱${fineAmount.toFixed(2)} has been applied.`
          : "Book returned successfully"
      }
    });

  } catch (error) {
    console.error("Error processing book return:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
