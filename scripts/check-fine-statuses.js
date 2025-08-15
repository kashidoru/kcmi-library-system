const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkFineStatuses() {
  try {
    console.log('🔍 Checking fine payment statuses...');
    
    // Get all lost/damaged reports
    const reports = await prisma.lost_damaged_report.findMany({
      include: {
        borrowtransaction: true,
        user: true,
        book: true,
      },
    });
    
    console.log(`📊 Found ${reports.length} reports to check`);
    
    for (const report of reports) {
      console.log(`\n📋 Report: ${report.book.title} (${report.id})`);
      console.log(`  Status: ${report.status}`);
      console.log(`  Resolution Type: ${report.resolutionType || 'None'}`);
      console.log(`  Fine Amount: ${report.fineAmount}`);
      
      // Look for associated fines
      const fines = await prisma.fine.findMany({
        where: {
          transactionId: report.transactionId,
          userId: report.userId,
          fineType: { contains: 'Lost/Damaged Book' },
        },
      });
      
      if (fines.length === 0) {
        console.log(`  💰 No fines found`);
        continue;
      }
      
      console.log(`  💰 Found ${fines.length} fine(s):`);
      
      fines.forEach((fine, index) => {
        console.log(`    Fine ${index + 1}:`);
        console.log(`      ID: ${fine.id}`);
        console.log(`      Amount: ${fine.amount}`);
        console.log(`      Amount Paid: ${fine.amountPaid}`);
        console.log(`      Amount Due: ${fine.amountDue}`);
        console.log(`      Status: ${fine.status}`);
        console.log(`      Type: ${fine.fineType}`);
      });
      
      // Check if status matches fine payment
      const hasUnpaidFines = fines.some(fine => fine.status !== 'PAID');
      const statusMismatch = (report.status === 'RESOLVED' && hasUnpaidFines) || 
                             (report.status === 'ON_PROCESS' && !hasUnpaidFines);
      
      if (statusMismatch) {
        console.log(`  ⚠️  STATUS MISMATCH DETECTED!`);
        if (report.status === 'RESOLVED' && hasUnpaidFines) {
          console.log(`      Report is RESOLVED but fines are unpaid`);
          console.log(`      Should be: ON_PROCESS`);
        } else if (report.status === 'ON_PROCESS' && !hasUnpaidFines) {
          console.log(`      Report is ON_PROCESS but all fines are paid`);
          console.log(`      Should be: RESOLVED`);
        }
      } else {
        console.log(`  ✅ Status matches fine payment status`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking fine statuses:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
checkFineStatuses();
