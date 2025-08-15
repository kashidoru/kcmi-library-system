const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyFineTable() {
  try {
    console.log('🔍 Verifying Fine table structure...');
    
    // Check if the required fields exist by trying to select them
    const fine = await prisma.fine.findFirst({
      select: {
        id: true,
        amount: true,
        amountPaid: true,
        amountDue: true,
        fineType: true,
        daysOverdue: true,
        status: true,
        dateIssued: true,
        datePaid: true,
        paymentMethod: true,
        notes: true
      }
    });
    
    if (!fine) {
      console.log('ℹ️  No fines found in the database.');
      return;
    }
    
    console.log('✅ Fine table structure verification:');
    console.log('   - amountPaid:', typeof fine.amountPaid, fine.amountPaid);
    console.log('   - amountDue:', typeof fine.amountDue, fine.amountDue);
    console.log('   - fineType:', typeof fine.fineType, fine.fineType);
    console.log('   - daysOverdue:', typeof fine.daysOverdue, fine.daysOverdue);
    console.log('   - status:', typeof fine.status, fine.status);
    
    // Test if we can update a fine with the new fields
    try {
      const testUpdate = await prisma.fine.update({
        where: { id: fine.id },
        data: {
          amountPaid: 0,
          amountDue: fine.amount,
          fineType: 'Overdue fine',
          daysOverdue: 0,
          status: 'UNPAID'
        }
      });
      
      console.log('✅ Fine table update test successful!');
      console.log('   All required fields are working properly.');
      
      // Test payment confirmation
      const paymentTest = await prisma.fine.update({
        where: { id: fine.id },
        data: {
          status: 'PAID',
          amountPaid: fine.amount,
          datePaid: new Date(),
          paymentMethod: 'CASH',
          notes: 'Test payment confirmation'
        }
      });
      
      console.log('✅ Payment confirmation test successful!');
      console.log('   Fine status updated to:', paymentTest.status);
      console.log('   Amount paid:', paymentTest.amountPaid);
      console.log('   Date paid:', paymentTest.datePaid);
      
    } catch (error) {
      console.log('❌ Fine table update test failed:', error.message);
      console.log('   This means the database schema still needs to be updated.');
    }
    
  } catch (error) {
    console.error('❌ Error verifying fine table:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the verification
verifyFineTable()
  .then(() => {
    console.log('✅ Fine table verification completed');
  })
  .catch((error) => {
    console.error('❌ Failed to verify fine table:', error);
    process.exit(1);
  });
