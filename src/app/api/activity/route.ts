import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "10");
    const type = searchParams.get("type");

    let activities: any[] = [];

    // Get recent borrow transactions
    if (!type || type === "borrow") {
      const borrowTransactions = await prisma.borrowtransaction.findMany({
        take: limit,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          book: {
            select: {
              title: true,
              author: true,
            },
          },
        },
        orderBy: {
          borrowDate: "desc",
        },
      });

      activities.push(
        ...borrowTransactions.map((transaction) => ({
          id: transaction.id,
          type: "borrow",
          description: `Book borrowed: ${transaction.book.title}`,
          timestamp: transaction.borrowDate,
          status: "completed",
          user: `${transaction.user.firstName} ${transaction.user.lastName}`,
          bookTitle: transaction.book.title,
          dueDate: transaction.dueDate,
        }))
      );
    }

    // Get recent returns
    if (!type || type === "return") {
      const returnTransactions = await prisma.borrowtransaction.findMany({
        where: {
          returnDate: {
            not: null,
          },
        },
        take: limit,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          book: {
            select: {
              title: true,
              author: true,
            },
          },
        },
        orderBy: {
          returnDate: "desc",
        },
      });

      activities.push(
        ...returnTransactions.map((transaction) => ({
          id: transaction.id,
          type: "return",
          description: `Book returned: ${transaction.book.title}`,
          timestamp: transaction.returnDate,
          status: "completed",
          user: `${transaction.user.firstName} ${transaction.user.lastName}`,
          bookTitle: transaction.book.title,
        }))
      );
    }

    // Get overdue books
    if (!type || type === "overdue") {
      const overdueTransactions = await prisma.borrowtransaction.findMany({
        where: {
          returnDate: null,
          dueDate: {
            lt: new Date(),
          },
        },
        take: limit,
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          book: {
            select: {
              title: true,
              author: true,
            },
          },
        },
        orderBy: {
          dueDate: "asc",
        },
      });

      activities.push(
        ...overdueTransactions.map((transaction) => ({
          id: transaction.id,
          type: "overdue",
          description: `Overdue book: ${transaction.book.title}`,
          timestamp: transaction.dueDate,
          status: "pending",
          user: `${transaction.user.firstName} ${transaction.user.lastName}`,
          bookTitle: transaction.book.title,
          dueDate: transaction.dueDate,
        }))
      );
    }

    // Get recent user registrations
    if (!type || type === "registration") {
      const recentUsers = await prisma.user.findMany({
        where: {
          status: "PENDING",
        },
        take: limit,
        orderBy: {
          dateCreated: "desc",
        },
      });

      activities.push(
        ...recentUsers.map((user) => ({
          id: user.id,
          type: "registration",
          description: `New user registration: ${user.firstName} ${user.lastName}`,
          timestamp: user.dateCreated,
          status: "pending",
          user: `${user.firstName} ${user.lastName}`,
        }))
      );
    }

    // Sort all activities by timestamp and take the most recent ones
    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    activities = activities.slice(0, limit);

    return NextResponse.json(activities);
  } catch (error) {
    console.error("Error fetching activity:", error);
    return NextResponse.json(
      { error: "Failed to fetch activity" },
      { status: 500 }
    );
  }
}
