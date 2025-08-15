const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkLostDamagedData() {
  try {
    console.log('🔍 Checking lost/damaged report data...');
    
    // Check all reports
    const allReports = await prisma.lost_damaged_report.findMany({
      include: {
        borrowtransaction: true,
        user: true,
        book: true,
      },
    });
    
    console.log(`📊 Found ${allReports.length} total reports`);
    
    // Show each report's details
    allReports.forEach((report, index) => {
      console.log(`\n📋 Report ${index + 1}:`);
      console.log(`  ID: ${report.id}`);
      console.log(`  Book: ${report.book.title}`);
      console.log(`  Status: ${report.status}`);
      console.log(`  Resolution Type: ${report.resolutionType || 'None'}`);
      console.log(`  Fine Amount: ${report.fineAmount}`);
    });
    
    // Check what statuses exist
    const statuses = [...new Set(allReports.map(r => r.status))];
    console.log(`\n📈 Current statuses in database: ${statuses.join(', ')}`);
    
    // Check what resolution types exist
    const resolutionTypes = [...new Set(allReports.map(r => r.resolutionType).filter(Boolean))];
    console.log(`📈 Current resolution types in database: ${resolutionTypes.join(', ')}`);
    
  } catch (error) {
    console.error('❌ Error checking data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
checkLostDamagedData();
