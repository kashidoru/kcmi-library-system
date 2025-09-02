import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '../auth';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Verify authentication
    const authResult = await verifyAuth(request);
    if (!authResult.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = params.id;

    // Get payment history for user's fines
    const payments = await prisma.transaction_log.findMany({
      where: {
        userId,
        action: 'PAYMENT'
      },
      include: {
        fine: {
          include: {
            borrowtransaction: {
              include: {
                book: {
                  select: {
                    title: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: {
        timestamp: 'desc'
      }
    });

    // Format payments
    const formattedPayments = payments.map(payment => ({
      id: payment.id,
      fineId: payment.fineId,
      amount: payment.amount,
      paymentMethod: payment.notes?.replace(/^.*?payment:?\s*/i, '') || 'Unknown',
      datePaid: payment.timestamp,
      librarianId: payment.librarianId,
      bookTitle: payment.fine?.borrowtransaction?.book?.title || 'Unknown Book',
      fineType: payment.fine?.fineType || 'Unknown'
    }));

    // Calculate summary
    const totalPaid = formattedPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const paymentCount = formattedPayments.length;
    const lastPaymentDate = formattedPayments.length > 0 ? formattedPayments[0].datePaid : null;

    const summary = {
      totalPaid,
      paymentCount,
      lastPaymentDate
    };

    return NextResponse.json({
      success: true,
      data: {
        payments: formattedPayments,
        summary
      }
    });

  } catch (error) {
    console.error('Error fetching payment history:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
