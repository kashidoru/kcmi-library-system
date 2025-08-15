const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function setupAdminAccount() {
  try {
    console.log('Setting up admin account...\n');
    
    // Check if admin already exists by email
    const existingAdmin = await prisma.user.findFirst({
      where: {
        email: 'kashidoru13@gmail.com'
      }
    });

    if (existingAdmin) {
      console.log('Admin account already exists:');
      console.log(`Name: ${existingAdmin.firstName} ${existingAdmin.lastName}`);
      console.log(`Email: ${existingAdmin.email}`);
      console.log(`Role: ${existingAdmin.role}`);
      console.log(`Status: ${existingAdmin.status}`);
      console.log('');
      
      // Update role to ADMIN if needed
      if (existingAdmin.role !== 'ADMIN') {
        await prisma.user.update({
          where: { id: existingAdmin.id },
          data: { role: 'ADMIN' }
        });
        console.log('Updated role to ADMIN');
      }
      
      // Update password
      const hashedPassword = await bcrypt.hash('admin123', 12);
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { passwordHash: hashedPassword }
      });
      
      console.log('Admin password updated to: admin123');
    } else {
      // Create new admin account
      const hashedPassword = await bcrypt.hash('admin123', 12);
      
      const admin = await prisma.user.create({
        data: {
          id: 'admin_001',
          firstName: 'Admin',
          lastName: 'User',
          email: 'kashidoru13@gmail.com',
          role: 'ADMIN',
          status: 'ACTIVE',
          passwordHash: hashedPassword,
          dateCreated: new Date()
        }
      });
      
      console.log('Admin account created successfully:');
      console.log(`Name: ${admin.firstName} ${admin.lastName}`);
      console.log(`Email: ${admin.email}`);
      console.log(`Role: ${admin.role}`);
      console.log(`Password: admin123`);
    }

    // Also update existing librarian accounts with hashed passwords
    const librarians = await prisma.user.findMany({
      where: {
        role: 'LIBRARIAN'
      }
    });

    console.log('\nUpdating librarian accounts...');
    for (const librarian of librarians) {
      const hashedPassword = await bcrypt.hash('librarian123', 12);
      await prisma.user.update({
        where: { id: librarian.id },
        data: { passwordHash: hashedPassword }
      });
      
      console.log(`Updated ${librarian.firstName} ${librarian.lastName} (${librarian.email})`);
    }

    console.log('\nSetup completed successfully!');
    console.log('\nLogin Credentials:');
    console.log('Admin: kashidoru13@gmail.com / admin123');
    console.log('Librarian: librarian@school.edu / librarian123');

  } catch (error) {
    console.error('Setup failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupAdminAccount();
