const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function checkAdminAccount() {
  try {
    console.log('Checking admin account...\n');
    
    // Check the specific admin account
    const admin = await prisma.user.findFirst({
      where: {
        email: 'kashidoru13@gmail.com'
      }
    });

    if (admin) {
      console.log('✅ Admin account found:');
      console.log(`Name: ${admin.firstName} ${admin.lastName}`);
      console.log(`Email: ${admin.email}`);
      console.log(`Role: ${admin.role}`);
      console.log(`Status: ${admin.status}`);
      console.log(`Has passwordHash: ${!!admin.passwordHash}`);
      
      if (admin.passwordHash) {
        // Test password verification
        const isValid = await bcrypt.compare('admin123', admin.passwordHash);
        console.log(`Password 'admin123' is valid: ${isValid}`);
        
        if (!isValid) {
          console.log('❌ Password hash mismatch!');
          console.log('Current hash:', admin.passwordHash);
          
          // Generate new hash
          const newHash = await bcrypt.hash('admin123', 12);
          console.log('New hash for admin123:', newHash);
          
          // Update the password
          await prisma.user.update({
            where: { id: admin.id },
            data: { passwordHash: newHash }
          });
          console.log('✅ Password updated successfully!');
        }
      } else {
        console.log('❌ No password hash found!');
        
        // Create password hash
        const newHash = await bcrypt.hash('admin123', 12);
        await prisma.user.update({
          where: { id: admin.id },
          data: { passwordHash: newHash }
        });
        console.log('✅ Password hash created successfully!');
      }
    } else {
      console.log('❌ Admin account not found!');
      
      // Create the admin account
      const newHash = await bcrypt.hash('admin123', 12);
      const newAdmin = await prisma.user.create({
        data: {
          id: 'admin_001',
          firstName: 'Admin',
          lastName: 'User',
          email: 'kashidoru13@gmail.com',
          role: 'ADMIN',
          status: 'ACTIVE',
          passwordHash: newHash,
          dateCreated: new Date()
        }
      });
      
      console.log('✅ Admin account created successfully:');
      console.log(`ID: ${newAdmin.id}`);
      console.log(`Email: ${newAdmin.email}`);
      console.log(`Password: admin123`);
    }
    
    console.log('\n🎉 Admin account check completed!');
    
  } catch (error) {
    console.error('❌ Error checking admin account:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkAdminAccount();
