import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: { userId: string; bookId: string } }
) {
  try {
    const { userId, bookId } = params;

    // Validate user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true, role: true }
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

    // Check if book is overdue
    const dueDate = new Date(borrowTransaction.dueDate);
    const today = new Date();
    const daysOverdue = Math.max(0, Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
    
    if (daysOverdue > 0) {
      return NextResponse.json(
        { success: false, error: "Cannot renew overdue books. Please return the book first." },
        { status: 400 }
      );
    }

    // Check renewal limit
    const maxRenewals = 2; // Default max renewals
    const currentRenewalCount = borrowTransaction.renewalCount || 0;
    
    if (currentRenewalCount >= maxRenewals) {
      return NextResponse.json(
        { success: false, error: `Maximum renewal limit (${maxRenewals}) reached for this book.` },
        { status: 400 }
      );
    }

    // Check if there are any holds on the book
    const hasHolds = await prisma.bookReservation.findFirst({
      where: {
        bookId: bookId,
        status: "ACTIVE"
      }
    });

    if (hasHolds) {
      return NextResponse.json(
        { success: false, error: "Cannot renew this book. It has active holds from other users." },
        { status: 400 }
      );
    }

    // Calculate new due date based on user role
    let newDueDate: Date;
    const currentDueDate = new Date(borrowTransaction.dueDate);
    
    if (user.role === "STUDENT") {
      // Students: 3 days from current due date
      newDueDate = new Date(currentDueDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    } else if (user.role === "TEACHER") {
      // Teachers: 7 days from current due date
      newDueDate = new Date(currentDueDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else {
      // Librarians: 14 days from current due date
      newDueDate = new Date(currentDueDate.getTime() + 14 * 24 * 60 * 60 * 1000);
    }

    // Update the borrow transaction
    const updatedTransaction = await prisma.borrowTransaction.update({
      where: { id: borrowTransaction.id },
      data: {
        dueDate: newDueDate,
        renewalCount: currentRenewalCount + 1,
        notes: `Renewed via mobile app. New due date: ${newDueDate.toISOString()}. Renewal count: ${currentRenewalCount + 1}/${maxRenewals}`
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updatedTransaction.id,
        bookId: bookId,
        oldDueDate: borrowTransaction.dueDate,
        newDueDate: newDueDate.toISOString(),
        renewalCount: currentRenewalCount + 1,
        maxRenewals: maxRenewals,
        message: `Book renewed successfully. New due date: ${newDueDate.toLocaleDateString()}`
      }
    });

  } catch (error) {
    console.error("Error processing book renewal:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
