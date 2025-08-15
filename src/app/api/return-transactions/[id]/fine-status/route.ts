import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { fineStatus } = body;

    if (!fineStatus || !['PAID', 'WAIVED'].includes(fineStatus)) {
      return NextResponse.json(
        { error: 'Invalid fine status. Must be PAID or WAIVED' },
        { status: 400 }
      );
    }

    const updatedTransaction = await prisma.return_transaction.update({
      where: { id },
      data: {
        fineStatus: fineStatus as 'PAID' | 'WAIVED',
        updatedAt: new Date(),
      },
      include: {
        borrowtransaction: {
          include: {
            user: true,
            book: true,
            bookcopy: true,
          },
        },
        user: true,
        book: true,
        bookcopy: true,
        librarian: true,
      },
    });

    return NextResponse.json(updatedTransaction);
  } catch (error) {
    console.error('Error updating fine status:', error);
    return NextResponse.json(
      { error: 'Failed to update fine status' },
      { status: 500 }
    );
  }
}
