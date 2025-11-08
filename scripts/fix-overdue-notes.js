const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixOverdueNotes() {
  console.log('🔧 Fixing overdue transaction notes to match actual days late...\n');

  try {
    const allOverdue = await prisma.borrowtransaction.findMany({
      where: {
        status: 'OVERDUE',
        returnDate: null
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        book: {
          select: {
            title: true
          }
        }
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let fixedCount = 0;
    let missing2Day = true;
    let missing25Day = true;

    // Check and fix notes
    for (const txn of allOverdue) {
      const dueDate = new Date(txn.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const actualDaysLate = Math.ceil((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Check if notes match actual days late
      const expectedNote = `${actualDaysLate} days overdue`;
      
      if (txn.notes !== expectedNote) {
        await prisma.borrowtransaction.update({
          where: { id: txn.id },
          data: { notes: expectedNote }
        });
        console.log(`   ✅ Fixed notes for ${txn.user.firstName} ${txn.user.lastName}: "${txn.notes}" → "${expectedNote}" (actually ${actualDaysLate} days late)`);
        fixedCount++;
      }

      if (actualDaysLate === 2) {
        missing2Day = false;
        console.log(`   ℹ️  Found 2-day overdue: ${txn.user.firstName} ${txn.user.lastName} - ${txn.book.title}`);
      }
      if (actualDaysLate === 25) {
        missing25Day = false;
        console.log(`   ℹ️  Found 25-day overdue: ${txn.user.firstName} ${txn.user.lastName} - ${txn.book.title}`);
      }
    }

    console.log(`\n   📊 Fixed ${fixedCount} transaction note(s)\n`);

    // Now check if we need to create missing 2-day and 25-day transactions
    if (missing2Day || missing25Day) {
      console.log('   📅 Creating missing overdue transactions...\n');
      
      const activeUsers = await prisma.user.findMany({
        where: {
          role: { in: ['STUDENT', 'TEACHER'] },
          status: 'ACTIVE'
        },
        take: 10
      });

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

      // Create 2-day overdue if missing
      if (missing2Day) {
        console.log('   📅 Creating 2-day overdue transaction...');
        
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

        if (user2Day && booksWithAvailableCopies.length > 0) {
          const book = booksWithAvailableCopies[0];
          const copy = book.bookcopy.find(c => c.status === 'AVAILABLE');
          
          if (copy) {
            // Check if copy is already in use
            const copyInUse = await prisma.borrowtransaction.findFirst({
              where: {
                bookCopyId: copy.id,
                returnDate: null
              }
            });

            if (!copyInUse) {
              const todayForDueDate = new Date();
              todayForDueDate.setHours(0, 0, 0, 0);
              const dueDate2Day = new Date(todayForDueDate);
              dueDate2Day.setDate(dueDate2Day.getDate() - 2);
              dueDate2Day.setHours(23, 59, 59, 999);

              const borrowDate2Day = new Date(dueDate2Day);
              borrowDate2Day.setDate(borrowDate2Day.getDate() - 14);

              await prisma.bookcopy.update({
                where: { id: copy.id },
                data: { status: 'BORROWED' }
              });

              await prisma.borrowtransaction.create({
                data: {
                  id: `bt_2day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                  userId: user2Day.id,
                  bookId: book.id,
                  bookCopyId: copy.id,
                  borrowDate: borrowDate2Day,
                  dueDate: dueDate2Day,
                  initialCondition: copy.condition,
                  status: 'OVERDUE',
                  notes: '2 days overdue'
                }
              });

              await prisma.book.update({
                where: { id: book.id },
                data: {
                  availableCopies: { decrement: 1 }
                }
              });

              console.log(`   ✅ Created 2-day overdue for ${user2Day.firstName} ${user2Day.lastName}`);
            }
          }
        }
      }

      // Create 25-day overdue if missing
      if (missing25Day) {
        console.log('\n   📅 Creating 25-day overdue transaction...');
        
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

        if (user25Day && booksWithAvailableCopies.length > 0) {
          const book = booksWithAvailableCopies[booksWithAvailableCopies.length > 1 ? 1 : 0];
          const copy = book.bookcopy.find(c => c.status === 'AVAILABLE');
          
          if (copy) {
            // Check if copy is already in use
            const copyInUse = await prisma.borrowtransaction.findFirst({
              where: {
                bookCopyId: copy.id,
                returnDate: null
              }
            });

            if (!copyInUse) {
              const todayForDueDate = new Date();
              todayForDueDate.setHours(0, 0, 0, 0);
              const dueDate25Day = new Date(todayForDueDate);
              dueDate25Day.setDate(dueDate25Day.getDate() - 25);
              dueDate25Day.setHours(23, 59, 59, 999);

              const borrowDate25Day = new Date(dueDate25Day);
              borrowDate25Day.setDate(borrowDate25Day.getDate() - 14);

              await prisma.bookcopy.update({
                where: { id: copy.id },
                data: { status: 'BORROWED' }
              });

              await prisma.borrowtransaction.create({
                data: {
                  id: `bt_25day_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
                  userId: user25Day.id,
                  bookId: book.id,
                  bookCopyId: copy.id,
                  borrowDate: borrowDate25Day,
                  dueDate: dueDate25Day,
                  initialCondition: copy.condition,
                  status: 'OVERDUE',
                  notes: '25 days overdue'
                }
              });

              await prisma.book.update({
                where: { id: book.id },
                data: {
                  availableCopies: { decrement: 1 }
                }
              });

              console.log(`   ✅ Created 25-day overdue for ${user25Day.firstName} ${user25Day.lastName}`);
            }
          }
        }
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

fixOverdueNotes()
  .then(() => {
    console.log('\n✅ Fix completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Fix failed:', error);
    process.exit(1);
  });

