const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function simpleCheckStatus() {
  try {
    console.log('🔍 Simple check of lost/damaged report statuses...');
    
    // Get all reports with minimal data
    const reports = await prisma.lost_damaged_report.findMany({
      select: {
        id: true,
        status: true,
        resolutionType: true,
        fineAmount: true,
        reportDate: true,
      },
    });
    
    console.log(`📊 Found ${reports.length} total reports`);
    
    // Group by status
    const statusCounts = reports.reduce((acc, report) => {
      acc[report.status] = (acc[report.status] || 0) + 1;
      return acc;
    }, {});
    
    console.log('\n📈 Current status distribution:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  ${status}: ${count} reports`);
    });
    
    // Show details for each report
    console.log('\n📋 Report details:');
    reports.forEach((report, index) => {
      console.log(`  Report ${index + 1}:`);
      console.log(`    ID: ${report.id}`);
      console.log(`    Status: ${report.status}`);
      console.log(`    Resolution Type: ${report.resolutionType || 'None'}`);
      console.log(`    Fine Amount: ${report.fineAmount}`);
      console.log(`    Report Date: ${report.reportDate}`);
    });
    
  } catch (error) {
    console.error('❌ Error checking statuses:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
simpleCheckStatus();
