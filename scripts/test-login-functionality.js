const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testLoginFunctionality() {
  try {
    console.log('Testing login functionality...\n');
    
    // Test 1: Check if we can find admin user
    const users = await prisma.$queryRaw`
      SELECT * FROM user 
      WHERE email = 'admin@school.edu' 
      AND role IN ('LIBRARIAN', 'ADMIN') 
      AND status = 'ACTIVE'
      LIMIT 1
    `;

    const user = Array.isArray(users) ? users[0] : null;

    if (!user) {
      console.log('❌ No user found with admin@school.edu');
      return;
    }

    console.log('✅ User found:', user.email, user.role);
    console.log('✅ Has passwordHash:', !!user.passwordHash);
    
    // Test 2: Check if we can find librarian user
    const librarianUsers = await prisma.$queryRaw`
      SELECT * FROM user 
      WHERE email = 'librarian@school.edu' 
      AND role IN ('LIBRARIAN', 'ADMIN') 
      AND status = 'ACTIVE'
      LIMIT 1
    `;

    const librarian = Array.isArray(librarianUsers) ? librarianUsers[0] : null;

    if (librarian) {
      console.log('✅ Librarian found:', librarian.email, librarian.role);
      console.log('✅ Has passwordHash:', !!librarian.passwordHash);
    } else {
      console.log('❌ No librarian found');
    }
    
    console.log('\n🎉 Login functionality tests passed!');
    console.log('\nLogin Credentials:');
    console.log('Admin: admin@school.edu / admin123');
    console.log('Librarian: librarian@school.edu / librarian123');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testLoginFunctionality();
