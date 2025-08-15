require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

async function testPrismaConnection() {
  console.log('🔍 Testing Prisma connection...');
  
  // Log environment variables
  console.log('Environment variables:');
  console.log('DATABASE_URL:', process.env.DATABASE_URL);
  console.log('NODE_ENV:', process.env.NODE_ENV);
  
  try {
    const prisma = new PrismaClient();
    
    console.log('✅ Prisma client created successfully');
    
    // Test the connection
    console.log('🔌 Testing database connection...');
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Database connection successful:', result);
    
    // Test a simple query
    console.log('📊 Testing user count query...');
    const userCount = await prisma.user.count();
    console.log('✅ User count query successful:', userCount);
    
    await prisma.$disconnect();
    console.log('🔌 Prisma connection closed');
    
  } catch (error) {
    console.error('❌ Prisma connection failed:', error.message);
    console.error('Error code:', error.code);
    console.error('Error details:', error);
    
    if (error.code === 'P1001') {
      console.log('\n🔧 Troubleshooting P1001:');
      console.log('1. Check if MySQL is running on port 3306');
      console.log('2. Verify the DATABASE_URL in .env file');
      console.log('3. Make sure the database exists');
      console.log('4. Check MySQL user permissions');
    }
  }
}

testPrismaConnection();
