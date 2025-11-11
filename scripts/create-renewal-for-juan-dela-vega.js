const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function ensureRenewalTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS renewal_request (
      id VARCHAR(255) PRIMARY KEY,
      borrowTransactionId VARCHAR(255) NOT NULL,
      userId VARCHAR(255) NOT NULL,
      bookId VARCHAR(255) NOT NULL,
      bookCopyId VARCHAR(255) NOT NULL,
      currentDueDate DATETIME(3) NOT NULL,
      requestedDueDate DATETIME(3) NOT NULL,
      reason TEXT NULL,
      notes TEXT NULL,
      status ENUM('PENDING','APPROVED','REJECTED','CANCELLED') DEFAULT 'PENDING',
      requestDate DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      approvedDate DATETIME(3) NULL,
      approvedBy VARCHAR(255) NULL,
      rejectionReason TEXT NULL,
      createdAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3),
      updatedAt DATETIME(3) DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_renewal_user (userId),
      INDEX idx_renewal_status (status),
      INDEX idx_renewal_date (requestDate)
    );
  `);
}

async function main() {
  console.log('🔍 Searching for Juan dela Vega...\n');

  try {
    await ensureRenewalTable();

    // Search for Juan dela Vega using case-insensitive SQL query
    const userResults = await prisma.$queryRawUnsafe(
      `SELECT * FROM \`user\` 
       WHERE LOWER(firstName) LIKE ? 
       AND LOWER(lastName) LIKE ? 
       LIMIT 1`,
      '%juan%',
      '%dela vega%'
    );

    let user = userResults && userResults.length > 0 ? userResults[0] : null;

    // If not found, try alternative spellings
    if (!user) {
      const altResults = await prisma.$queryRawUnsafe(
        `SELECT * FROM \`user\` 
         WHERE LOWER(firstName) LIKE ? 
         AND (LOWER(lastName) LIKE ? OR LOWER(lastName) LIKE ? OR LOWER(lastName) LIKE ?)
         LIMIT 1`,
        '%juan%',
        '%de la vega%',
        '%dela vega%',
        '%delavega%'
      );
      user = altResults && altResults.length > 0 ? altResults[0] : null;
    }

    if (user) {
      console.log(`✅ Found user: ${user.firstName} ${user.lastName} (ID: ${user.id})`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Status: ${user.status}\n`);
    } else {
      console.log('❌ User "Juan dela Vega" not found in database.');
      console.log('\n📋 Searching for similar names...');
      const similarUsers = await prisma.$queryRawUnsafe(
        `SELECT id, firstName, lastName, email FROM \`user\` 
         WHERE LOWER(firstName) LIKE ? OR LOWER(lastName) LIKE ?
         LIMIT 10`,
        '%juan%',
        '%vega%'
      );
      if (similarUsers && similarUsers.length > 0) {
        console.log('Found similar users:');
        similarUsers.forEach(u => {
          console.log(`  - ${u.firstName} ${u.lastName} (${u.email})`);
        });
      }
      return;
    }

    // Find all active borrow transactions for this user
    console.log('📚 Searching for active borrow transactions...\n');
    const activeBorrows = await prisma.borrowtransaction.findMany({
      where: {
        userId: user.id,
        returnDate: null, // Active borrows only
        status: {
          in: ['ACTIVE', 'OVERDUE'], // Include both active and overdue
        },
      },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
          },
        },
        bookcopy: {
          select: {
            id: true,
            copyNumber: true,
          },
        },
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    if (activeBorrows.length === 0) {
      console.log('❌ No active borrow transactions found for this user.');
      console.log('   The user has no books currently borrowed.\n');
      return;
    }

    console.log(`✅ Found ${activeBorrows.length} active borrow transaction(s):\n`);
    activeBorrows.forEach((borrow, index) => {
      const daysUntilDue = Math.ceil(
        (new Date(borrow.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
      console.log(`${index + 1}. ${borrow.book.title}`);
      console.log(`   Author: ${borrow.book.author}`);
      console.log(`   Copy #: ${borrow.bookcopy.copyNumber}`);
      console.log(`   Due Date: ${new Date(borrow.dueDate).toLocaleDateString()}`);
      console.log(`   Days until due: ${daysUntilDue}`);
      console.log(`   Status: ${borrow.status}`);
      console.log(`   Transaction ID: ${borrow.id}\n`);
    });

    // Check for existing renewal requests
    console.log('🔍 Checking for existing renewal requests...\n');
    const existingRenewals = await prisma.$queryRawUnsafe(
      `SELECT id, borrowTransactionId, status FROM renewal_request 
       WHERE userId = ? AND status = 'PENDING'`,
      user.id
    );

    if (existingRenewals.length > 0) {
      console.log(`⚠️  Found ${existingRenewals.length} existing pending renewal request(s).`);
      existingRenewals.forEach(r => {
        console.log(`   - Request ID: ${r.id}, Transaction: ${r.borrowTransactionId}, Status: ${r.status}`);
      });
      console.log('');
    }

    // Create renewal requests for each active borrow
    console.log('📝 Creating renewal requests...\n');
    let createdCount = 0;
    let skippedCount = 0;

    for (const borrow of activeBorrows) {
      // Check if renewal request already exists for this transaction
      const existingRenewal = await prisma.$queryRawUnsafe(
        `SELECT id FROM renewal_request 
         WHERE borrowTransactionId = ? AND status = 'PENDING' 
         LIMIT 1`,
        borrow.id
      );

      if (existingRenewal.length > 0) {
        console.log(`⏭️  Skipping "${borrow.book.title}" - renewal request already exists`);
        skippedCount++;
        continue;
      }

      // Calculate renewal period based on user role
      let extensionDays = 14; // Default fallback
      if (user.role === 'STUDENT') {
        extensionDays = 3; // Students: +3 days
      } else if (user.role === 'TEACHER') {
        extensionDays = 120; // Teachers: ~1 semester (~4 months)
      }

      const now = new Date();
      const currentDueDate = borrow.dueDate;
      const requestedDueDate = new Date(
        currentDueDate.getTime() + extensionDays * 24 * 60 * 60 * 1000
      );

      // Generate unique request ID
      const requestId = `rr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

      // Insert renewal request
      await prisma.$executeRawUnsafe(
        `INSERT INTO renewal_request 
         (id, borrowTransactionId, userId, bookId, bookCopyId, currentDueDate, requestedDueDate, reason, notes, status, requestDate)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
        requestId,
        borrow.id,
        user.id,
        borrow.bookId,
        borrow.bookCopyId,
        currentDueDate,
        requestedDueDate,
        'Renewal request created via script',
        `Automatic renewal request for ${borrow.book.title}`,
        now
      );

      console.log(`✅ Created renewal request for "${borrow.book.title}"`);
      console.log(`   Request ID: ${requestId}`);
      console.log(`   Current Due: ${new Date(currentDueDate).toLocaleDateString()}`);
      console.log(`   Requested Due: ${new Date(requestedDueDate).toLocaleDateString()}`);
      console.log(`   Extension: +${extensionDays} days\n`);
      createdCount++;
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 Summary:');
    console.log(`   Total active borrows: ${activeBorrows.length}`);
    console.log(`   Renewal requests created: ${createdCount}`);
    console.log(`   Renewal requests skipped: ${skippedCount}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    if (createdCount > 0) {
      console.log('✅ Successfully created renewal requests!');
      console.log('   These requests are now PENDING and await librarian approval.\n');
    }

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });

