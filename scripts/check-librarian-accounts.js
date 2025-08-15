const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkLibrarianAccounts() {
  try {
    console.log('Checking librarian and admin accounts...\n');
    
    const users = await prisma.user.findMany({
      where: {
        role: {
          in: ['LIBRARIAN', 'ADMIN']
        }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        status: true
      }
    });

    console.log(`Found ${users.length} librarian/admin accounts:\n`);
    
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.firstName} ${user.lastName}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Status: ${user.status}`);
      console.log('');
    });

    if (users.length === 0) {
      console.log('No librarian or admin accounts found.');
    }

  } catch (error) {
    console.error('Error checking librarian accounts:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLibrarianAccounts();
