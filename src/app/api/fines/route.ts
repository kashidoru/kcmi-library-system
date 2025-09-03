import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const userId = searchParams.get("userId");

    let whereClause: any = {};

    if (status) {
      whereClause.status = status.toUpperCase();
    }

    if (userId) {
      whereClause.userId = userId;
    }

    const fines = await prisma.fine.findMany({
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
      orderBy: {
        dateIssued: "desc",
      },
    });

    // Convert Decimal values to numbers for frontend compatibility
    const transformedFines = fines.map((fine) => ({
      ...fine,
      amount: Number(fine.amount),
      amountPaid: Number(fine.amountPaid),
      amountDue: Number(fine.amountDue),
    }));

    return NextResponse.json(transformedFines);
  } catch (error) {
    console.error("Error fetching fines:", error);
    return NextResponse.json(
      { error: "Failed to fetch fines" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      transactionId: transactionIdBody,
      borrowTransactionId,
      amount,
      status,
      reason,
      notes,
    } = body;

    // Support both `transactionId` (correct) and legacy `borrowTransactionId`
    const transactionId = transactionIdBody || borrowTransactionId;

    // Validate required fields
    if (!userId || !transactionId || !amount) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const parsedAmount = Number.parseFloat(String(amount));

    // Ensure related borrow transaction exists and compute daysOverdue if possible
    const borrow = await prisma.borrowtransaction.findUnique({
      where: { id: String(transactionId) },
      select: { dueDate: true }
    });
    const daysOverdue = borrow?.dueDate
      ? Math.max(
          0,
          Math.ceil(
            (Date.now() - new Date(borrow.dueDate).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 0;

    // Idempotency: if a fine for this borrow already exists and is not PAID, return it
    const existing = await prisma.fine.findFirst({
      where: {
        transactionId: String(transactionId),
        NOT: { status: 'PAID' as any },
      },
    });
    if (existing) {
      return NextResponse.json(existing, { status: 200 });
    }

    // Create fine (align with existing schema: flat foreign keys)
    const fine = await prisma.fine.create({
      data: {
        id: randomUUID(),
        transactionId: transactionId,
        userId: userId,
        amount: parsedAmount,
        amountDue: parsedAmount,
        amountPaid: 0,
        status: (status || "UNPAID").toUpperCase(),
        fineType: reason || "Overdue fine",
        notes,
        dateIssued: new Date(),
        daysOverdue,
      },
    });

    return NextResponse.json(fine, { status: 201 });
  } catch (error) {
    console.error("Error creating fine:", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: `Failed to create fine: ${message}` }, { status: 500 });
  }
}
