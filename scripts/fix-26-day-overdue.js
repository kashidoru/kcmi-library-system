const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fix26DayOverdue() {
  console.log('🔧 Fixing 26-day overdue transaction...\n');

  try {
    // Find the transaction with notes "26 days overdue" but actually 27 days late
    const incorrect26Day = await prisma.borrowtransaction.findFirst({
      where: {
        status: 'OVERDUE',
        returnDate: null,
        OR: [
          { notes: { contains: '26 days overdue' } },
          { notes: { contains: '26 day overdue' } }
        ]
      },
      include: {
        user: true,
        book: true,
        bookcopy: true
      }
    });

    if (!incorrect26Day) {
      console.log('   ⚠️  No 26-day overdue transaction found.');
      return;
    }

    // Check actual days late (using same calculation as check script - no normalization)
    const dueDate = new Date(incorrect26Day.dueDate);
    const nowForCheck = new Date();
    const daysLate = Math.ceil((nowForCheck.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

    console.log(`   Found transaction: ${incorrect26Day.user.firstName} ${incorrect26Day.user.lastName}`);
    console.log(`   Due Date: ${new Date(incorrect26Day.dueDate).toLocaleDateString()}`);
    console.log(`   Actual Days Late: ${daysLate}`);
    console.log(`   Notes: ${incorrect26Day.notes}`);

    // Always fix if it's not exactly 26 days late
    if (daysLate !== 26) {
      console.log(`   ⚠️  Transaction is actually ${daysLate} days late (should be 26). Fixing...`);
    } else {
      console.log('   ✅ Transaction is already correct!');
      return;
    }
    
    // Force fix - delete and recreate with correct due date

    // Delete the incorrect transaction
    await prisma.borrowtransaction.delete({
      where: { id: incorrect26Day.id }
    });

    console.log('   ✅ Deleted incorrect transaction');

    // Restore the book copy
    await prisma.bookcopy.update({
      where: { id: incorrect26Day.bookCopyId },
      data: { status: 'AVAILABLE' }
    });

    // Update book available copies
    await prisma.book.update({
      where: { id: incorrect26Day.bookId },
      data: {
        availableCopies: { increment: 1 }
      }
    });

    console.log('   ✅ Restored book copy');

    // Create correct 26-day overdue transaction
    const now = new Date();
    const todayForDueDate = new Date(now);
    todayForDueDate.setHours(0, 0, 0, 0);
    const correctDueDate = new Date(todayForDueDate);
    correctDueDate.setDate(correctDueDate.getDate() - 26);
    correctDueDate.setHours(23, 59, 59, 999);

    const borrowDate = new Date(correctDueDate);
    borrowDate.setDate(borrowDate.getDate() - 14);

    // Update copy status
    await prisma.bookcopy.update({
      where: { id: incorrect26Day.bookCopyId },
      data: { status: 'BORROWED' }
    });

    // Create new transaction
    const newTransaction = await prisma.borrowtransaction.create({
      data: {
        id: `bt_26day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        userId: incorrect26Day.userId,
        bookId: incorrect26Day.bookId,
        bookCopyId: incorrect26Day.bookCopyId,
        borrowDate: borrowDate,
        dueDate: correctDueDate,
        initialCondition: incorrect26Day.initialCondition,
        status: 'OVERDUE',
        notes: '26 days overdue'
      }
    });

    // Update book counts
    await prisma.book.update({
      where: { id: incorrect26Day.bookId },
      data: {
        availableCopies: { decrement: 1 }
      }
    });

    console.log(`   ✅ Created correct 26-day overdue transaction`);
    console.log(`   New Due Date: ${correctDueDate.toLocaleDateString()}`);

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

fix26DayOverdue()
  .then(() => {
    console.log('\n✅ Fix completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Fix failed:', error);
    process.exit(1);
  });

