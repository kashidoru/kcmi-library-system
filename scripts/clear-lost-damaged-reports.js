const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function clearLostDamagedReports() {
  console.log('🧹 Clearing all lost and damaged reports...\n');

  try {
    // Find all lost_damaged_report entries
    const allReports = await prisma.lost_damaged_report.findMany({
      where: {
        status: 'PENDING'
      }
    });

    console.log(`   Found ${allReports.length} pending lost/damaged reports to delete...`);

    if (allReports.length === 0) {
      console.log('   ✅ No pending lost/damaged reports found. Database is clean.\n');
      return;
    }

    // Delete all pending reports
    const deleteResult = await prisma.lost_damaged_report.deleteMany({
      where: {
        status: 'PENDING'
      }
    });

    console.log(`   ✅ Successfully deleted ${deleteResult.count} lost/damaged reports.\n`);
    console.log('   ℹ️  New reports will be created when seeding.\n');

  } catch (error) {
    console.error('   ❌ Error clearing lost/damaged reports:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

clearLostDamagedReports()
  .then(() => {
    console.log('✅ Clearing completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Clearing failed:', error);
    process.exit(1);
  });

