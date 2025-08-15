const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function fixLostDamagedStatus() {
  try {
    console.log('🔍 Starting to fix lost/damaged report statuses...');
    
    // First, let's see what reports we have
    const allReports = await prisma.lost_damaged_report.findMany({
      include: {
        borrowtransaction: true,
        user: true,
        book: true,
      },
    });
    
    console.log(`📊 Found ${allReports.length} total reports`);
    
    // Group reports by status
    const reportsByStatus = allReports.reduce((acc, report) => {
      acc[report.status] = acc[report.status] || [];
      acc[report.status].push(report);
      return acc;
    }, {});
    
    console.log('📈 Current status distribution:');
    Object.entries(reportsByStatus).forEach(([status, reports]) => {
      console.log(`  ${status}: ${reports.length} reports`);
    });
    
    // Find reports marked as RESOLVED
    const resolvedReports = allReports.filter(report => report.status === 'RESOLVED');
    console.log(`\n🔍 Found ${resolvedReports.length} reports marked as RESOLVED`);
    
    if (resolvedReports.length === 0) {
      console.log('✅ No resolved reports to check. All good!');
      return;
    }
    
    // Check each resolved report for unpaid fines
    let fixedCount = 0;
    let alreadyCorrectCount = 0;
    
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
        
        // Update the report status to ON_PROCESS
        await prisma.lost_damaged_report.update({
          where: { id: report.id },
          data: {
            status: 'ON_PROCESS',
            resolutionType: 'FINE_SET',
            resolutionNotes: report.resolutionNotes || 'Status corrected - fine not yet paid',
            resolutionDate: null, // Remove resolution date since it's not actually resolved
          },
        });
        
        console.log(`  ✅ Updated report ${report.id} to ON_PROCESS status`);
        fixedCount++;
      } else {
        console.log(`  ✅ All fines are paid - status is correct`);
        alreadyCorrectCount++;
      }
    }
    
    console.log(`\n🎯 Summary:`);
    console.log(`  Reports fixed: ${fixedCount}`);
    console.log(`  Reports already correct: ${alreadyCorrectCount}`);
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
fixLostDamagedStatus();
