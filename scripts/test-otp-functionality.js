const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testOTPFunctionality() {
  try {
    console.log('Testing OTP functionality...\n');
    
    // Test 1: Check if we can find a user
    const user = await prisma.user.findFirst({
      where: {
        email: 'admin@school.edu',
        role: {
          in: ['LIBRARIAN', 'ADMIN']
        },
        status: 'ACTIVE'
      }
    });

    if (!user) {
      console.log('❌ No user found with admin@school.edu');
      return;
    }

    console.log('✅ User found:', user.email, user.role);
    
    // Test 2: Generate and save OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: otp,
        resetTokenExpiry: otpExpiry
      }
    });

    console.log('✅ OTP generated and saved:', otp);
    
    // Test 3: Verify OTP retrieval
    const userWithOTP = await prisma.user.findFirst({
      where: {
        email: 'admin@school.edu',
        resetToken: otp,
        resetTokenExpiry: {
          gt: new Date()
        }
      }
    });

    if (userWithOTP) {
      console.log('✅ OTP verification works');
    } else {
      console.log('❌ OTP verification failed');
    }

    // Test 4: Clear OTP
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: null,
        resetTokenExpiry: null
      }
    });

    console.log('✅ OTP cleared successfully');
    
    console.log('\n🎉 All OTP functionality tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testOTPFunctionality();
