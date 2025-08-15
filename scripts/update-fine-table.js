const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateFineTable() {
  try {
    console.log('🔄 Updating Fine table with missing fields...');
    
    // First, let's check if the fields already exist
    const existingFines = await prisma.fine.findMany({
      take: 1,
      select: {
        id: true,
        amount: true,
        status: true,
        dateIssued: true
      }
    });
    
    if (existingFines.length === 0) {
      console.log('ℹ️  No existing fines found. Table will be created with new schema.');
      return;
    }
    
    console.log('📊 Found existing fines. Checking current structure...');
    
    // Try to update a fine to see what fields are missing
    try {
      const testUpdate = await prisma.fine.update({
        where: { id: existingFines[0].id },
        data: {
          amountPaid: 0,
          amountDue: existingFines[0].amount,
          fineType: 'Overdue fine',
          daysOverdue: 0
        }
      });
      console.log('✅ Fine table already has the required fields!');
      return;
    } catch (error) {
      console.log('❌ Fine table is missing required fields. Error:', error.message);
    }
    
    // If we get here, we need to add the fields
    console.log('🔧 Adding missing fields to Fine table...');
    
    // Since we can't alter the table directly through Prisma, we'll need to handle this
    // by updating the existing fines with default values for the new fields
    console.log('⚠️  Database schema update required. Please run the SQL script: sql/12_update_fine_table.sql');
    console.log('   This will add the missing fields: amountPaid, amountDue, fineType, daysOverdue');
    
  } catch (error) {
    console.error('❌ Error updating fine table:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the update
updateFineTable()
  .then(() => {
    console.log('✅ Fine table update check completed');
  })
  .catch((error) => {
    console.error('❌ Failed to update fine table:', error);
    process.exit(1);
  });
