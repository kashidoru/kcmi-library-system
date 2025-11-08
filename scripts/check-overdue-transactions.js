const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkOverdueTransactions() {
  console.log('🔍 Checking overdue transactions in database...\n');

  try {
    const now = new Date();
    
    // Get all overdue transactions
    const overdueTransactions = await prisma.borrowtransaction.findMany({
      where: {
        status: { in: ['ACTIVE', 'OVERDUE'] },
        returnDate: null,
        dueDate: { lt: now }
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        },
        book: {
          select: {
            title: true
          }
        }
      },
      orderBy: {
        dueDate: 'asc'
      }
    });

    console.log(`   Found ${overdueTransactions.length} overdue transactions:\n`);

    // Group by days late
    const byDaysLate = {};
    
    overdueTransactions.forEach(txn => {
      const dueDate = new Date(txn.dueDate);
      const daysLate = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (!byDaysLate[daysLate]) {
        byDaysLate[daysLate] = [];
      }
      byDaysLate[daysLate].push(txn);
    });

    // Show transactions grouped by days late
    Object.keys(byDaysLate).sort((a, b) => parseInt(a) - parseInt(b)).forEach(daysLate => {
      console.log(`   📅 ${daysLate} day(s) late: ${byDaysLate[daysLate].length} transaction(s)`);
      byDaysLate[daysLate].forEach(txn => {
        console.log(`      - ${txn.user.firstName} ${txn.user.lastName} (${txn.user.role}): ${txn.book.title}`);
        console.log(`        Status: ${txn.status}, Notes: ${txn.notes || 'N/A'}`);
        console.log(`        Due Date: ${new Date(txn.dueDate).toLocaleDateString()}`);
      });
    });

    // Specifically check for 1-day and 26-day
    console.log('\n   🔍 Checking for 1-day and 26-day overdue specifically:\n');
    
    const oneDay = overdueTransactions.filter(txn => {
      const dueDate = new Date(txn.dueDate);
      const daysLate = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysLate === 1;
    });

    const twentySixDay = overdueTransactions.filter(txn => {
      const dueDate = new Date(txn.dueDate);
      const daysLate = Math.ceil((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysLate === 26;
    });

    if (oneDay.length > 0) {
      console.log(`   ✅ Found ${oneDay.length} transaction(s) with 1 day late:`);
      oneDay.forEach(txn => {
        console.log(`      - ${txn.user.firstName} ${txn.user.lastName}: ${txn.book.title}`);
        console.log(`        Status: ${txn.status}, ID: ${txn.id}`);
      });
    } else {
      console.log('   ❌ No 1-day overdue transaction found');
    }

    if (twentySixDay.length > 0) {
      console.log(`\n   ✅ Found ${twentySixDay.length} transaction(s) with 26 days late:`);
      twentySixDay.forEach(txn => {
        console.log(`      - ${txn.user.firstName} ${txn.user.lastName}: ${txn.book.title}`);
        console.log(`        Status: ${txn.status}, ID: ${txn.id}`);
      });
    } else {
      console.log('\n   ❌ No 26-day overdue transaction found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

checkOverdueTransactions()
  .then(() => {
    console.log('\n✅ Check completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Check failed:', error);
    process.exit(1);
  });

