import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '../../auth';
import jsPDF from 'jspdf';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; fineId: string }> }
) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id: userId, fineId } = await params;

    // Verify that the user is accessing their own fine
    if (authResult.user?.id !== userId) {
      return NextResponse.json(
        { error: 'Forbidden: You can only access your own fines' },
        { status: 403 }
      );
    }

    // Fetch the fine with related data
    const fine = await prisma.fine.findUnique({
      where: { id: fineId },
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
        { error: 'Fine not found' },
        { status: 404 }
      );
    }

    // Verify the fine belongs to the requesting user
    if (fine.userId !== userId) {
      return NextResponse.json(
        { error: 'Forbidden: This fine does not belong to you' },
        { status: 403 }
      );
    }

    // Generate compact Statement of Account PDF
    const doc = new jsPDF({
      unit: 'mm',
      format: [80, 140],
    });

    let y = 5;

    // Add header
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('STATEMENT OF ACCOUNT', 40, y, { align: 'center' });
    y += 5;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('School Library', 40, y, { align: 'center' });
    y += 4;
    doc.text(new Date().toLocaleDateString(), 40, y, { align: 'center' });
    y += 6;

    // Add a separator line
    doc.setLineWidth(0.3);
    doc.line(5, y, 75, y);
    y += 5;

    // Borrower Information
    const borrowerName = fine.user
      ? `${fine.user.firstName} ${fine.user.lastName}`
      : 'Unknown';
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('BORROWER', 5, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(borrowerName, 5, y);
    y += 3.5;
    doc.text(`ID: ${fine.userId}`, 5, y);
    y += 5;

    // Fine Details
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('FINE DETAILS', 5, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(`Fine ID: ${fine.id}`, 5, y);
    y += 3.5;

    // Wrap long book titles
    const bookTitle =
      fine.borrowtransaction?.book?.title || 'Unknown Book';
    const wrappedTitle = doc.splitTextToSize(`Book: ${bookTitle}`, 70);
    doc.text(wrappedTitle, 5, y);
    y += wrappedTitle.length * 3.5;

    const fineType = fine.fineType || fine.notes || 'Overdue fine';
    doc.text(`Type: ${fineType}`, 5, y);
    y += 3.5;
    doc.text(
      `Issued: ${fine.dateIssued ? new Date(fine.dateIssued).toLocaleDateString() : 'N/A'}`,
      5,
      y
    );
    y += 6;

    // Amount box - highlighted
    doc.setLineWidth(0.5);
    doc.rect(5, y, 70, 15);
    y += 5;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('AMOUNT TO PAY:', 40, y, { align: 'center' });
    y += 5;
    doc.setFontSize(14);
    const amountDue = fine.amountDue ?? fine.amount;
    doc.text(`₱${amountDue.toFixed(2)}`, 40, y, { align: 'center' });
    y += 8;

    // Instructions
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('PAYMENT STEPS:', 5, y);
    y += 3.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.text('1. Present to cashier', 5, y);
    y += 3;
    doc.text('2. Pay the amount above', 5, y);
    y += 3;
    doc.text('3. Get cashier receipt', 5, y);
    y += 3;
    doc.text('4. Show receipt to librarian', 5, y);
    y += 5;

    // Librarian signature field
    doc.setLineWidth(0.3);
    doc.line(5, y, 75, y);
    y += 3;
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.text('LIBRARIAN SIGNATURE:', 5, y);
    y += 8;

    // Signature line
    doc.setLineWidth(0.2);
    doc.line(5, y, 45, y);
    y += 3;
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.text('Date: ____________', 5, y);
    y += 5;

    // Footer
    doc.setFontSize(5);
    doc.text(
      'System Generated - No signature required for validity',
      40,
      y,
      { align: 'center' }
    );

    // Generate PDF as buffer
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));

    // Return PDF with appropriate headers
    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="SOA_${fine.id}_${new Date().toISOString().split('T')[0]}.pdf"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    console.error('Error generating Statement of Account:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate Statement of Account',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

