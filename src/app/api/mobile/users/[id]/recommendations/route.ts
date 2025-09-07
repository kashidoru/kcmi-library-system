import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/mobile/users/[id]/recommendations
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const userId = params.id;

    // Guard: userId required
    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Missing user id" } },
        { status: 400 }
      );
    }

    // 1) Gather user borrowing signals (recent first)
    //    Pull last 50 borrow transactions for signal strength
    const recentBorrows = await prisma.borrowtransaction.findMany({
      where: { userId },
      orderBy: { borrowDate: "desc" },
      take: 50,
      select: {
        bookcopy: {
          select: {
            book: {
              select: {
                id: true,
                category: true,
                shelfLocationPrefix: true,
                shelfLocation: true,
                author: true,
              },
            },
          },
        },
      },
    });

    // 2) Build preference scores
    const categoryScore = new Map<string, number>();
    const shelfPrefixScore = new Map<string, number>();
    const shelfLocationScore = new Map<string, number>();
    const authorScore = new Map<string, number>();

    for (const t of recentBorrows) {
      const book = t.bookcopy?.book;
      if (!book) continue;

      if (book.category) {
        categoryScore.set(book.category, (categoryScore.get(book.category) || 0) + 1);
      }
      if (book.shelfLocationPrefix) {
        shelfPrefixScore.set(
          book.shelfLocationPrefix,
          (shelfPrefixScore.get(book.shelfLocationPrefix) || 0) + 1
        );
      }
      if (book.shelfLocation) {
        shelfLocationScore.set(
          book.shelfLocation,
          (shelfLocationScore.get(book.shelfLocation) || 0) + 1
        );
      }
      if (book.author) {
        authorScore.set(book.author, (authorScore.get(book.author) || 0) + 1);
      }
    }

    // Utility to get top N keys by score
    const topKeys = (scoreMap: Map<string, number>, limit: number) =>
      [...scoreMap.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([key]) => key);

    const topCategories = topKeys(categoryScore, 3);
    const topShelfPrefixes = topKeys(shelfPrefixScore, 3);
    const topShelfLocations = topKeys(shelfLocationScore, 3);
    const topAuthors = topKeys(authorScore, 3);

    // 3) Exclusions: don't recommend books that the user is currently borrowing
    const activeUserBorrows = await prisma.borrowtransaction.findMany({
      where: { userId, returnDate: null },
      select: { bookcopy: { select: { bookId: true } } },
    });
    const excludeBookIds = new Set(
      activeUserBorrows
        .map((b) => b.bookcopy?.bookId)
        .filter((v): v is string => Boolean(v))
    );

    // 4) Build where OR conditions based on preferences
    const orClauses: any[] = [];
    if (topCategories.length > 0) {
      orClauses.push({ category: { in: topCategories } });
    }
    if (topShelfPrefixes.length > 0) {
      orClauses.push({ shelfLocationPrefix: { in: topShelfPrefixes } });
    }
    if (topShelfLocations.length > 0) {
      orClauses.push({ shelfLocation: { in: topShelfLocations } });
    }
    if (topAuthors.length > 0) {
      orClauses.push({ author: { in: topAuthors } });
    }

    // 5) Primary recommendations: match user signals and are available
    const primaryWhere: any = {
      isArchived: false,
      availableCopies: { gt: 0 },
      id: { notIn: [...excludeBookIds] },
    };
    if (orClauses.length > 0) {
      primaryWhere.OR = orClauses;
    }

    const primaryRecommendations = await prisma.book.findMany({
      where: primaryWhere,
      select: {
        id: true,
        title: true,
        author: true,
        category: true,
        ddcClassification: true,
        shelfLocation: true,
        shelfLocationPrefix: true,
        availableCopies: true,
        totalCopies: true,
        isbn: true,
        dateAdded: true,
      },
      orderBy: [
        { availableCopies: "desc" },
        { dateAdded: "desc" },
      ],
      take: 12,
    });

    // 6) Fallback recommendations if not enough matches
    let recommendations = primaryRecommendations;
    if (recommendations.length < 8) {
      const needed = 12 - recommendations.length;
      const fallback = await prisma.book.findMany({
        where: {
          isArchived: false,
          availableCopies: { gt: 0 },
          id: { notIn: [...excludeBookIds, ...recommendations.map((b) => b.id)] },
        },
        select: {
          id: true,
          title: true,
          author: true,
          category: true,
          ddcClassification: true,
          shelfLocation: true,
          shelfLocationPrefix: true,
          availableCopies: true,
          totalCopies: true,
          isbn: true,
          dateAdded: true,
        },
        orderBy: [{ dateAdded: "desc" }],
        take: needed,
      });
      recommendations = recommendations.concat(fallback);
    }

    return NextResponse.json({
      success: true,
      data: {
        preferences: {
          topCategories,
          topShelfPrefixes,
          topShelfLocations,
          topAuthors,
        },
        recommendations,
      },
    });
  } catch (error) {
    console.error("Mobile Recommendations API Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { message: "Failed to load recommendations" },
      },
      { status: 500 }
    );
  }
}


