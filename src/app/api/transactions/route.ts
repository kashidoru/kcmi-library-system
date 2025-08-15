import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      type,
      fineId,
      userId,
      amount,
      action,
      notes,
      librarianId,
    } = body;

    // Validate required fields
    if (!type || !fineId || !userId || !action) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Create transaction log
    const transaction = await prisma.transactionLog.create({
      data: {
        type: type.toUpperCase(),
        fineId,
        userId,
        amount: amount || 0,
        action: action.toUpperCase(),
        notes,
        librarianId,
        timestamp: new Date(),
      },
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    console.error("Error creating transaction log:", error);
    return NextResponse.json(
      { error: "Failed to create transaction log" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const userId = searchParams.get("userId");
    const limit = parseInt(searchParams.get("limit") || "50");

    let whereClause: any = {};

    if (type) {
      whereClause.type = type.toUpperCase();
    }

    if (userId) {
      whereClause.userId = userId;
    }

    const transactions = await prisma.transactionLog.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        fine: {
          include: {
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
        },
      },
      orderBy: {
        timestamp: "desc",
      },
      take: limit,
    });

    return NextResponse.json(transactions);
  } catch (error) {
    console.error("Error fetching transaction logs:", error);
    return NextResponse.json(
      { error: "Failed to fetch transaction logs" },
      { status: 500 }
    );
  }
}
