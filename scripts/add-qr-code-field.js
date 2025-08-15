const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function addQrCodeField() {
  try {
    console.log('🔄 Checking for existing qrCode field...');
    
    // Check if the qrCode column already exists
    try {
      await prisma.$executeRaw`
        SELECT qrCode FROM \`user\` LIMIT 1
      `;
      console.log('✅ qrCode field already exists in user table');
    } catch (error) {
      if (error.message.includes('Unknown column')) {
        console.log('🔄 Adding qrCode field to user table...');
        // Add the qrCode column to the user table
        await prisma.$executeRaw`
          ALTER TABLE \`user\` 
          ADD COLUMN \`qrCode\` VARCHAR(191) NULL
        `;
        console.log('✅ Successfully added qrCode field to user table');
      } else {
        throw error;
      }
    }
    
    // Update existing users to have a default QR code value
    const users = await prisma.user.findMany({
      where: {
        role: 'STUDENT'
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        academicLevelType: true,
        gradeLevel: true,
        course: true,
        qrCode: true
      }
    });
    
    console.log(`📊 Found ${users.length} student users to check`);
    
    let updatedCount = 0;
    for (const user of users) {
      // Only update if qrCode is null or empty
      if (!user.qrCode) {
        // Generate a simple QR code identifier for existing users
        const qrCode = `STUDENT_${user.id}_${Date.now()}`;
        
        await prisma.user.update({
          where: { id: user.id },
          data: { qrCode }
        });
        
        console.log(`✅ Updated QR code for user: ${user.firstName} ${user.lastName}`);
        updatedCount++;
      } else {
        console.log(`ℹ️  User ${user.firstName} ${user.lastName} already has QR code: ${user.qrCode}`);
      }
    }
    
    console.log(`🎉 Migration completed. Updated ${updatedCount} out of ${users.length} student users`);
    
  } catch (error) {
    console.error('❌ Error in migration:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the migration
addQrCodeField()
  .then(() => {
    console.log('🚀 Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  });
