import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuth } from '../../../../../../../../lib/auth';

export async function POST(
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
    const { amount, paymentMethod, notes } = await request.json();

    // Validate request
    if (!amount || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid payment amount' },
        { status: 400 }
      );
    }

    // Get fine details
    const fine = await prisma.fine.findFirst({
      where: {
        id: fineId,
        userId
      }
    });

    if (!fine) {
      return NextResponse.json({ error: 'Fine not found' }, { status: 404 });
    }

    if (fine.status === 'PAID') {
      return NextResponse.json(
        { error: 'Fine is already paid' },
        { status: 400 }
      );
    }

    if (amount > fine.amountDue) {
      return NextResponse.json(
        { error: 'Payment amount exceeds fine amount' },
        { status: 400 }
      );
    }

    // Process payment
    const newAmountPaid = fine.amountPaid + amount;
    const newAmountDue = fine.amount - newAmountPaid;
    const newStatus = newAmountDue <= 0 ? 'PAID' : 'PARTIAL';

    // Update fine
    const updatedFine = await prisma.fine.update({
      where: { id: fineId },
      data: {
        amountPaid: newAmountPaid,
        amountDue: newAmountDue,
        status: newStatus,
        datePaid: newStatus === 'PAID' ? new Date() : fine.datePaid
      }
    });

    // Create transaction log
    const transactionLog = await prisma.transaction_log.create({
      data: {
        fineId,
        userId,
        amount,
        action: 'PAYMENT',
        type: 'FINE_PAYMENT',
        notes: `${paymentMethod} payment${notes ? `: ${notes}` : ''}`,
        librarianId: authResult.user!.id
      }
    });

    // Generate receipt number
    const receiptNumber = `RCP-${new Date().getFullYear()}-${String(transactionLog.id).padStart(3, '0')}`;

    const response = {
      payment: {
        id: transactionLog.id,
        fineId,
        amount,
        paymentMethod,
        datePaid: transactionLog.timestamp,
        remainingBalance: newAmountDue,
        receiptNumber
      },
      message: 'Payment processed successfully'
    };

    return NextResponse.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Error processing payment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
