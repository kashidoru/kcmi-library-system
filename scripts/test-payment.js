const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testPayment() {
  try {
    console.log('🧪 Testing payment confirmation with current database structure...');
    
    // First, let's see what fines exist
    const fines = await prisma.fine.findMany({
      take: 3,
      select: {
        id: true,
        amount: true,
        status: true,
        dateIssued: true,
        datePaid: true,
        paymentMethod: true,
        notes: true
      }
    });
    
    if (fines.length === 0) {
      console.log('ℹ️  No fines found in database. Create a fine first.');
      return;
    }
    
    console.log(`📊 Found ${fines.length} fines:`);
    fines.forEach((fine, index) => {
      console.log(`   ${index + 1}. ID: ${fine.id}, Amount: ₱${fine.amount}, Status: ${fine.status}`);
    });
    
    // Test updating a fine to PAID status
    const testFine = fines[0];
    console.log(`\n🔧 Testing payment confirmation for fine: ${testFine.id}`);
    
    try {
      const updatedFine = await prisma.fine.update({
        where: { id: testFine.id },
        data: {
          status: 'PAID',
          datePaid: new Date(),
          paymentMethod: 'CASH',
          notes: `Test payment confirmation - Receipt: TEST-001`
        }
      });
      
      console.log('✅ Payment confirmation test successful!');
      console.log('   Updated fine:', {
        id: updatedFine.id,
        status: updatedFine.status,
        datePaid: updatedFine.datePaid,
        paymentMethod: updatedFine.paymentMethod,
        notes: updatedFine.notes
      });
      
      // Reset the fine back to UNPAID for testing
      await prisma.fine.update({
        where: { id: testFine.id },
        data: {
          status: 'UNPAID',
          datePaid: null,
          paymentMethod: null,
          notes: testFine.notes
        }
      });
      
      console.log('🔄 Reset fine back to UNPAID for future testing');
      
    } catch (error) {
      console.log('❌ Payment confirmation test failed:', error.message);
      console.log('   This means the database schema needs to be updated.');
    }
    
  } catch (error) {
    console.error('❌ Error testing payment:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testPayment()
  .then(() => {
    console.log('✅ Payment test completed');
  })
  .catch((error) => {
    console.error('❌ Failed to test payment:', error);
    process.exit(1);
  });
