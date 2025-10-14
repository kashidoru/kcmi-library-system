import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const reportType = searchParams.get("reportType");
    const userId = searchParams.get("userId");

    let whereClause: any = {};

    if (status && status !== "all") {
      whereClause.status = status.toUpperCase();
    }

    if (reportType && reportType !== "all") {
      whereClause.reportType = reportType.toUpperCase();
    }

    if (userId) {
      whereClause.userId = userId;
    }

    const reports = await prisma.lost_damaged_report.findMany({
      where: whereClause,
      orderBy: {
        reportDate: "desc",
      },
    });

    // Fetch related data separately to avoid relation issues
    const reportsWithRelations = await Promise.all(
      reports.map(async (report) => {
        const [user, book, bookcopy, borrowtransaction, librarian] = await Promise.all([
          prisma.user.findUnique({
            where: { id: report.userId },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              role: true,
            },
          }),
          prisma.book.findUnique({
            where: { id: report.bookId },
            select: {
              id: true,
              title: true,
              author: true,
              isbn: true,
            },
          }),
          prisma.bookcopy.findUnique({
            where: { id: report.bookCopyId },
            select: {
              id: true,
              copyNumber: true,
              condition: true,
            },
          }),
          prisma.borrowtransaction.findUnique({
            where: { id: report.transactionId },
            select: {
              id: true,
              borrowDate: true,
              dueDate: true,
            },
          }),
          report.librarianId ? prisma.user.findUnique({
            where: { id: report.librarianId },
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          }) : null,
        ]);

        return {
          ...report,
          user,
          book,
          bookcopy,
          borrowtransaction,
          librarian,
        };
      })
    );

    // Transform the data to include borrower name and book title
    const transformedReports = reportsWithRelations.map((report) => ({
      id: report.id,
      reportType: report.reportType,
      borrowerName: report.user ? `${report.user.firstName} ${report.user.lastName}` : 'Unknown User',
      borrowerEmail: report.user?.email || '',
      borrowerRole: report.user?.role || '',
      bookTitle: report.book?.title || 'Unknown Book',
      bookAuthor: report.book?.author || '',
      bookId: report.book?.id || '',
      bookIsbn: report.book?.isbn || '',
      bookCopyId: report.bookcopy?.id || '',
      bookCopyNumber: report.bookcopy?.copyNumber || 0,
      bookCopyCondition: report.bookcopy?.condition || '',
      transactionId: report.borrowtransaction?.id || '',
      borrowDate: report.borrowtransaction?.borrowDate || null,
      dueDate: report.borrowtransaction?.dueDate || null,
      reportDate: report.reportDate,
      reportedBy: report.reportedBy,
      description: report.description,
      replacementCost: Number(report.replacementCost) || 0,
      fineAmount: Number(report.fineAmount) || 0,
      status: report.status,
      resolutionDate: report.resolutionDate,
      resolutionType: report.resolutionType,
      resolutionNotes: report.resolutionNotes,
      resolutionChoice: report.resolutionChoice,
      replacementStatus: report.replacementStatus,
      replacementBookCopyId: report.replacementBookCopyId,
      replacementVerifiedDate: report.replacementVerifiedDate,
      replacementVerifiedBy: report.replacementVerifiedBy,
      librarianName: report.librarian 
        ? `${report.librarian.firstName} ${report.librarian.lastName}`
        : null,
    }));

    return NextResponse.json(transformedReports);
  } catch (error) {
    console.error("Error fetching lost/damaged reports:", error);
    return NextResponse.json(
      { error: "Failed to fetch lost/damaged reports" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      reportType,
      bookId,
      bookCopyId,
      userId,
      transactionId,
      reportedBy,
      description,
      replacementCost,
      fineAmount,
    } = body;

    // Validate required fields
    if (!reportType || !bookId || !bookCopyId || !userId || !transactionId || !description) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Verify the transaction exists and belongs to the user
    const transaction = await prisma.borrowtransaction.findFirst({
      where: {
        id: transactionId,
        userId,
        bookId,
        bookCopyId,
        status: "ACTIVE",
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Invalid transaction or book not currently borrowed by user" },
        { status: 400 }
      );
    }

    // Create report
    const report = await prisma.lost_damaged_report.create({
      data: {
        id: randomUUID(),
        reportType: reportType.toUpperCase() as any,
        bookId,
        bookCopyId,
        userId,
        transactionId,
        reportDate: new Date(),
        reportedBy: reportedBy.toUpperCase() as any,
        description,
        replacementCost: parseFloat(replacementCost) || 0,
        fineAmount: parseFloat(fineAmount) || 0,
        status: "PENDING",
      },
    });

    return NextResponse.json(report, { status: 201 });
  } catch (error) {
    console.error("Error creating lost/damaged report:", error);
    return NextResponse.json(
      { error: "Failed to create lost/damaged report" },
      { status: 500 }
    );
  }
}
