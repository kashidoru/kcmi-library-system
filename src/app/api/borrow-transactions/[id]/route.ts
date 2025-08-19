import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const data = await request.json();

    // Validate that the borrow transaction exists
    const existingTransaction = await prisma.borrowtransaction.findUnique({
      where: { id },
      include: {
        user: true,
        book: true,
        bookcopy: true,
      },
    });

    if (!existingTransaction) {
      return NextResponse.json(
        { error: 'Borrow transaction not found' },
        { status: 404 }
      );
    }

    // Check if the transaction is still active
    if (existingTransaction.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Cannot update a non-active borrow transaction' },
        { status: 400 }
      );
    }

    // Prepare update data
    const updateData: any = {};

    // Update due date if provided
    if (data.dueDate) {
      updateData.dueDate = new Date(data.dueDate);
    }

    // Update notes if provided
    if (data.notes) {
      updateData.notes = data.notes;
    }

    // Update the borrow transaction
    const updatedTransaction = await prisma.borrowtransaction.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            middleInitial: true,
            lastName: true,
            email: true,
            role: true,
            status: true,
          },
        },
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            isbn: true,
          },
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
            condition: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(updatedTransaction);
  } catch (error) {
    console.error('Error updating borrow transaction:', error);
    return NextResponse.json(
      { error: 'Failed to update borrow transaction' },
      { status: 500 }
    );
  }
}
