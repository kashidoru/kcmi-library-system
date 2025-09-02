import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '../../../../../../../../lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; fineId: string } }
) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: userId, fineId } = params;

    // Get fine details with related information
    const fine = await prisma.fine.findFirst({
      where: {
        id: fineId,
        userId
      },
      include: {
        borrowtransaction: {
          include: {
            book: {
              select: {
                id: true,
                title: true,
                author: true,
                isbn: true
              }
            }
          }
        },
        transactionLogs: {
          include: {
            librarian: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: {
            timestamp: 'desc'
          }
        }
      }
    });

    if (!fine) {
      return NextResponse.json({ error: 'Fine not found' }, { status: 404 });
    }

    // Format response
    const response = {
      id: fine.id,
      transactionId: fine.transactionId,
      amount: fine.amount,
      amountPaid: fine.amountPaid,
      amountDue: fine.amountDue,
      fineType: fine.fineType,
      daysOverdue: fine.daysOverdue,
      status: fine.status,
      dateIssued: fine.dateIssued,
      notes: fine.notes,
      book: fine.borrowtransaction.book,
      borrowTransaction: {
        borrowDate: fine.borrowtransaction.borrowDate,
        dueDate: fine.borrowtransaction.dueDate
      },
      paymentHistory: fine.transactionLogs
        .filter(log => log.action === 'PAYMENT')
        .map(log => ({
          id: log.id,
          amount: log.amount,
          paymentMethod: log.notes,
          datePaid: log.timestamp,
          librarianId: log.librarianId,
          librarianName: log.librarian ? 
            `${log.librarian.firstName} ${log.librarian.lastName}` : 'System'
        }))
    };

    return NextResponse.json({
      success: true,
      data: { fine: response }
    });

  } catch (error) {
    console.error('Error fetching fine details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
