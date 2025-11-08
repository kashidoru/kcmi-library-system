const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function add2And27DayOverdue() {
  console.log('📚 Adding 2-day and 27-day overdue transactions...\n');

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

    // Check existing overdue transactions
    const allOverdue = await prisma.borrowtransaction.findMany({
      where: {
        status: 'OVERDUE',
        returnDate: null
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Add 2-day overdue transaction
    console.log('   📅 Checking for 2-day overdue transaction...');
    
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
          const todayForDueDate = new Date(now);
          todayForDueDate.setHours(0, 0, 0, 0);
          const dueDate2Day = new Date(todayForDueDate);
          dueDate2Day.setDate(dueDate2Day.getDate() - 2);
          dueDate2Day.setHours(23, 59, 59, 999);

          const borrowDate2Day = new Date(dueDate2Day);
          borrowDate2Day.setDate(borrowDate2Day.getDate() - 14);

          try {
            await prisma.bookcopy.update({
              where: { id: copy2Day.id },
              data: { status: 'BORROWED' }
            });

            await prisma.borrowtransaction.create({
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

    // Add 27-day overdue transaction
    console.log('\n   📅 Checking for 27-day overdue transaction...');
    
    const existing27Day = allOverdue.find(txn => {
      const dueDate = new Date(txn.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysLate === 27;
    });

    if (existing27Day) {
      console.log('   ✅ 27-day overdue transaction already exists. Skipping...');
    } else {
      // Find a user without existing 27-day overdue
      let user27Day = null;
      for (const user of activeUsers) {
        const userOverdue = await prisma.borrowtransaction.findMany({
          where: {
            userId: user.id,
            status: 'OVERDUE',
            returnDate: null
          }
        });
        
        const has27Day = userOverdue.some(txn => {
          const dueDate = new Date(txn.dueDate);
          dueDate.setHours(0, 0, 0, 0);
          const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
          return daysLate === 27;
        });
        
        if (!has27Day) {
          user27Day = user;
          break;
        }
      }

      if (!user27Day) {
        console.log('   ⚠️  All users already have 27-day overdue transactions. Skipping...');
      } else {
        // Find an available book copy
        let book27Day = null;
        let copy27Day = null;
        for (const book of booksWithAvailableCopies) {
          const availableCopy = book.bookcopy.find(c => c.status === 'AVAILABLE');
          if (availableCopy) {
            const copyInTransaction = await prisma.borrowtransaction.findFirst({
              where: {
                bookCopyId: availableCopy.id,
                returnDate: null
              }
            });
            if (!copyInTransaction) {
              book27Day = book;
              copy27Day = availableCopy;
              break;
            }
          }
        }

        if (!book27Day || !copy27Day) {
          console.log('   ⚠️  No available book copies for 27-day overdue. Skipping...');
        } else {
          const todayForDueDate = new Date(now);
          todayForDueDate.setHours(0, 0, 0, 0);
          const dueDate27Day = new Date(todayForDueDate);
          dueDate27Day.setDate(dueDate27Day.getDate() - 27);
          dueDate27Day.setHours(23, 59, 59, 999);

          const borrowDate27Day = new Date(dueDate27Day);
          borrowDate27Day.setDate(borrowDate27Day.getDate() - 14);

          try {
            await prisma.bookcopy.update({
              where: { id: copy27Day.id },
              data: { status: 'BORROWED' }
            });

            await prisma.borrowtransaction.create({
              data: {
                id: `bt_27day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                userId: user27Day.id,
                bookId: book27Day.id,
                bookCopyId: copy27Day.id,
                borrowDate: borrowDate27Day,
                dueDate: dueDate27Day,
                initialCondition: copy27Day.condition,
                status: 'OVERDUE',
                notes: '27 days overdue'
              }
            });

            await prisma.book.update({
              where: { id: book27Day.id },
              data: {
                availableCopies: { decrement: 1 }
              }
            });

            console.log(`   ✅ Created 27-day overdue for ${user27Day.firstName} ${user27Day.lastName} (${user27Day.role})`);
            createdCount++;
          } catch (error) {
            console.error(`   ❌ Error creating 27-day overdue:`, error.message);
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

add2And27DayOverdue()
  .then(() => {
    console.log('✅ Script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });

