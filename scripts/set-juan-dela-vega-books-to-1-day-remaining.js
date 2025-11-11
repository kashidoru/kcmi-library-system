const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Searching for Juan dela Vega...\n');

  try {
    // Search for Juan dela Vega using case-insensitive SQL query
    const userResults = await prisma.$queryRawUnsafe(
      `SELECT * FROM \`user\` 
       WHERE LOWER(firstName) LIKE ? 
       AND LOWER(lastName) LIKE ? 
       LIMIT 1`,
      '%juan%',
      '%dela vega%'
    );

    let user = userResults && userResults.length > 0 ? userResults[0] : null;

    // If not found, try alternative spellings
    if (!user) {
      const altResults = await prisma.$queryRawUnsafe(
        `SELECT * FROM \`user\` 
         WHERE LOWER(firstName) LIKE ? 
         AND (LOWER(lastName) LIKE ? OR LOWER(lastName) LIKE ? OR LOWER(lastName) LIKE ?)
         LIMIT 1`,
        '%juan%',
        '%de la vega%',
        '%dela vega%',
        '%delavega%'
      );
      user = altResults && altResults.length > 0 ? altResults[0] : null;
    }

    if (user) {
      console.log(`✅ Found user: ${user.firstName} ${user.lastName} (ID: ${user.id})`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Status: ${user.status}\n`);
    } else {
      console.log('❌ User "Juan dela Vega" not found in database.');
      console.log('\n📋 Searching for similar names...');
      const similarUsers = await prisma.$queryRawUnsafe(
        `SELECT id, firstName, lastName, email FROM \`user\` 
         WHERE LOWER(firstName) LIKE ? OR LOWER(lastName) LIKE ?
         LIMIT 10`,
        '%juan%',
        '%vega%'
      );
      if (similarUsers && similarUsers.length > 0) {
        console.log('Found similar users:');
        similarUsers.forEach(u => {
          console.log(`  - ${u.firstName} ${u.lastName} (${u.email})`);
        });
      }
      return;
    }

    // Find all active borrow transactions for this user
    console.log('📚 Searching for active borrow transactions...\n');
    const activeBorrows = await prisma.borrowtransaction.findMany({
      where: {
        userId: user.id,
        returnDate: null, // Active borrows only
        status: {
          in: ['ACTIVE', 'OVERDUE'], // Include both active and overdue
        },
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
          },
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
          },
        },
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    if (activeBorrows.length === 0) {
      console.log('❌ No active borrow transactions found for this user.');
      console.log('   The user has no books currently borrowed.\n');
      return;
    }

    console.log(`✅ Found ${activeBorrows.length} active borrow transaction(s):\n`);
    activeBorrows.forEach((borrow, index) => {
      const daysUntilDue = Math.ceil(
        (new Date(borrow.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      const statusText = daysUntilDue < 0 ? `${Math.abs(daysUntilDue)} days overdue` : `${daysUntilDue} days until due`;
      console.log(`${index + 1}. ${borrow.book.title}`);
      console.log(`   Author: ${borrow.book.author}`);
      console.log(`   Copy #: ${borrow.bookcopy.copyNumber}`);
      console.log(`   Current Borrow Date: ${new Date(borrow.borrowDate).toLocaleDateString()}`);
      console.log(`   Current Due Date: ${new Date(borrow.dueDate).toLocaleDateString()}`);
      console.log(`   ${statusText}`);
      console.log(`   Status: ${borrow.status}`);
      console.log(`   Transaction ID: ${borrow.id}\n`);
    });

    // Calculate new dates: due date = 5 days ago (5 days overdue), borrow date = 10 days before due date
    const now = new Date();
    const overdueDays = 5;
    const newDueDate = new Date(now.getTime() - overdueDays * 24 * 60 * 60 * 1000); // 5 days ago
    const borrowPeriodDays = 10; // Standard borrowing period
    const newBorrowDate = new Date(newDueDate.getTime() - borrowPeriodDays * 24 * 60 * 60 * 1000); // 10 days before due date

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('⚠️  WARNING: This will update borrow and due dates to make books OVERDUE!');
    console.log(`   New borrow date will be: ${newBorrowDate.toLocaleDateString()} ${newBorrowDate.toLocaleTimeString()}`);
    console.log(`   New due date will be: ${newDueDate.toLocaleDateString()} ${newDueDate.toLocaleTimeString()} (5 days ago)`);
    console.log(`   Days overdue: ${overdueDays} days`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Update each borrow transaction
    console.log('📝 Updating borrow and due dates to make books overdue...\n');
    let updatedCount = 0;

    for (const borrow of activeBorrows) {
      const oldBorrowDate = new Date(borrow.borrowDate);
      const oldDueDate = new Date(borrow.dueDate);
      const oldStatus = borrow.status;
      
      // Update borrow date, due date, and status to OVERDUE
      await prisma.borrowtransaction.update({
        where: { id: borrow.id },
        data: { 
          borrowDate: newBorrowDate,
          dueDate: newDueDate,
          status: 'OVERDUE'
        },
      });

      const daysOverdue = Math.ceil((now.getTime() - newDueDate.getTime()) / (1000 * 60 * 60 * 24));

      console.log(`✅ Updated "${borrow.book.title}"`);
      console.log(`   Old Borrow Date: ${oldBorrowDate.toLocaleDateString()}`);
      console.log(`   New Borrow Date: ${newBorrowDate.toLocaleDateString()}`);
      console.log(`   Old Due Date: ${oldDueDate.toLocaleDateString()}`);
      console.log(`   New Due Date: ${newDueDate.toLocaleDateString()} (5 days ago)`);
      console.log(`   Old Status: ${oldStatus}`);
      console.log(`   New Status: OVERDUE`);
      console.log(`   Days Overdue: ${daysOverdue} days\n`);
      updatedCount++;
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 Summary:');
    console.log(`   Total active borrows: ${activeBorrows.length}`);
    console.log(`   Updated transactions: ${updatedCount}`);
    console.log(`   New borrow date: ${newBorrowDate.toLocaleDateString()} ${newBorrowDate.toLocaleTimeString()}`);
    console.log(`   New due date: ${newDueDate.toLocaleDateString()} ${newDueDate.toLocaleTimeString()} (5 days ago)`);
    console.log(`   Days overdue: ${overdueDays} days`);
    console.log(`   Status: OVERDUE`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    if (updatedCount > 0) {
      console.log('✅ Successfully updated all borrow and due dates!');
      console.log(`   Books are now ${overdueDays} days overdue.`);
      console.log('   Status has been set to OVERDUE.\n');
    }

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

