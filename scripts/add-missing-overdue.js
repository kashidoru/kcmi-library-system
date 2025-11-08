const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addMissingOverdueTransactions() {
  console.log('📚 Adding missing overdue transactions (2 days and 25 days)...\n');

  try {
    // Get active users
    const activeUsers = await prisma.user.findMany({
      where: {
        role: { in: ['STUDENT', 'TEACHER'] },
        status: 'ACTIVE'
      },
      take: 10
    });

    if (activeUsers.length < 2) {
      console.log('   ❌ Not enough active users. Need at least 2 users.');
      return;
    }

    // Get available books with copies
    const availableBooks = await prisma.book.findMany({
      where: {
        isArchived: false,
        availableCopies: { gt: 0 }
      },
      include: {
        bookcopy: {
          where: { status: 'AVAILABLE' }
        }
      },
      take: 10
    });

    const booksWithAvailableCopies = availableBooks.filter(book => book.bookcopy.length > 0);

    if (booksWithAvailableCopies.length < 2) {
      console.log('   ❌ Not enough available books. Need at least 2 books with available copies.');
      return;
    }

    const now = new Date();
    let createdCount = 0;

    // Add 2-day overdue transaction
    console.log('   📅 Checking for 2-day overdue transaction...');
    
    // Check if 2-day overdue already exists (check by actual days late, not notes)
    const allOverdue = await prisma.borrowtransaction.findMany({
      where: {
        status: 'OVERDUE',
        returnDate: null
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existing2Day = allOverdue.find(txn => {
      const dueDate = new Date(txn.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysLate === 2;
    });

    if (existing2Day) {
      console.log('   ✅ 2-day overdue transaction already exists. Skipping...');
    } else {
      // Find a user without existing 2-day overdue
      let user2Day = null;
      for (const user of activeUsers) {
        const userOverdue = await prisma.borrowtransaction.findMany({
          where: {
            userId: user.id,
            status: 'OVERDUE',
            returnDate: null
          }
        });
        
        const has2Day = userOverdue.some(txn => {
          const dueDate = new Date(txn.dueDate);
          dueDate.setHours(0, 0, 0, 0);
          const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
          return daysLate === 2;
        });
        
        if (!has2Day) {
          user2Day = user;
          break;
        }
      }

      if (!user2Day) {
        console.log('   ⚠️  All users already have 2-day overdue transactions. Skipping...');
      } else {
        // Find an available book copy
        let book2Day = null;
        let copy2Day = null;
        for (const book of booksWithAvailableCopies) {
          const availableCopy = book.bookcopy.find(c => c.status === 'AVAILABLE');
          if (availableCopy) {
            // Check if this copy is already in an active transaction
            const copyInTransaction = await prisma.borrowtransaction.findFirst({
              where: {
                bookCopyId: availableCopy.id,
                returnDate: null
              }
            });
            if (!copyInTransaction) {
              book2Day = book;
              copy2Day = availableCopy;
              break;
            }
          }
        }

        if (!book2Day || !copy2Day) {
          console.log('   ⚠️  No available book copies for 2-day overdue. Skipping...');
        } else {
          // Calculate due date to be exactly 2 days ago from now
          const todayForDueDate = new Date(now);
          todayForDueDate.setHours(0, 0, 0, 0);
          const dueDate2Day = new Date(todayForDueDate);
          dueDate2Day.setDate(dueDate2Day.getDate() - 2);
          dueDate2Day.setHours(23, 59, 59, 999);

          const borrowDate2Day = new Date(dueDate2Day);
          borrowDate2Day.setDate(borrowDate2Day.getDate() - 14);

          try {
            // Update copy status
            await prisma.bookcopy.update({
              where: { id: copy2Day.id },
              data: { status: 'BORROWED' }
            });

            // Create transaction
            const transaction2Day = await prisma.borrowtransaction.create({
              data: {
                id: `bt_2day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                userId: user2Day.id,
                bookId: book2Day.id,
                bookCopyId: copy2Day.id,
                borrowDate: borrowDate2Day,
                dueDate: dueDate2Day,
                initialCondition: copy2Day.condition,
                status: 'OVERDUE',
                notes: '2 days overdue'
              }
            });

            // Update book counts
            await prisma.book.update({
              where: { id: book2Day.id },
              data: {
                availableCopies: { decrement: 1 }
              }
            });

            console.log(`   ✅ Created 2-day overdue for ${user2Day.firstName} ${user2Day.lastName} (${user2Day.role})`);
            createdCount++;
          } catch (error) {
            console.error(`   ❌ Error creating 2-day overdue:`, error.message);
          }
        }
      }
    }

    // Add 25-day overdue transaction
    console.log('\n   📅 Checking for 25-day overdue transaction...');
    
    const existing25Day = allOverdue.find(txn => {
      const dueDate = new Date(txn.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysLate === 25;
    });

    if (existing25Day) {
      console.log('   ✅ 25-day overdue transaction already exists. Skipping...');
    } else {
      // Find a user without existing 25-day overdue
      let user25Day = null;
      for (const user of activeUsers) {
        const userOverdue = await prisma.borrowtransaction.findMany({
          where: {
            userId: user.id,
            status: 'OVERDUE',
            returnDate: null
          }
        });
        
        const has25Day = userOverdue.some(txn => {
          const dueDate = new Date(txn.dueDate);
          dueDate.setHours(0, 0, 0, 0);
          const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
          return daysLate === 25;
        });
        
        if (!has25Day) {
          user25Day = user;
          break;
        }
      }

      if (!user25Day) {
        console.log('   ⚠️  All users already have 25-day overdue transactions. Skipping...');
      } else {
        // Find an available book copy
        let book25Day = null;
        let copy25Day = null;
        for (const book of booksWithAvailableCopies) {
          const availableCopy = book.bookcopy.find(c => c.status === 'AVAILABLE');
          if (availableCopy) {
            // Check if this copy is already in an active transaction
            const copyInTransaction = await prisma.borrowtransaction.findFirst({
              where: {
                bookCopyId: availableCopy.id,
                returnDate: null
              }
            });
            if (!copyInTransaction) {
              book25Day = book;
              copy25Day = availableCopy;
              break;
            }
          }
        }

        if (!book25Day || !copy25Day) {
          console.log('   ⚠️  No available book copies for 25-day overdue. Skipping...');
        } else {
          // Calculate due date to be exactly 25 days ago from now
          const todayForDueDate = new Date(now);
          todayForDueDate.setHours(0, 0, 0, 0);
          const dueDate25Day = new Date(todayForDueDate);
          dueDate25Day.setDate(dueDate25Day.getDate() - 25);
          dueDate25Day.setHours(23, 59, 59, 999);

          const borrowDate25Day = new Date(dueDate25Day);
          borrowDate25Day.setDate(borrowDate25Day.getDate() - 14);

          try {
            // Update copy status
            await prisma.bookcopy.update({
              where: { id: copy25Day.id },
              data: { status: 'BORROWED' }
            });

            // Create transaction
            const transaction25Day = await prisma.borrowtransaction.create({
              data: {
                id: `bt_25day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                userId: user25Day.id,
                bookId: book25Day.id,
                bookCopyId: copy25Day.id,
                borrowDate: borrowDate25Day,
                dueDate: dueDate25Day,
                initialCondition: copy25Day.condition,
                status: 'OVERDUE',
                notes: '25 days overdue'
              }
            });

            // Update book counts
            await prisma.book.update({
              where: { id: book25Day.id },
              data: {
                availableCopies: { decrement: 1 }
              }
            });

            console.log(`   ✅ Created 25-day overdue for ${user25Day.firstName} ${user25Day.lastName} (${user25Day.role})`);
            createdCount++;
          } catch (error) {
            console.error(`   ❌ Error creating 25-day overdue:`, error.message);
          }
        }
      }
    }

    console.log(`\n   📊 Summary: ${createdCount} overdue transaction(s) created\n`);

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

addMissingOverdueTransactions()
  .then(() => {
    console.log('✅ Script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });

