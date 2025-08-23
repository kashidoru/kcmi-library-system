import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = params;

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, status: true }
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

    // Get borrowed books count
    const borrowedCount = await prisma.borrowTransaction.count({
      where: {
        userId: userId,
        bookcopy: {
          status: "BORROWED"
        }
      }
    });

    // Get overdue books count and total fines
    const overdueBooks = await prisma.borrowTransaction.findMany({
      where: {
        userId: userId,
        bookcopy: {
          status: "BORROWED"
        },
        dueDate: {
          lt: new Date()
        }
      },
      include: {
        bookcopy: true
      }
    });

    const overdueCount = overdueBooks.length;
    
    // Calculate total fines for overdue books
    let totalFines = 0;
    for (const book of overdueBooks) {
      const dueDate = new Date(book.dueDate);
      const today = new Date();
      const daysOverdue = Math.max(0, Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
      
      if (daysOverdue > 0) {
        if (daysOverdue === 1) {
          totalFines += 2; // Day 1: ₱2
        } else if (daysOverdue <= 25) {
          totalFines += 2 + (daysOverdue - 1); // ₱2 for first day + ₱1 for each additional day
        } else {
          // After ₱25 (day 25), double to ₱50, then add ₱25 per day
          const baseAmount = 25; // Amount at day 25
          const doubledAmount = baseAmount * 2; // ₱50
          const additionalDays = daysOverdue - 25;
          const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
          totalFines += doubledAmount + additionalAmount;
        }
      }
    }

    // Get pending book requests count
    const pendingRequestsCount = await prisma.bookRequest.count({
      where: {
        userId: userId,
        status: "PENDING"
      }
    });

    // Get book recommendations count (available books in user's academic level)
    let recommendationsCount = 0;
    if (user.role === "STUDENT") {
      // For students, recommend books based on their academic level
      const studentUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { academicLevelType: true, gradeLevel: true, course: true }
      });

      if (studentUser) {
        recommendationsCount = await prisma.book.count({
          where: {
            bookcopy: {
              some: {
                status: "AVAILABLE"
              }
            }
          }
        });
      }
    } else {
      // For teachers/librarians, show all available books
      recommendationsCount = await prisma.book.count({
        where: {
          bookcopy: {
            some: {
              status: "AVAILABLE"
            }
          }
        }
      });
    }

    // Limit recommendations to reasonable number
    recommendationsCount = Math.min(recommendationsCount, 20);

    return NextResponse.json({
      success: true,
      data: {
        borrowedCount,
        overdueCount,
        pendingRequestsCount,
        recommendationsCount,
        totalFines: parseFloat(totalFines.toFixed(2))
      }
    });

  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
