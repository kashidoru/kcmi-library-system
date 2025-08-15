const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testDBConnection() {
  try {
    console.log('Testing database connection...\n');
    
    // Test basic connection
    await prisma.$connect();
    console.log('✅ Database connection successful');
    
    // Test simple query
    const userCount = await prisma.user.count();
    console.log(`✅ User count: ${userCount}`);
    
    // Test specific user query
    const admin = await prisma.user.findFirst({
      where: {
        email: 'kashidoru13@gmail.com'
      }
    });
    
    if (admin) {
      console.log('✅ Admin user found:', {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        status: admin.status
      });
    } else {
      console.log('❌ Admin user not found');
    }
    
    // Test raw query
    const rawUsers = await prisma.$queryRaw`
      SELECT id, email, role, status FROM user 
      WHERE role IN ('ADMIN', 'LIBRARIAN') 
      AND status = 'ACTIVE'
      LIMIT 5
    `;
    
    console.log('✅ Raw query successful, found users:', rawUsers.length);
    
  } catch (error) {
    console.error('❌ Database test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testDBConnection();
