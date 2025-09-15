const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function addNewUser() {
  try {
    console.log('🔄 Adding new user: kashidoru13@gmail.com...')
    
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        email: 'kashidoru13@gmail.com'
      }
    })
    
    if (existingUser) {
      console.log('⚠️  User already exists:', existingUser.email)
      console.log('📝 Updating password for existing user...')
      
      // Update password for existing user
      const hashedPassword = await bcrypt.hash('jadelawrence13', 10)
      const updatedUser = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          passwordHash: hashedPassword,
          status: 'ACTIVE'
        }
      })
      
      console.log('✅ Password updated for existing user:', updatedUser.email)
      return
    }
    
    // Create new user
    const hashedPassword = await bcrypt.hash('jadelawrence13', 10)
    const newUser = await prisma.user.create({
      data: {
        id: 'user-kashidoru-001',
        firstName: 'Kashidoru',
        lastName: 'User',
        email: 'kashidoru13@gmail.com',
        role: 'LIBRARIAN', // Making them a librarian so they can use forgot password
        status: 'ACTIVE',
        passwordHash: hashedPassword
      }
    })
    
    console.log('✅ New user created successfully!')
    console.log('📧 Email:', newUser.email)
    console.log('🔑 Password: jadelawrence13')
    console.log('👤 Role:', newUser.role)
    console.log('📊 Status:', newUser.status)
    
    // Test login functionality
    console.log('\n🧪 Testing login functionality...')
    const testUser = await prisma.user.findFirst({
      where: {
        email: 'kashidoru13@gmail.com',
        status: 'ACTIVE'
      }
    })
    
    if (testUser) {
      const passwordMatch = await bcrypt.compare('jadelawrence13', testUser.passwordHash)
      console.log('✅ Login test:', passwordMatch ? 'PASSED' : 'FAILED')
    }
    
  } catch (error) {
    console.error('❌ Error adding user:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the script
addNewUser()
  .then(() => {
    console.log('✅ User creation completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ User creation failed:', error)
    process.exit(1)
  })
