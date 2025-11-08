const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addSpecificOverdueTransactions() {
  console.log('📚 Adding specific overdue transactions (1 day and 26 days)...\n');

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

    // Add 1-day overdue transaction
    console.log('   📅 Checking for 1-day overdue transaction...');
    
    // Check if 1-day overdue already exists (check both plural and singular)
    let existing1Day = await prisma.borrowtransaction.findFirst({
      where: {
        status: 'OVERDUE',
        returnDate: null,
        OR: [
          { notes: { contains: '1 days overdue' } },
          { notes: { contains: '1 day overdue' } }
        ]
      }
    });

    let shouldCreate1Day = true;
    if (existing1Day) {
      // Check if it's actually showing as 1 day late (due date should be 1 day ago)
      const dueDate = new Date(existing1Day.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Normalize to start of day
      dueDate.setHours(0, 0, 0, 0); // Normalize to start of day
      const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysLate === 1) {
        console.log('   ✅ 1-day overdue transaction already exists and is correct. Skipping...');
        shouldCreate1Day = false;
      } else {
        console.log(`   ⚠️  Found existing 1-day overdue but it's actually ${daysLate} days late. Recreating...`);
        // Delete the incorrect one
        await prisma.borrowtransaction.delete({
          where: { id: existing1Day.id }
        });
        existing1Day = null;
        shouldCreate1Day = true;
      }
    }
    
    if (shouldCreate1Day) {
      // Find a user without existing 1-day overdue
      let user1Day = null;
      for (const user of activeUsers) {
        const userHas1Day = await prisma.borrowtransaction.findFirst({
          where: {
            userId: user.id,
            status: 'OVERDUE',
            returnDate: null,
            notes: { contains: '1 days overdue' }
          }
        });
        if (!userHas1Day) {
          user1Day = user;
          break;
        }
      }

      if (!user1Day) {
        console.log('   ⚠️  All users already have 1-day overdue transactions. Skipping...');
      } else {
        // Find an available book copy
        let book1Day = null;
        let copy1Day = null;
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
              book1Day = book;
              copy1Day = availableCopy;
              break;
            }
          }
        }

        if (!book1Day || !copy1Day) {
          console.log('   ⚠️  No available book copies for 1-day overdue. Skipping...');
        } else {
          // Calculate due date to be exactly 1 day ago from now
          const today = new Date(now);
          today.setHours(0, 0, 0, 0); // Normalize to start of today
          const dueDate1Day = new Date(today);
          dueDate1Day.setDate(dueDate1Day.getDate() - 1);
          dueDate1Day.setHours(23, 59, 59, 999); // Set to end of yesterday

          const borrowDate1Day = new Date(dueDate1Day);
          borrowDate1Day.setDate(borrowDate1Day.getDate() - 14); // Borrowed 14 days before due date

          try {
            // Update copy status
            await prisma.bookcopy.update({
              where: { id: copy1Day.id },
              data: { status: 'BORROWED' }
            });

            // Create transaction
            const transaction1Day = await prisma.borrowtransaction.create({
              data: {
                id: `bt_1day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                userId: user1Day.id,
                bookId: book1Day.id,
                bookCopyId: copy1Day.id,
                borrowDate: borrowDate1Day,
                dueDate: dueDate1Day,
                initialCondition: copy1Day.condition,
                status: 'OVERDUE',
                notes: '1 days overdue'
              }
            });

            // Update book counts
            await prisma.book.update({
              where: { id: book1Day.id },
              data: {
                availableCopies: { decrement: 1 }
              }
            });

            console.log(`   ✅ Created 1-day overdue for ${user1Day.firstName} ${user1Day.lastName} (${user1Day.role})`);
            createdCount++;
          } catch (error) {
            console.error(`   ❌ Error creating 1-day overdue:`, error.message);
          }
        }
      }
    }

    // Add 26-day overdue transaction
    console.log('\n   📅 Checking for 26-day overdue transaction...');
    
    // Check if 26-day overdue already exists
    let existing26Day = await prisma.borrowtransaction.findFirst({
      where: {
        status: 'OVERDUE',
        returnDate: null,
        OR: [
          { notes: { contains: '26 days overdue' } },
          { notes: { contains: '26 day overdue' } }
        ]
      }
    });

    let shouldCreate26Day = true;
    if (existing26Day) {
      // Check if it's actually showing as 26 days late (due date should be 26 days ago)
      const dueDate = new Date(existing26Day.dueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Normalize to start of day
      dueDate.setHours(0, 0, 0, 0); // Normalize to start of day
      const daysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysLate === 26) {
        console.log('   ✅ 26-day overdue transaction already exists and is correct. Skipping...');
        shouldCreate26Day = false;
      } else {
        console.log(`   ⚠️  Found existing 26-day overdue but it's actually ${daysLate} days late. Recreating...`);
        // Delete the incorrect one
        try {
          await prisma.borrowtransaction.delete({
            where: { id: existing26Day.id }
          });
        } catch (error) {
          console.log(`   ⚠️  Error deleting transaction: ${error.message}`);
        }
        existing26Day = null;
        shouldCreate26Day = true;
      }
    }
    
    if (shouldCreate26Day) {
      // Find a user without existing 26-day overdue
      let user26Day = null;
      for (const user of activeUsers) {
        const userHas26Day = await prisma.borrowtransaction.findFirst({
          where: {
            userId: user.id,
            status: 'OVERDUE',
            returnDate: null,
            notes: { contains: '26 days overdue' }
          }
        });
        if (!userHas26Day) {
          user26Day = user;
          break;
        }
      }

      if (!user26Day) {
        console.log('   ⚠️  All users already have 26-day overdue transactions. Skipping...');
      } else {
        // Find an available book copy
        let book26Day = null;
        let copy26Day = null;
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
              book26Day = book;
              copy26Day = availableCopy;
              break;
            }
          }
        }

        if (!book26Day || !copy26Day) {
          console.log('   ⚠️  No available book copies for 26-day overdue. Skipping...');
        } else {
          // Calculate due date to be exactly 26 days ago from now
          const today = new Date(now);
          today.setHours(0, 0, 0, 0); // Normalize to start of today
          const dueDate26Day = new Date(today);
          dueDate26Day.setDate(dueDate26Day.getDate() - 26);
          dueDate26Day.setHours(23, 59, 59, 999); // Set to end of that day

          const borrowDate26Day = new Date(dueDate26Day);
          borrowDate26Day.setDate(borrowDate26Day.getDate() - 14); // Borrowed 14 days before due date

          try {
            // Update copy status
            await prisma.bookcopy.update({
              where: { id: copy26Day.id },
              data: { status: 'BORROWED' }
            });

            // Create transaction
            const transaction26Day = await prisma.borrowtransaction.create({
              data: {
                id: `bt_26day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                userId: user26Day.id,
                bookId: book26Day.id,
                bookCopyId: copy26Day.id,
                borrowDate: borrowDate26Day,
                dueDate: dueDate26Day,
                initialCondition: copy26Day.condition,
                status: 'OVERDUE',
                notes: '26 days overdue'
              }
            });

            // Update book counts
            await prisma.book.update({
              where: { id: book26Day.id },
              data: {
                availableCopies: { decrement: 1 }
              }
            });

            console.log(`   ✅ Created 26-day overdue for ${user26Day.firstName} ${user26Day.lastName} (${user26Day.role})`);
            createdCount++;
          } catch (error) {
            console.error(`   ❌ Error creating 26-day overdue:`, error.message);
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

addSpecificOverdueTransactions()
  .then(() => {
    console.log('✅ Script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });

