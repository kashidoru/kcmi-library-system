const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function updateReservationSchema() {
  try {
    console.log('🔄 Starting reservation schema update...')

    // Step 1: Add new columns to bookcopy table
    console.log('📝 Adding new columns to bookcopy table...')
    
    try {
      await prisma.$executeRaw`
        ALTER TABLE bookcopy 
        ADD COLUMN reservedBy VARCHAR(50) NULL,
        ADD COLUMN reservationId VARCHAR(50) NULL,
        ADD COLUMN reservationDate TIMESTAMP NULL
      `
      console.log('✅ Added new columns to bookcopy table')
    } catch (error) {
      if (error.message.includes('Duplicate column name')) {
        console.log('ℹ️  Columns already exist, skipping...')
      } else {
        throw error
      }
    }

    // Step 2: Add indexes to bookcopy table
    console.log('🔍 Adding indexes to bookcopy table...')
    
    try {
      await prisma.$executeRaw`
        CREATE INDEX idx_book_copy_reserved_by ON bookcopy(reservedBy)
      `
      console.log('✅ Added index for reservedBy')
    } catch (error) {
      if (error.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index already exists, skipping...')
      } else {
        throw error
      }
    }

    try {
      await prisma.$executeRaw`
        CREATE INDEX idx_book_copy_reservation ON bookcopy(reservationId)
      `
      console.log('✅ Added index for reservationId')
    } catch (error) {
      if (error.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index already exists, skipping...')
      } else {
        throw error
      }
    }

    // Step 3: Update existing bookreservation table structure
    console.log('📚 Updating bookreservation table structure...')
    
    try {
      // Add new columns
      await prisma.$executeRaw`
        ALTER TABLE bookreservation 
        ADD COLUMN bookCopyId VARCHAR(50) NULL,
        ADD COLUMN expectedReturnDate TIMESTAMP NULL,
        ADD COLUMN initialCondition ENUM('EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED') NULL,
        ADD COLUMN conditionNotes TEXT NULL,
        ADD COLUMN fulfilledDate TIMESTAMP NULL,
        ADD COLUMN cancelledDate TIMESTAMP NULL,
        ADD COLUMN cancelledReason TEXT NULL,
        ADD COLUMN created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      `
      console.log('✅ Added new columns to bookreservation table')
    } catch (error) {
      if (error.message.includes('Duplicate column name')) {
        console.log('ℹ️  Some columns already exist, continuing...')
      } else {
        throw error
      }
    }

    // Step 4: Update existing reservations to have default values
    console.log('🔄 Updating existing reservations with default values...')
    
    try {
      await prisma.$executeRaw`
        UPDATE bookreservation 
        SET expectedReturnDate = DATE_ADD(reservationDate, INTERVAL 30 DAY),
            initialCondition = 'GOOD',
            created_at = reservationDate,
            updated_at = reservationDate
        WHERE expectedReturnDate IS NULL
      `
      console.log('✅ Updated existing reservations with default values')
    } catch (error) {
      console.log('⚠️  Warning: Could not update existing reservations:', error.message)
    }

    // Step 5: Add new indexes to bookreservation table
    console.log('🔍 Adding indexes to bookreservation table...')
    
    try {
      await prisma.$executeRaw`
        CREATE INDEX idx_book_reservation_status ON bookreservation(status)
      `
      console.log('✅ Added index for status')
    } catch (error) {
      if (error.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index already exists, skipping...')
      } else {
        throw error
      }
    }

    try {
      await prisma.$executeRaw`
        CREATE INDEX idx_book_reservation_date ON bookreservation(reservationDate)
      `
      console.log('✅ Added index for reservationDate')
    } catch (error) {
      if (error.message.includes('Duplicate key name')) {
        console.log('ℹ️  Index already exists, skipping...')
      } else {
        throw error
      }
    }

    // Step 6: Update bookreservation_status enum if needed
    console.log('🔄 Checking bookreservation_status enum...')
    
    try {
      // Check if PENDING status exists
      const statusCheck = await prisma.$queryRaw`
        SELECT COUNT(*) as count FROM bookreservation WHERE status = 'PENDING'
      `
      console.log('ℹ️  Current reservation statuses:', statusCheck)
    } catch (error) {
      console.log('⚠️  Could not check current statuses:', error.message)
    }

    console.log('✅ Reservation schema update completed successfully!')
    console.log('')
    console.log('📋 Summary of changes:')
    console.log('   • Added reservedBy, reservationId, reservationDate to bookcopy table')
    console.log('   • Added bookCopyId, expectedReturnDate, initialCondition to bookreservation table')
    console.log('   • Added conditionNotes, fulfilledDate, cancelledDate, cancelledReason')
    console.log('   • Added created_at, updated_at timestamps')
    console.log('   • Added necessary indexes for performance')
    console.log('')
    console.log('🚀 The new reservation system is now ready to use!')

  } catch (error) {
    console.error('❌ Error updating reservation schema:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the update
if (require.main === module) {
  updateReservationSchema()
    .then(() => {
      console.log('🎉 Schema update completed!')
      process.exit(0)
    })
    .catch((error) => {
      console.error('💥 Schema update failed:', error)
      process.exit(1)
    })
}

module.exports = { updateReservationSchema }
