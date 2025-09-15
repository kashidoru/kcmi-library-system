const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function testForgotPasswordFlow() {
  try {
    console.log('🧪 Testing Complete Forgot Password Flow...')
    
    // Step 1: Check if user exists and can receive OTP
    console.log('\n📧 Step 1: Checking user eligibility for forgot password...')
    const user = await prisma.user.findFirst({
      where: {
        email: 'kashidoru13@gmail.com',
        role: {
          in: ['LIBRARIAN', 'ADMIN']
        },
        status: 'ACTIVE'
      }
    })
    
    if (!user) {
      console.log('❌ User not found or not eligible for password reset')
      return
    }
    
    console.log('✅ User found and eligible:', user.email, user.role)
    
    // Step 2: Generate a test OTP and save it
    console.log('\n🔐 Step 2: Generating test OTP...')
    const testOTP = '123456'
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
    
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: testOTP,
        resetTokenExpiry: otpExpiry
      }
    })
    
    console.log('✅ Test OTP saved:', testOTP)
    console.log('⏰ Expires at:', otpExpiry)
    
    // Step 3: Test OTP verification (without password reset)
    console.log('\n🔍 Step 3: Testing OTP verification...')
    const verifyResponse = await fetch('http://localhost:3000/api/auth/verify-otp-reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'kashidoru13@gmail.com',
        otp: testOTP,
        newPassword: '',
        confirmPassword: ''
      })
    })
    
    const verifyData = await verifyResponse.json()
    console.log('📋 OTP Verification Response:', verifyData)
    
    if (verifyResponse.ok) {
      console.log('✅ OTP verification successful!')
    } else {
      console.log('❌ OTP verification failed:', verifyData.error)
    }
    
    // Step 4: Test password reset with OTP
    console.log('\n🔑 Step 4: Testing password reset...')
    const newPassword = 'newpassword123'
    const resetResponse = await fetch('http://localhost:3000/api/auth/verify-otp-reset', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'kashidoru13@gmail.com',
        otp: testOTP,
        newPassword: newPassword,
        confirmPassword: newPassword
      })
    })
    
    const resetData = await resetResponse.json()
    console.log('📋 Password Reset Response:', resetData)
    
    if (resetResponse.ok) {
      console.log('✅ Password reset successful!')
      
      // Step 5: Test login with new password
      console.log('\n🚪 Step 5: Testing login with new password...')
      const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: 'kashidoru13@gmail.com',
          password: newPassword
        })
      })
      
      const loginData = await loginResponse.json()
      console.log('📋 Login Response:', loginData.success ? 'SUCCESS' : 'FAILED')
      
      if (loginResponse.ok) {
        console.log('✅ Login with new password successful!')
      } else {
        console.log('❌ Login with new password failed:', loginData.error)
      }
      
      // Step 6: Restore original password
      console.log('\n🔄 Step 6: Restoring original password...')
      const bcrypt = require('bcryptjs')
      const originalHashedPassword = await bcrypt.hash('jadelawrence13', 10)
      
      await prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: originalHashedPassword,
          resetToken: null,
          resetTokenExpiry: null
        }
      })
      
      console.log('✅ Original password restored!')
      
    } else {
      console.log('❌ Password reset failed:', resetData.error)
    }
    
    console.log('\n🎉 Forgot Password Flow Test Completed!')
    
  } catch (error) {
    console.error('❌ Test failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the test
testForgotPasswordFlow()
  .then(() => {
    console.log('✅ Test completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Test failed:', error)
    process.exit(1)
  })
