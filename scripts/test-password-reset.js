const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testPasswordReset() {
  try {
    console.log('=== TESTING PASSWORD RESET ===');
    
    // Check the user's current password hash
    const user = await prisma.$queryRaw`
      SELECT id, email, passwordHash, resetToken, resetTokenExpiry
      FROM user 
      WHERE email = 'renzmariscal031417@gmail.com'
      LIMIT 1
    `;
    
    if (user.length > 0) {
      const userData = user[0];
      console.log('User found:', userData.email);
      console.log('Current password hash:', userData.passwordHash ? 'SET' : 'NOT SET');
      console.log('Reset token:', userData.resetToken);
      console.log('Reset token expiry:', userData.resetTokenExpiry);
      
      if (userData.passwordHash) {
        console.log('✅ Password is set - user can login');
      } else {
        console.log('❌ Password is not set - user cannot login');
      }
      
      if (userData.resetToken) {
        console.log('⚠️  Reset token still exists - OTP not cleared');
      } else {
        console.log('✅ Reset token cleared - OTP process completed');
      }
    } else {
      console.log('User not found');
    }
    
  } catch (error) {
    console.error('Error testing password reset:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testPasswordReset();
