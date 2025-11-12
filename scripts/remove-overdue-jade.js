const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function removeOverdueForJade() {
  try {
    console.log('🔍 Looking for Jade Arcenal...');
    
    // Find Jade Arcenal
    const user = await prisma.user.findFirst({
      where: {
        firstName: 'Jade',
        lastName: 'Arcenal'
      }
    });

    if (!user) {
      console.error('❌ User Jade Arcenal not found');
      console.log('📝 Available users:');
      const allUsers = await prisma.user.findMany({
        select: { id: true, firstName: true, lastName: true, email: true }
      });
      allUsers.forEach(u => {
        console.log(`   - ${u.firstName} ${u.lastName} (${u.email})`);
      });
      return;
    }

    console.log(`✅ Found user: ${user.firstName} ${user.lastName} - ID: ${user.id}`);

    // Find all overdue transactions for Jade
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdueTransactions = await prisma.borrowtransaction.findMany({
      where: {
        userId: user.id,
        status: {
          in: ['ACTIVE', 'OVERDUE']
        },
        dueDate: {
          lt: today // Due date is before today
        },
        returnDate: null // Not yet returned
      },
      include: {
        book: {
          select: { title: true }
        },
        bookcopy: {
          select: { copyNumber: true, id: true }
        }
      }
    });

    if (overdueTransactions.length === 0) {
      console.log('✅ No overdue transactions found for Jade Arcenal');
      return;
    }

    console.log(`📚 Found ${overdueTransactions.length} overdue transaction(s):`);
    overdueTransactions.forEach((txn, index) => {
      const daysOverdue = Math.ceil((today - new Date(txn.dueDate)) / (1000 * 60 * 60 * 24));
      console.log(`   ${index + 1}. ${txn.book.title} (Copy #${txn.bookcopy.copyNumber}) - ${daysOverdue} days overdue`);
    });

    let totalFinesWaived = 0;

    // Update all overdue transactions to RETURNED status
    for (const txn of overdueTransactions) {
      const returnDate = new Date();
      
      // Update transaction to RETURNED
      await prisma.borrowtransaction.update({
        where: { id: txn.id },
        data: {
          status: 'RETURNED',
          returnDate: returnDate,
          returnCondition: txn.initialCondition || 'GOOD'
        }
      });

      // Update book copy status to AVAILABLE
      await prisma.bookcopy.update({
        where: { id: txn.bookCopyId },
        data: {
          status: 'AVAILABLE',
          lastUpdated: returnDate
        }
      });

      // Delete or mark associated fines as WAIVED
      const fines = await prisma.fine.findMany({
        where: {
          transactionId: txn.id,
          status: 'UNPAID'
        }
      });

      for (const fine of fines) {
        await prisma.fine.update({
          where: { id: fine.id },
          data: {
            status: 'WAIVED',
            notes: fine.notes ? `${fine.notes} - Waived: Overdue removed by script` : 'Waived: Overdue removed by script'
          }
        });
        console.log(`   💰 Waived fine: ${fine.id} (₱${fine.amountDue})`);
        totalFinesWaived++;
      }

      console.log(`   ✅ Returned: ${txn.book.title} (Copy #${txn.bookcopy.copyNumber})`);
    }

    console.log('\n✨ SUCCESS! Removed overdue status for Jade Arcenal:');
    console.log(`   Transactions returned: ${overdueTransactions.length}`);
    console.log(`   Fines waived: ${totalFinesWaived}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

removeOverdueForJade();

