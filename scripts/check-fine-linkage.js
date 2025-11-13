const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkFineLinkage() {
  try {
    console.log('🔍 Checking fine linkage for Jade Arcenal...');
    
    // Get all transactions for Jade
    const transactions = await prisma.borrowtransaction.findMany({
      where: {
        userId: 'ssss01'
      },
      include: {
        book: {
          select: {
            title: true
          }
        },
        fine: true
      }
    });

    console.log(`\n📚 Found ${transactions.length} transactions:`);
    
    transactions.forEach((t, index) => {
      console.log(`\n${index + 1}. Transaction: ${t.id}`);
      console.log(`   Book: ${t.book?.title}`);
      console.log(`   Status: ${t.status}`);
      console.log(`   Due: ${t.dueDate}`);
      console.log(`   Fine linked: ${t.fine ? '✅ YES' : '❌ NO'}`);
      if (t.fine) {
        console.log(`   Fine ID: ${t.fine.id}`);
        console.log(`   Fine Amount: ₱${t.fine.amount}`);
      }
    });

    // Check all fines for Jade
    console.log('\n\n💰 Checking all fines for Jade:');
    const fines = await prisma.fine.findMany({
      where: {
        userId: 'ssss01'
      }
    });

    console.log(`Found ${fines.length} fines:`);
    fines.forEach((f, index) => {
      console.log(`\n${index + 1}. Fine: ${f.id}`);
      console.log(`   Transaction ID: ${f.transactionId}`);
      console.log(`   Amount: ₱${f.amount}`);
      console.log(`   Status: ${f.status}`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkFineLinkage();


























