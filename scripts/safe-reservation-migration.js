const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function safeReservationMigration() {
  try {
    console.log('🔄 Starting safe reservation migration...');
    
    // Check if the new columns already exist
    const tableInfo = await prisma.$queryRaw`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'bookreservation'
    `;
    
    const existingColumns = tableInfo.map(col => col.COLUMN_NAME);
    console.log('📋 Existing columns:', existingColumns);
    
    // Add new columns to bookreservation table if they don't exist
    if (!existingColumns.includes('bookCopyId')) {
      console.log('➕ Adding bookCopyId column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN bookCopyId VARCHAR(191) NULL`;
    }
    
    if (!existingColumns.includes('expectedReturnDate')) {
      console.log('➕ Adding expectedReturnDate column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN expectedReturnDate DATETIME(3) NOT NULL DEFAULT (CURRENT_DATE + INTERVAL 14 DAY)`;
    }
    
    if (!existingColumns.includes('initialCondition')) {
      console.log('➕ Adding initialCondition column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN initialCondition ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NOT NULL DEFAULT 'GOOD'`;
    }
    
    if (!existingColumns.includes('conditionNotes')) {
      console.log('➕ Adding conditionNotes column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN conditionNotes TEXT NULL`;
    }
    
    if (!existingColumns.includes('fulfilledDate')) {
      console.log('➕ Adding fulfilledDate column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN fulfilledDate DATETIME(3) NULL`;
    }
    
    if (!existingColumns.includes('cancelledDate')) {
      console.log('➕ Adding cancelledDate column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN cancelledDate DATETIME(3) NULL`;
    }
    
    if (!existingColumns.includes('cancelledReason')) {
      console.log('➕ Adding cancelledReason column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN cancelledReason TEXT NULL`;
    }
    
    if (!existingColumns.includes('created_at')) {
      console.log('➕ Adding created_at column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)`;
    }
    
    if (!existingColumns.includes('updated_at')) {
      console.log('➕ Adding updated_at column...');
      await prisma.$executeRaw`ALTER TABLE bookreservation ADD COLUMN updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)`;
    }
    
    // Update existing reservations with default values
    console.log('🔄 Updating existing reservations...');
    await prisma.$executeRaw`
      UPDATE bookreservation 
      SET expectedReturnDate = COALESCE(expectedReturnDate, (CURRENT_DATE + INTERVAL 14 DAY)),
          initialCondition = COALESCE(initialCondition, 'GOOD'),
          status = COALESCE(status, 'PENDING'),
          created_at = COALESCE(created_at, CURRENT_TIMESTAMP(3)),
          updated_at = CURRENT_TIMESTAMP(3)
      WHERE expectedReturnDate IS NULL 
         OR initialCondition IS NULL 
         OR status IS NULL 
         OR created_at IS NULL
    `;
    
    // Add new columns to bookcopy table if they don't exist
    const bookcopyTableInfo = await prisma.$queryRaw`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'bookcopy'
    `;
    
    const existingBookcopyColumns = bookcopyTableInfo.map(col => col.COLUMN_NAME);
    
    if (!existingBookcopyColumns.includes('reservedBy')) {
      console.log('➕ Adding reservedBy column to bookcopy...');
      await prisma.$executeRaw`ALTER TABLE bookcopy ADD COLUMN reservedBy VARCHAR(191) NULL`;
    }
    
    if (!existingBookcopyColumns.includes('reservationId')) {
      console.log('➕ Adding reservationId column to bookcopy...');
      await prisma.$executeRaw`ALTER TABLE bookcopy ADD COLUMN reservationId VARCHAR(191) NULL`;
    }
    
    if (!existingBookcopyColumns.includes('reservationDate')) {
      console.log('➕ Adding reservationDate column to bookcopy...');
      await prisma.$executeRaw`ALTER TABLE bookcopy ADD COLUMN reservationDate DATETIME(3) NULL`;
    }
    
    // Add indexes if they don't exist
    console.log('🔍 Adding indexes...');
    
    // Check and add indexes for bookreservation
    try {
      await prisma.$executeRaw`CREATE INDEX idx_book_reservation_status ON bookreservation(status)`;
      console.log('✅ Added index for status');
    } catch (e) {
      if (e.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index for status already exists');
      } else {
        console.log('⚠️  Could not add status index:', e.message);
      }
    }
    
    try {
      await prisma.$executeRaw`CREATE INDEX idx_book_reservation_date ON bookreservation(reservationDate)`;
      console.log('✅ Added index for reservationDate');
    } catch (e) {
      if (e.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index for reservationDate already exists');
      } else {
        console.log('⚠️  Could not add reservationDate index:', e.message);
      }
    }
    
    // Check and add indexes for bookcopy
    try {
      await prisma.$executeRaw`CREATE INDEX idx_book_copy_reserved_by ON bookcopy(reservedBy)`;
      console.log('✅ Added index for reservedBy');
    } catch (e) {
      if (e.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index for reservedBy already exists');
      } else {
        console.log('⚠️  Could not add reservedBy index:', e.message);
      }
    }
    
    try {
      await prisma.$executeRaw`CREATE INDEX idx_book_copy_reservation ON bookcopy(reservationId)`;
      console.log('✅ Added index for reservationId');
    } catch (e) {
      if (e.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index for reservationId already exists');
      } else {
        console.log('⚠️  Could not add reservationId index:', e.message);
      }
    }
    
    console.log('✅ Safe reservation migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
safeReservationMigration()
  .then(() => {
    console.log('🎉 Migration completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  });
