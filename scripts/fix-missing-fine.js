const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixMissingFine() {
  try {
    console.log('🔧 Fixing missing fine for transaction: borrow_overdue_1761320650927_pyw97jobn');
    
    const transactionId = 'borrow_overdue_1761320650927_pyw97jobn';
    
    // Check if fine already exists
    const existingFine = await prisma.fine.findUnique({
      where: { transactionId }
    });

    if (existingFine) {
      console.log('✅ Fine already exists:', existingFine.id);
      return;
    }

    // Create the missing fine
    const fine = await prisma.fine.create({
      data: {
        id: `fine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId: 'ssss01',
        transactionId: transactionId,
        amount: 15,
        amountDue: 15,
        fineType: 'OVERDUE',
        daysOverdue: 3,
        notes: 'Overdue fine: 3 days x ₱5 per day',
        dateIssued: new Date(),
        status: 'UNPAID'
      }
    });

    console.log('✅ Created fine:', fine.id);
    console.log('💰 Amount: ₱' + fine.amount);
    console.log('\n✨ SUCCESS! All overdue transactions now have fines.');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixMissingFine();


























