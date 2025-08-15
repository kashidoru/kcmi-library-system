const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function manuallyFixLostDamaged() {
  try {
    console.log('🔍 Manually fixing lost/damaged report statuses...');
    
    // First, let's see what we have
    const allReports = await prisma.lost_damaged_report.findMany({
      include: {
        borrowtransaction: true,
        user: true,
        book: true,
      },
    });
    
    console.log(`📊 Found ${allReports.length} total reports`);
    
    // Find reports marked as RESOLVED
    const resolvedReports = allReports.filter(report => report.status === 'RESOLVED');
    console.log(`🔍 Found ${resolvedReports.length} reports marked as RESOLVED`);
    
    if (resolvedReports.length === 0) {
      console.log('✅ No resolved reports to check. All good!');
      return;
    }
    
    // Check each resolved report for unpaid fines
    let fixedCount = 0;
    
    for (const report of resolvedReports) {
      console.log(`\n📋 Checking report ${report.id} (${report.book.title})`);
      
      // Look for associated fines
      const fines = await prisma.fine.findMany({
        where: {
          transactionId: report.transactionId,
          userId: report.userId,
          fineType: { contains: 'Lost/Damaged Book' },
        },
      });
      
      if (fines.length === 0) {
        console.log(`  ⚠️  No fines found for this report`);
        continue;
      }
      
      console.log(`  💰 Found ${fines.length} fine(s)`);
      
      // Check if any fines are unpaid
      const hasUnpaidFines = fines.some(fine => fine.status !== 'PAID');
      
      if (hasUnpaidFines) {
        console.log(`  ❌ Found unpaid fines - needs to be moved to ON_PROCESS`);
        
        // Use raw SQL to update the status since the enum might not be updated
        try {
          await prisma.$executeRaw`
            UPDATE lost_damaged_report 
            SET status = 'ON_PROCESS', 
                resolutionType = 'FINE_SET',
                resolutionDate = NULL,
                resolutionNotes = CONCAT(COALESCE(resolutionNotes, ''), ' - Status corrected: fine not yet paid')
            WHERE id = ${report.id}
          `;
          
          console.log(`  ✅ Updated report ${report.id} to ON_PROCESS status using raw SQL`);
          fixedCount++;
        } catch (sqlError) {
          console.log(`  ❌ SQL update failed:`, sqlError.message);
          
          // Try alternative approach - update to PENDING first
          try {
            await prisma.lost_damaged_report.update({
              where: { id: report.id },
              data: {
                status: 'PENDING',
                resolutionType: 'FINE_PAID',
                resolutionNotes: report.resolutionNotes + ' - Status corrected: fine not yet paid',
              },
            });
            console.log(`  ✅ Updated report ${report.id} to PENDING status as fallback`);
            fixedCount++;
          } catch (fallbackError) {
            console.log(`  ❌ Fallback update also failed:`, fallbackError.message);
          }
        }
      } else {
        console.log(`  ✅ All fines are paid - status is correct`);
      }
    }
    
    console.log(`\n🎯 Summary:`);
    console.log(`  Reports fixed: ${fixedCount}`);
    console.log(`  Total resolved reports checked: ${resolvedReports.length}`);
    
    if (fixedCount > 0) {
      console.log(`\n✅ Successfully fixed ${fixedCount} reports!`);
    } else {
      console.log(`\n✅ No reports needed fixing. All statuses are correct!`);
    }
    
  } catch (error) {
    console.error('❌ Error fixing lost/damaged report statuses:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
manuallyFixLostDamaged();
