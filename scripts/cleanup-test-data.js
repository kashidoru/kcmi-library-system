const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Starting cleanup of test data...');

  try {
    // Find test users
    const testUsers = await prisma.user.findMany({
      where: {
        OR: [
          { idNumber: 'STU001' },
          { idNumber: 'STU002' },
          { idNumber: 'STU003' },
          { idNumber: 'TCH001' }
        ]
      }
    });

    if (testUsers.length === 0) {
      console.log('✅ No test users found to clean up.');
      return;
    }

    console.log(`Found ${testUsers.length} test users to clean up.`);

    // Delete related data first
    const userIds = testUsers.map(user => user.id);

    // Delete fines
    const deletedFines = await prisma.fine.deleteMany({
      where: { userId: { in: userIds } }
    });
    console.log(`🗑️  Deleted ${deletedFines.count} fines`);

    // Delete borrow transactions
    const deletedBorrows = await prisma.borrowtransaction.deleteMany({
      where: { userId: { in: userIds } }
    });
    console.log(`🗑️  Deleted ${deletedBorrows.count} borrow transactions`);

    // Delete lost/damaged reports
    const deletedReports = await prisma.lost_damaged_report.deleteMany({
      where: { userId: { in: userIds } }
    });
    console.log(`🗑️  Deleted ${deletedReports.count} lost/damaged reports`);

    // Delete book requests
    const deletedBookRequests = await prisma.bookrequest.deleteMany({
      where: { userId: { in: userIds } }
    });
    console.log(`🗑️  Deleted ${deletedBookRequests.count} book requests`);

    // Delete users
    const deletedUsers = await prisma.user.deleteMany({
      where: { id: { in: userIds } }
    });
    console.log(`🗑️  Deleted ${deletedUsers.count} test users`);

    // Reset book copy statuses to AVAILABLE for any copies that were BORROWED by test users
    const updatedCopies = await prisma.bookcopy.updateMany({
      where: { status: 'BORROWED' },
      data: { status: 'AVAILABLE' }
    });
    console.log(`📚 Reset ${updatedCopies.count} book copies to AVAILABLE`);

    console.log('✅ Test data cleanup completed successfully!');

  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error('❌ Cleanup failed:', e);
    process.exit(1);
  });
