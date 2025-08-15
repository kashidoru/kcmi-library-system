const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkOTPData() {
  try {
    console.log('=== CHECKING OTP DATA ===');
    
    // Check all users with reset tokens
    const users = await prisma.$queryRaw`
      SELECT id, email, resetToken, resetTokenExpiry, role, status
      FROM user 
      WHERE resetToken IS NOT NULL
      ORDER BY resetTokenExpiry DESC
    `;
    
    console.log('Users with reset tokens:', users.length);
    
    users.forEach((user, index) => {
      console.log(`\n--- User ${index + 1} ---`);
      console.log('ID:', user.id);
      console.log('Email:', user.email);
      console.log('OTP:', user.resetToken);
      console.log('OTP Type:', typeof user.resetToken);
      console.log('Expiry:', user.resetTokenExpiry);
      console.log('Role:', user.role);
      console.log('Status:', user.status);
      
      // Check if OTP is expired
      const now = new Date();
      const isExpired = user.resetTokenExpiry < now;
      console.log('Is Expired:', isExpired);
      console.log('Time Left:', isExpired ? 'EXPIRED' : `${Math.round((user.resetTokenExpiry - now) / 1000 / 60)} minutes`);
    });
    
    // Check specific user
    console.log('\n=== CHECKING SPECIFIC USER ===');
    const specificUser = await prisma.$queryRaw`
      SELECT id, email, resetToken, resetTokenExpiry, role, status
      FROM user 
      WHERE email = 'renzmariscal031417@gmail.com'
      LIMIT 1
    `;
    
    if (specificUser.length > 0) {
      const user = specificUser[0];
      console.log('Found user:', user.email);
      console.log('Current OTP:', user.resetToken);
      console.log('OTP Type:', typeof user.resetToken);
      console.log('Expiry:', user.resetTokenExpiry);
    } else {
      console.log('User not found');
    }
    
  } catch (error) {
    console.error('Error checking OTP data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkOTPData();
