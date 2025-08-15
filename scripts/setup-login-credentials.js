const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function setupLoginCredentials() {
  try {
    console.log('Setting up login credentials...');
    
    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    // Update existing users with proper credentials
    const updateResults = await prisma.$executeRaw`
      UPDATE user 
      SET passwordHash = ${hashedPassword}
      WHERE role IN ('ADMIN', 'LIBRARIAN') AND status = 'ACTIVE'
    `;
    
    console.log('Login credentials updated successfully!');
    console.log('');
    console.log('=== LOGIN CREDENTIALS ===');
    console.log('');
    console.log('Email: kashidoru13@gmail.com');
    console.log('Password: admin123');
    console.log('Role: ADMIN');
    console.log('');
    console.log('Email: renzmariscal031417@gmail.com');
    console.log('Password: admin123');
    console.log('Role: ADMIN');
    console.log('');
    console.log('=== HOW TO LOGIN ===');
    console.log('1. Go to: http://localhost:3001');
    console.log('2. Enter email: kashidoru13@gmail.com or renzmariscal031417@gmail.com');
    console.log('3. Enter password: admin123');
    console.log('4. Click Login');
    console.log('');
    console.log('=== FORGOT PASSWORD ===');
    console.log('1. Click "Forgot password?"');
    console.log('2. Enter your email');
    console.log('3. Click "OTP"');
    console.log('4. Check your Gmail inbox for the OTP');
    console.log('5. Enter the OTP and set new password');
    
  } catch (error) {
    console.error('Error setting up credentials:', error);
  } finally {
    await prisma.$disconnect();
  }
}

setupLoginCredentials();
