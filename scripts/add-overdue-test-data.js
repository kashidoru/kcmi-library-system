const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addOverdueTestData() {
  try {
    console.log('🔄 Adding overdue test data...');

    // First, let's find an existing student and book
    const student = await prisma.user.findFirst({
      where: {
        role: 'STUDENT',
        status: 'ACTIVE'
      }
    });

    const book = await prisma.book.findFirst({
      where: {
        isArchived: false
      }
    });

    if (!student || !book) {
      console.error('❌ No student or book found. Please ensure you have test data.');
      return;
    }

    // Find any available book copy
    const bookCopy = await prisma.bookcopy.findFirst({
      where: {
        status: 'AVAILABLE'
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true
          }
        }
      }
    });

    if (!bookCopy) {
      console.error('❌ No available book copy found.');
      return;
    }

    // Calculate dates for 12 days overdue
    const today = new Date();
    const borrowDate = new Date(today);
    borrowDate.setDate(today.getDate() - 15); // Borrowed 15 days ago

    const dueDate = new Date(borrowDate);
    dueDate.setDate(borrowDate.getDate() + 3); // Due in 3 days (student limit)

    console.log('📅 Creating overdue transaction:');
    console.log(`   Student: ${student.firstName} ${student.lastName}`);
    console.log(`   Book: ${bookCopy.book.title}`);
    console.log(`   Borrow Date: ${borrowDate.toLocaleDateString()}`);
    console.log(`   Due Date: ${dueDate.toLocaleDateString()}`);
    console.log(`   Days Overdue: ${Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))}`);

    // Create the borrow transaction
    const transaction = await prisma.borrowtransaction.create({
      data: {
        id: `bt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: student.id,
        bookId: bookCopy.book.id,
        bookCopyId: bookCopy.id,
        borrowDate: borrowDate,
        dueDate: dueDate,
        status: 'ACTIVE',
        initialCondition: 'GOOD',
        notes: 'Test overdue transaction - 12 days overdue'
      }
    });

    // Update book copy status to BORROWED
    await prisma.bookcopy.update({
      where: { id: bookCopy.id },
      data: { status: 'BORROWED' }
    });

    // Calculate fine amount based on the rules
    const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
    let fineAmount = 0;

    if (daysLate === 1) {
      fineAmount = 2; // First day: ₱2
    } else if (daysLate <= 25) {
      fineAmount = 2 + (daysLate - 1); // ₱2 for first day + ₱1 for each additional day
    } else {
              // After ₱25 (day 25), double to ₱50, then add ₱25 per day
        const baseAmount = 25; // Amount at day 25
        const doubledAmount = baseAmount * 2; // ₱50
        const additionalDays = daysLate - 25;
        const additionalAmount = additionalDays * 25; // ₱25 per day after doubling
        fineAmount = doubledAmount + additionalAmount;
    }

    console.log(`💰 Calculated fine: ₱${fineAmount.toFixed(2)}`);

    // Create fine record
    const fine = await prisma.fine.create({
      data: {
        id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        transactionId: transaction.id,
        userId: student.id,
        amount: fineAmount,
        status: 'UNPAID',
        dateIssued: today,
        notes: 'Auto-generated fine for overdue book'
      }
    });

    console.log('✅ Overdue test data created successfully!');
    console.log(`   Transaction ID: ${transaction.id}`);
    console.log(`   Fine ID: ${fine.id}`);
    console.log(`   Days Overdue: ${daysLate}`);
    console.log(`   Fine Amount: ₱${fineAmount.toFixed(2)}`);

  } catch (error) {
    console.error('❌ Error creating overdue test data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addOverdueTestData();
