import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "weekly"; // weekly or monthly

    let trends: any[] = [];

    if (period === "weekly") {
      // Get weekly trends for the last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - (i * 7 + 7));
        const endDate = new Date();
        endDate.setDate(endDate.getDate() - (i * 7));

        const weekLabel = `Week ${4 - i}`;

        // Count borrows for this week
        const borrows = await prisma.borrowtransaction.count({
          where: {
            borrowDate: {
              gte: startDate,
              lt: endDate,
            },
          },
        });

        // Count returns for this week
        const returns = await prisma.borrowtransaction.count({
          where: {
            returnDate: {
              gte: startDate,
              lt: endDate,
            },
          },
        });

        trends.push({
          week: weekLabel,
          borrows,
          returns,
        });
      }
    } else {
      // Get monthly trends for the last 6 months
      for (let i = 5; i >= 0; i--) {
        const startDate = new Date();
        startDate.setMonth(startDate.getMonth() - i - 1);
        startDate.setDate(1);
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() - i);
        endDate.setDate(0);

        const monthLabel = startDate.toLocaleDateString("en-US", { month: "short" });

        // Count borrows for this month
        const borrows = await prisma.borrowtransaction.count({
          where: {
            borrowDate: {
              gte: startDate,
              lt: endDate,
            },
          },
        });

        // Count returns for this month
        const returns = await prisma.borrowtransaction.count({
          where: {
            returnDate: {
              gte: startDate,
              lt: endDate,
            },
          },
        });

        trends.push({
          week: monthLabel,
          borrows,
          returns,
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: trends,
    });
  } catch (error) {
    console.error("Error fetching trends:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch trends" },
      { status: 500 }
    );
  }
}

