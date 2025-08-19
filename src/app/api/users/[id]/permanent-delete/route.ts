import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    console.log('Starting permanent delete for user:', params.id);
    
    // Check if user exists and is archived
    const user = await prisma.user.findUnique({
      where: { id: params.id },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    if (user.status !== 'INACTIVE') {
      return NextResponse.json(
        { error: 'Only archived users can be permanently deleted' },
        { status: 400 }
      )
    }

    // Check for active fines
    const activeFines = await prisma.fine.findMany({
      where: { 
        userId: params.id,
        status: { not: 'PAID' }
      },
    })

    if (activeFines.length > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete user with unpaid fines',
          details: {
            unpaidFines: activeFines.length,
            totalAmount: activeFines.reduce((sum, fine) => sum + fine.amountDue, 0)
          }
        },
        { status: 400 }
      )
    }

    // Check for unreturned books
    const unreturnedBooks = await prisma.borrowtransaction.findMany({
      where: { 
        userId: params.id,
        status: 'ACTIVE'
      },
    })

    if (unreturnedBooks.length > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete user with unreturned books',
          details: {
            unreturnedBooks: unreturnedBooks.length,
            books: unreturnedBooks.map(bt => ({ id: bt.bookId, dueDate: bt.dueDate }))
          }
        },
        { status: 400 }
      )
    }

    console.log('User found, deleting related records...');

    // Delete related records first (in order of dependencies)
    
    // 1. Delete transaction logs
    await prisma.transaction_log.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted transaction logs');

    // 2. Delete return transactions
    await prisma.return_transaction.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted return transactions');

    // 3. Delete lost/damaged reports
    await prisma.lost_damaged_report.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted lost/damaged reports');

    // 4. Delete fines
    await prisma.fine.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted fines');

    // 5. Delete book requests
    await prisma.bookrequest.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted book requests');

    // 6. Delete book reservations
    await prisma.bookreservation.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted book reservations');

    // 7. Delete borrow transactions
    await prisma.borrowtransaction.deleteMany({
      where: { userId: params.id },
    })
    console.log('Deleted borrow transactions');

    // 8. Permanently delete the user
    await prisma.user.delete({
      where: { id: params.id },
    })
    console.log('User permanently deleted');

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to permanently delete user:', error)
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : 'No stack trace',
      name: error instanceof Error ? error.name : 'Unknown error type'
    })
    return NextResponse.json(
      { error: `Failed to permanently delete user: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}
