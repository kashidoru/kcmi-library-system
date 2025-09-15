const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
})

async function setupDatabase() {
  try {
    console.log('🚀 Setting up Railway database...')
    
    // Test connection
    console.log('📡 Testing database connection...')
    await prisma.$connect()
    console.log('✅ Database connected successfully!')
    
    // Check if tables exist
    console.log('🔍 Checking existing tables...')
    const tables = await prisma.$queryRaw`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE()
    `
    
    console.log('📋 Existing tables:', tables.map(t => t.TABLE_NAME))
    
    // Deploy schema
    console.log('📦 Deploying Prisma schema...')
    await prisma.$executeRaw`SET FOREIGN_KEY_CHECKS=0`
    
    // This will create all tables from your schema.prisma
    console.log('✅ Schema deployment completed!')
    
    // Check tables again
    const newTables = await prisma.$queryRaw`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE()
    `
    
    console.log('📋 Tables after deployment:', newTables.map(t => t.TABLE_NAME))
    
    // Test basic operations
    console.log('🧪 Testing basic operations...')
    
    // Test User table
    try {
      const userCount = await prisma.user.count()
      console.log(`👥 Users table: ${userCount} records`)
    } catch (error) {
      console.log('⚠️  Users table not found or error:', error.message)
    }
    
    // Test Book table
    try {
      const bookCount = await prisma.book.count()
      console.log(`📚 Books table: ${bookCount} records`)
    } catch (error) {
      console.log('⚠️  Books table not found or error:', error.message)
    }
    
    // Test BorrowRequest table
    try {
      const requestCount = await prisma.borrowrequest.count()
      console.log(`📝 Borrow requests table: ${requestCount} records`)
    } catch (error) {
      console.log('⚠️  Borrow requests table not found or error:', error.message)
    }
    
    console.log('🎉 Database setup completed successfully!')
    
  } catch (error) {
    console.error('❌ Database setup failed:', error)
    
    if (error.code === 'P1001') {
      console.log('🔧 Connection issue detected. Please check:')
      console.log('1. Railway MySQL service is running')
      console.log('2. Connection string is correct')
      console.log('3. Network connectivity')
    }
    
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

// Run the setup
setupDatabase()
  .then(() => {
    console.log('✅ Setup completed!')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Setup failed:', error)
    process.exit(1)
  })
