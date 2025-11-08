const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function clearSeededFines() {
  console.log('🧹 Clearing fines created by seeding script...\n');

  try {
    // Find all fines that match the pattern from seeding script
    const seededFines = await prisma.fine.findMany({
      where: {
        OR: [
          { id: { startsWith: 'fine_bt_' } },
          { notes: { contains: 'days overdue' } }
        ]
      },
      include: {
        borrowtransaction: true
      }
    });

    console.log(`   Found ${seededFines.length} fines to delete...`);

    if (seededFines.length === 0) {
      console.log('   ✅ No seeded fines found. Database is clean.\n');
      return;
    }

    // Delete all seeded fines
    const deleteResult = await prisma.fine.deleteMany({
      where: {
        OR: [
          { id: { startsWith: 'fine_bt_' } },
          { notes: { contains: 'days overdue' } }
        ]
      }
    });

    console.log(`   ✅ Deleted ${deleteResult.count} fines\n`);
    console.log('   ℹ️  Overdue transactions remain in the database.');
    console.log('   ℹ️  Fines will be created when processed from Overdue Tracking.\n');

  } catch (error) {
    console.error('   ❌ Error clearing fines:', error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

clearSeededFines()
  .then(() => {
    console.log('✅ Fine clearing completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });

